import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

// Chainly Games full-stack dev server: file statis + API akun & leaderboard.
// Di zmsg.my.id game jalan statis dengan login ChainlySSO + leaderboard
// per-perangkat; API ini membuat leaderboard global nyata saat di-hosting.
// Akun demo: demo@nyelip.id / nyelip-demo

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT || 5178);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.md': 'text/markdown; charset=utf-8', '.svg': 'image/svg+xml' };

const db = new DatabaseSync(process.env.NYELIP_DB || join(root, 'data.sqlite'));
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
    pass_hash TEXT NOT NULL, created_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY, run_id TEXT UNIQUE NOT NULL, user_id INTEGER NOT NULL,
    name TEXT NOT NULL, score INTEGER NOT NULL, distance INTEGER NOT NULL,
    checkpoint TEXT NOT NULL, motor TEXT NOT NULL, date TEXT NOT NULL);
`);
const hashPw = (pw, salt = randomBytes(16).toString('hex')) =>
  `${salt}:${scryptSync(pw, salt, 64).toString('hex')}`;
function checkPw(pw, stored) {
  const [salt, hex] = stored.split(':');
  const a = Buffer.from(scryptSync(pw, salt, 64).toString('hex'));
  const b = Buffer.from(hex);
  return a.length === b.length && timingSafeEqual(a, b);
}
if (!db.prepare('SELECT id FROM users WHERE email=?').get('demo@nyelip.id')) {
  db.prepare('INSERT INTO users(name,email,pass_hash,created_at) VALUES(?,?,?,?)')
    .run('Pengguna Nyelip', 'demo@nyelip.id', hashPw('nyelip-demo'), new Date().toISOString());
}
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(+n) ? +n : lo));
const json = (res, code, body) => {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
};
const readBody = (req) => new Promise((resolve, reject) => {
  let data = '';
  req.on('data', (c) => { data += c; if (data.length > 16384) reject(new Error('too big')); });
  req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch { reject(new Error('bad json')); } });
  req.on('error', reject);
});
function authUser(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  return db.prepare('SELECT u.id,u.name,u.email FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=?').get(token) || null;
}
function issueToken(user) {
  const token = randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions(token,user_id,created_at) VALUES(?,?,?)').run(token, user.id, new Date().toISOString());
  return { token, user: { name: user.name, email: user.email } };
}

async function api(req, res, path) {
  try {
    if (req.method === 'POST' && path === '/api/auth/register') {
      const { name, email, password } = await readBody(req);
      const cleanName = String(name || '').trim().slice(0, 40);
      const cleanEmail = String(email || '').trim().toLowerCase().slice(0, 120);
      if (!cleanName || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail) || String(password || '').length < 6) {
        return json(res, 400, { error: 'Nama, email valid, dan kata sandi minimal 6 karakter wajib diisi.' });
      }
      if (db.prepare('SELECT id FROM users WHERE email=?').get(cleanEmail)) {
        return json(res, 409, { error: 'Email sudah terdaftar, silakan masuk.' });
      }
      const info = db.prepare('INSERT INTO users(name,email,pass_hash,created_at) VALUES(?,?,?,?)')
        .run(cleanName, cleanEmail, hashPw(String(password)), new Date().toISOString());
      return json(res, 201, issueToken({ id: info.lastInsertRowid, name: cleanName, email: cleanEmail }));
    }
    if (req.method === 'POST' && path === '/api/auth/login') {
      const { email, password } = await readBody(req);
      const user = db.prepare('SELECT * FROM users WHERE email=?')
        .get(String(email || '').trim().toLowerCase());
      if (!user || !checkPw(String(password || ''), user.pass_hash)) {
        return json(res, 401, { error: 'Email atau kata sandi salah.' });
      }
      return json(res, 200, issueToken(user));
    }
    if (req.method === 'GET' && path === '/api/leaderboard') {
      const rows = db.prepare(
        'SELECT name,score,distance,checkpoint,motor,date FROM scores ORDER BY score DESC,distance DESC LIMIT 50').all();
      return json(res, 200, { leaderboard: rows });
    }
    if (req.method === 'POST' && path === '/api/leaderboard') {
      const user = authUser(req);
      if (!user) return json(res, 401, { error: 'Masuk dulu untuk menyimpan skor.' });
      const body = await readBody(req);
      const runId = String(body.runId || '').slice(0, 64);
      if (!runId) return json(res, 400, { error: 'runId wajib ada.' });
      const existing = db.prepare('SELECT id FROM scores WHERE run_id=?').get(runId);
      if (existing) return json(res, 200, { ok: true, duplicate: true });
      db.prepare('INSERT INTO scores(run_id,user_id,name,score,distance,checkpoint,motor,date) VALUES(?,?,?,?,?,?,?,?)')
        .run(runId, user.id, user.name, Math.round(clamp(body.score, 0, 999999)),
          Math.round(clamp(body.distance, 0, 6300)), String(body.checkpoint || 'Lebak Bulus').slice(0, 40),
          String(body.motor || '').slice(0, 60), new Date().toISOString().slice(0, 10));
      const rank = db.prepare('SELECT COUNT(*)+1 AS r FROM scores WHERE score>?')
        .get(Math.round(clamp(body.score, 0, 999999))).r;
      return json(res, 201, { ok: true, duplicate: false, rank });
    }
    return json(res, 404, { error: 'Endpoint tidak ditemukan.' });
  } catch {
    return json(res, 400, { error: 'Permintaan tidak valid.' });
  }
}

createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (path.startsWith('/api/')) return api(req, res, path);
    if (path === '/') path = '/index.html';
    if (path.endsWith('/')) path += 'index.html'; // mis. /minigames/ -> /minigames/index.html
    const file = normalize(join(root, path));
    if (!file.startsWith(root) || file.endsWith('.sqlite')) throw new Error('forbidden');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('404 - nyasar, putar balik di Lebak Bulus');
  }
}).listen(port, () => console.log(`Chainly Games jalan di http://localhost:${port}`));
