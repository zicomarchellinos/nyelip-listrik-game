// Akun ChainlySSO + leaderboard ChainlyRacing (app id tetap nyelip-listrik).
// Login/register memakai portal ChainlySSO yang sama dengan aplikasi Chainly lain
// (satu akun, localStorage same-origin di zmsg.my.id).
// Leaderboard saat ini tersimpan per-perangkat (localStorage): Firestore proyek
// Firebase yang ada menolak akses publik (403), jadi skor global baru bisa jalan
// setelah rules dibuka / backend di-hosting (endpoint-nya ada di server.mjs repo).

const LB_KEY = 'nyelipLeaderboardV1';
const PENDING_KEY = 'nyelipPendingScore';
const APP_NAME = 'Chainly Games';
const APP_PATH = '/nyelip-listrik/';

const SEEDS = [
  { id: 'seed-rudolph', name: 'Rudolph EV 🎅', score: 18450, distance: 6300, checkpoint: 'Pasar Rebo', motor: 'PetirWorks Apex E-R', date: '2026-12-25', seed: true },
  { id: 'seed-sinta', name: 'Sinta Salju ❄️', score: 14210, distance: 5420, checkpoint: 'Lenteng Agung', motor: 'Kilat Motorik K-7', date: '2026-12-25', seed: true },
  { id: 'seed-bimo', name: 'Bimo Lonceng 🔔', score: 11780, distance: 4610, checkpoint: 'Tanjung Barat', motor: 'Voltara Nusa E1', date: '2026-12-24', seed: true },
  { id: 'seed-dewi', name: 'Dewi Kado 🎁', score: 8930, distance: 3380, checkpoint: 'Ragunan', motor: 'SenjaVolt Retro E', date: '2026-12-24', seed: true },
  { id: 'seed-elf', name: 'Elf SPKLU ⚡', score: 6240, distance: 2510, checkpoint: 'Ampera', motor: 'GesitWorks MiniVolt', date: '2026-12-23', seed: true },
];

function lsGet(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
  catch { return fallback; }
}
function lsSet(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* penuh/blocked */ } }

export function getSession() {
  const s = lsGet('chainlyid_session', null);
  return s && s.email ? s : null;
}
export function getProfilePhoto() {
  const p = lsGet('chainlyid_profile', null);
  return p && p.photoDataUrl ? p.photoDataUrl : null;
}
export function authUrl(mode) {
  const base = location.hostname.endsWith('zmsg.my.id') || location.hostname === 'localhost'
    ? '' : 'https://zmsg.my.id';
  // Di localhost portal tidak ada; tetap arahkan ke portal live (sesi tersimpan di origin zmsg).
  const origin = location.hostname === 'localhost' || location.protocol === 'file:' ? 'https://zmsg.my.id' : base;
  return `${origin}/chainlyid/?authorize=nyelip-listrik&redirect=%2Fnyelip-listrik%2F&scope=openid%20profile%20email`
    + (mode === 'register' ? '&mode=register' : '');
}
export function goLogin(mode) {
  try { localStorage.setItem('chainlyGamesReturn', 'racing'); } catch { /* abaikan */ }
  location.href = authUrl(mode);
}
export function logout() {
  localStorage.removeItem('chainlyid_session');
  recordActivity('logout');
}
export function recordActivity(type) {
  const s = getSession();
  const log = lsGet('chainlyid_activity', []);
  log.push({ app: APP_NAME, path: APP_PATH, at: new Date().toISOString(), email: s ? s.email : null, type });
  lsSet('chainlyid_activity', log.slice(-300));
}

// ---------- Leaderboard (per-perangkat) ----------
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(+n) ? +n : lo));
export function sanitizeEntry(raw) {
  return {
    id: String(raw.id || `run-${Date.now()}`).slice(0, 64),
    name: String(raw.name || 'Pembalap Natal').trim().slice(0, 40) || 'Pembalap Natal',
    email: raw.email ? String(raw.email).slice(0, 120) : null,
    score: Math.round(clamp(raw.score, 0, 999999)),
    distance: Math.round(clamp(raw.distance, 0, 999999)),
    checkpoint: String(raw.checkpoint || 'Lebak Bulus').slice(0, 40),
    motor: String(raw.motor || '').slice(0, 60),
    date: /^\d{4}-\d{2}-\d{2}/.test(raw.date || '') ? String(raw.date).slice(0, 10) : new Date().toISOString().slice(0, 10),
    seed: !!raw.seed,
  };
}
export function getLeaderboard() {
  let rows = lsGet(LB_KEY, null);
  if (!Array.isArray(rows)) { rows = SEEDS.map(sanitizeEntry); lsSet(LB_KEY, rows); }
  return rows.map(sanitizeEntry).sort((a, b) => b.score - a.score || b.distance - a.distance);
}
export function submitScore(raw) {
  const entry = sanitizeEntry(raw);
  const rows = getLeaderboard();
  if (rows.some((r) => r.id === entry.id)) return { entry, duplicate: true, rank: rows.findIndex((r) => r.id === entry.id) + 1 };
  rows.push(entry);
  const sorted = rows.sort((a, b) => b.score - a.score || b.distance - a.distance).slice(0, 100);
  lsSet(LB_KEY, sorted);
  return { entry, duplicate: false, rank: sorted.findIndex((r) => r.id === entry.id) + 1 };
}
export function myBest(email) {
  if (!email) return null;
  const mine = getLeaderboard().filter((r) => r.email === email);
  return mine.length ? mine[0] : null;
}
export function savePending(raw) { lsSet(PENDING_KEY, sanitizeEntry(raw)); }
export function takePending() {
  const p = lsGet(PENDING_KEY, null);
  if (p) localStorage.removeItem(PENDING_KEY);
  return p ? sanitizeEntry(p) : null;
}
export function hasPending() { return !!lsGet(PENDING_KEY, null); }
