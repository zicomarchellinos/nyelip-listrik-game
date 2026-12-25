import { VEHICLES, CHECKPOINTS, ROUTE_METERS, TRAFFIC_TYPES, NEAR_MISS_TEXT } from './data.js';
import { drawScene, drawTrafficVehicle, drawPickup, drawPlayer, drawSnow } from './render.js';
import { GameAudio } from './audio.js';
import { getSession, getProfilePhoto, authUrl, goLogin, logout, recordActivity, getLeaderboard, submitScore, myBest, savePending, takePending } from './account.js';
import { createSurvival } from './survival.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
const audio = new GameAudio();
const LANES = [-1.125, -0.375, 0.375, 1.125];
const HIGH_KEY = 'nyelipListrikHighScore';
const PAD_KEY = 'nyelipListrikController';
const padPref = localStorage.getItem(PAD_KEY);
const padDefaultOn = window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 820;

const state = {
  mode: 'menu', // menu | playing | paused | over
  gameMode: 'race', // race | survival
  vehicle: VEHICLES[0],
  view: { w: 800, h: 600 },
  time: 0, distance: 0, speed: 0, playerX: 0.375, lean: 0,
  battery: 100, health: 3, score: 0, combo: 0, bestCombo: 0, nearMisses: 0,
  traffic: [], pickups: [], spawnIn: 30, pickupIn: 500,
  invuln: 0, shake: 0, checkpointIdx: 0, startedAt: 0, elapsed: 0, runId: null, submitted: false,
  keys: {}, touch: { left: false, right: false, gas: false, brake: false },
  controllerOn: padPref === null ? padDefaultOn : padPref === 'on',
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  high: Number(localStorage.getItem(HIGH_KEY) || 0),
};
window.__game = state; // buat smoke test
const survival = createSurvival({
  audio,
  showBanner: (...a) => showBanner(...a),
  showPopup: (...a) => showPopup(...a),
  toast: (...a) => toast(...a),
  buzz: (...a) => buzz(...a),
  onGameOver: (result) => survivalGameOver(result),
});
state.survival = survival.state;
window.__survival = survival; // buat smoke test

function resize() {
  const r = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // Ukuran persis mengikuti panggung: minimum buatan bikin aspek canvas
  // meleset dari CSS dan gambar ketarik/penyet di layar pendek.
  canvas.width = Math.max(1, Math.round(r.width * dpr));
  canvas.height = Math.max(1, Math.round(r.height * dpr));
  state.view = { w: canvas.width, h: canvas.height };
  state.dpr = dpr;
}
window.addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas.parentElement);
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);

// ---------- Menu: kartu motor listrik ----------
function bikeSvg(v) {
  return `<svg viewBox="0 0 160 80" aria-hidden="true">
    <circle cx="34" cy="62" r="15" fill="none" stroke="#0f172a" stroke-width="7"/>
    <circle cx="126" cy="62" r="15" fill="none" stroke="#0f172a" stroke-width="7"/>
    <path d="M34 62 L62 34 L92 34 L126 62 M62 34 L74 62 L104 62 M92 34 L104 20 L118 20" fill="none" stroke="${v.color}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M48 30 Q74 18 98 28 L92 38 L56 38 Z" fill="${v.color}"/>
    <rect x="58" y="42" width="38" height="9" rx="4" fill="${v.accent}"/>
    <text x="77" y="50" font-size="11" text-anchor="middle">⚡</text>
    <path d="M96 22 Q112 2 128 12 Q136 17 130 24 Q112 16 96 22Z" fill="#c81e2b"/>
    <rect x="94" y="20" width="38" height="7" rx="3.5" fill="#ffffff"/>
    <circle cx="131" cy="23" r="5" fill="#ffffff"/>
    <circle cx="52" cy="44" r="3" fill="#ff4757"/><circle cx="68" cy="48" r="3" fill="#ffd32a"/>
    <circle cx="84" cy="48" r="3" fill="#2ed573"/><circle cx="100" cy="44" r="3" fill="#54a0ff"/>
  </svg>`;
}
const STAT_LABELS = [['top', 'Ngebut'], ['torque', 'Tarikan'], ['agility', 'Lincah'], ['battery', 'Baterai'], ['tough', 'Tahan senggol']];
function buildMenu() {
  $('highScore').textContent = `🏆 ${state.high.toLocaleString('id-ID')}`;
  const grid = $('vehicleGrid');
  grid.innerHTML = '';
  VEHICLES.forEach((v) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'card' + (v === state.vehicle ? ' selected' : '');
    b.setAttribute('role', 'option');
    b.setAttribute('aria-selected', v === state.vehicle ? 'true' : 'false');
    b.dataset.vehicle = v.id;
    b.innerHTML = `${bikeSvg(v)}<h3>${v.name}</h3><p>${v.tag}</p>` + STAT_LABELS.map(([k, label]) =>
      `<div class="stat"><span>${label}</span><span class="bar"><span class="fill" style="display:block;width:${v.stats[k] * 10}%;background:${v.color}"></span></span><span>${v.stats[k]}/10</span></div>`).join('');
    b.addEventListener('click', () => { state.vehicle = v; audio.ensure(); audio.beep(740, 0.06, 'triangle', 0.05); buildMenu(); });
    grid.appendChild(b);
  });
}

// ---------- Akun ChainlySSO + Leaderboard ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let toastTimer = 0;
function toast(text) {
  const el = $('toast'); el.textContent = text; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 4200);
}
function renderAccount() {
  const s = getSession();
  const bar = $('accountBar');
  if (s) {
    const photo = getProfilePhoto();
    const initial = esc((s.name || s.email).trim().charAt(0).toUpperCase());
    bar.innerHTML = `<span class="account-chip">${photo ? `<img src="${esc(photo)}" alt="">` : `<span class="account-ava">${initial}</span>`}🎅 ${esc(s.name || s.email)}</span>
      <span class="account-note">Skor masuk leaderboard atas nama ini</span>
      <button type="button" class="acct-btn logout" id="logoutBtn">Keluar</button>`;
    $('logoutBtn').addEventListener('click', () => { logout(); renderAccount(); toast('Sampai jumpa! Kamu sudah keluar dari ChainlySSO.'); });
  } else {
    bar.innerHTML = `<span class="account-note">Main sebagai tamu bisa, tapi login biar skormu masuk leaderboard:</span>
      <button type="button" class="acct-btn" id="loginBtn">Masuk dengan ChainlySSO</button>
      <button type="button" class="acct-btn register" id="registerBtn">Daftar</button>`;
    $('loginBtn').addEventListener('click', () => goLogin('login'));
    $('registerBtn').addEventListener('click', () => goLogin('register'));
  }
}
function renderLeaderboard() {
  const s = getSession();
  const rows = getLeaderboard().slice(0, 20);
  const medals = ['🥇', '🥈', '🥉'];
  $('lbBody').innerHTML = rows.map((r, i) => {
    const me = s && r.email === s.email;
    return `<tr class="${me ? 'me' : ''}"><td>${medals[i] || i + 1}</td><td>${esc(r.name)}${me ? ' (kamu)' : ''}<br><small>${esc(r.checkpoint)}</small></td>
      <td class="lb-score">${r.score.toLocaleString('id-ID')}</td>
      <td>${(r.distance / 1000).toFixed(1).replace('.', ',')} km</td>
      <td>${esc(r.motor)}</td><td>${esc(r.date)}</td></tr>`;
  }).join('') || '<tr><td colspan="6">Belum ada skor. Jadilah yang pertama! 🎄</td></tr>';
  const best = s ? myBest(s.email) : null;
  $('lbMyBest').textContent = !s
    ? 'Kamu main sebagai tamu — masuk dengan ChainlySSO biar skormu tercatat di sini.'
    : best
      ? `Skor terbaikmu: ${best.score.toLocaleString('id-ID')} · ${(best.distance / 1000).toFixed(1).replace('.', ',')} km · ${best.motor}`
      : 'Belum ada skormu di leaderboard. Gas satu ronde! 🎄⚡';
}
function openLeaderboard() { renderLeaderboard(); $('leaderboardOverlay').hidden = false; }
function handleRunScore(final, override = null) {
  if (state.submitted || !state.runId) return;
  state.submitted = true;
  const entry = {
    id: state.runId, score: final,
    distance: override ? override.distance : Math.round(state.distance),
    checkpoint: override ? override.checkpoint : checkpointName(),
    motor: override ? override.motor : state.vehicle.name,
    date: new Date().toISOString().slice(0, 10),
  };
  const s = getSession();
  const box = $('overAccount');
  if (s) {
    const { rank, duplicate } = submitScore({ ...entry, name: s.name || s.email, email: s.email });
    box.textContent = duplicate
      ? 'Skor ronde ini sudah tercatat di leaderboard. 🏆'
      : `🏆 Skor masuk leaderboard peringkat #${rank} atas nama ${s.name || s.email}!`;
  } else {
    savePending(entry);
    box.innerHTML = `Skor ${final.toLocaleString('id-ID')} belum masuk leaderboard. Masuk dengan ChainlySSO dan skor ini otomatis tersimpan.<br>
      <button type="button" class="acct-btn" id="overLoginBtn">Masuk untuk simpan skor</button>
      <button type="button" class="acct-btn register" id="overRegisterBtn">Daftar</button>`;
    $('overLoginBtn').addEventListener('click', () => goLogin('login'));
    $('overRegisterBtn').addEventListener('click', () => goLogin('register'));
  }
}
function handleAuthReturn() {
  const q = new URLSearchParams(location.search);
  const status = q.get('chainlyid');
  const s = getSession();
  if (status === 'approved' && s) {
    recordActivity('connect');
    toast(`🎅 Selamat datang, ${s.name || s.email}! Terhubung via ChainlySSO.`);
  } else if (status === 'denied') {
    toast('Akses ChainlySSO ditolak. Kamu tetap bisa main sebagai tamu.');
  }
  if (status) history.replaceState(null, '', location.pathname + location.hash);
  if (s) {
    const pending = takePending();
    if (pending) {
      const { rank } = submitScore({ ...pending, name: s.name || s.email, email: s.email });
      toast(`🏆 Skor pending tersimpan! Peringkat #${rank} atas nama ${s.name || s.email}.`);
    }
  }
}
window.__nyelipAuthUrl = authUrl; // buat smoke test

// ---------- Controller layar 🎮 ----------
function buzz(pattern) {
  if (!audio.enabled) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch { /* abaikan */ }
}
const padPointers = { left: new Set(), right: new Set(), gas: new Set(), brake: new Set() };
function clearPad() {
  for (const k of Object.keys(padPointers)) { padPointers[k].clear(); state.touch[k] = false; }
  if (survival) for (const k of Object.keys(survival.state.touch)) survival.state.touch[k] = false;
  document.querySelectorAll('#controller .pad-btn.on, #survivalPad .pad-btn.on').forEach((el) => el.classList.remove('on'));
}
function updateController() {
  $('controller').hidden = !(state.mode === 'playing' && state.controllerOn && state.gameMode === 'race');
  $('survivalPad').hidden = !(state.mode === 'playing' && state.controllerOn && state.gameMode === 'survival');
  const btn = $('padBtn');
  btn.setAttribute('aria-pressed', state.controllerOn ? 'true' : 'false');
  btn.classList.toggle('off', !state.controllerOn);
  btn.title = state.controllerOn ? 'Sembunyikan controller layar' : 'Tampilkan controller layar';
}

// ---------- Layar penuh ⛶ ----------
const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
function updateFsUi() {
  const on = !!fsElement();
  const btn = $('fsBtn');
  btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  btn.classList.toggle('off', !on);
  btn.title = on ? 'Keluar layar penuh (F)' : 'Layar penuh (F)';
  btn.setAttribute('aria-label', on ? 'Keluar layar penuh' : 'Layar penuh');
  $('fsMenuBtn').textContent = on ? '⛶ Keluar Layar Penuh' : '⛶ Layar Penuh';
  // Canvas harus ngikutin ukuran baru setelah transisi fullscreen
  setTimeout(resize, 60); setTimeout(resize, 320);
}
async function toggleFullscreen() {
  try {
    if (fsElement()) {
      if (document.exitFullscreen) await document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      try { screen.orientation?.unlock?.(); } catch { /* abaikan */ }
      return;
    }
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) {
      toast('⛶ Di iPhone: ketuk Bagikan → "Tambah ke Layar Utama", lalu buka dari ikonnya untuk layar penuh.');
      return;
    }
    await req.call(el);
    // Di HP, kunci landscape biar controller enak dua jempol (kalau didukung)
    if (window.matchMedia('(pointer: coarse)').matches) {
      try { await screen.orientation?.lock?.('landscape'); } catch { /* tidak didukung, abaikan */ }
    }
  } catch {
    toast('⛶ Layar penuh tidak bisa diaktifkan di browser ini. Coba tombol F atau menu browser.');
  } finally {
    updateFsUi();
  }
}
document.addEventListener('fullscreenchange', updateFsUi);
document.addEventListener('webkitfullscreenchange', updateFsUi);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));

// ---------- Alur game ----------
function reset() {
  Object.assign(state, {
    distance: 0, speed: 0, playerX: 0.375, lean: 0, battery: 100,
    health: state.vehicle.stats.tough >= 8 ? 4 : 3,
    score: 0, combo: 0, bestCombo: 0, nearMisses: 0,
    traffic: [], pickups: [], spawnIn: 55, pickupIn: 650,
    invuln: 0, shake: 0, checkpointIdx: 0, elapsed: 0, startedAt: performance.now(),
    runId: `run-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, submitted: false,
  });
  // Macet pembuka: sudah ada kendaraan di depan biar langsung seru
  for (let i = 0; i < 7; i++) spawnTraffic(60 + i * 34);
}
function start() {
  audio.ensure();
  if (state.gameMode === 'survival') return startSurvival();
  reset();
  state.mode = 'playing';
  $('menu').hidden = true; $('overOverlay').hidden = true; $('pauseOverlay').hidden = true;
  $('hud').hidden = false; $('survivalHud').hidden = true; $('pauseBtn').hidden = false; updateController();
  showBanner(`🎄 ${CHECKPOINTS[0].name} — gas Natal ke Pasar Rebo! 🎅`);
  audio.bells();
  updateHud();
}
function startSurvival() {
  state.runId = `run-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  state.submitted = false;
  survival.reset(state.vehicle);
  state.mode = 'playing';
  $('menu').hidden = true; $('overOverlay').hidden = true; $('pauseOverlay').hidden = true;
  $('hud').hidden = true; $('survivalHud').hidden = false; $('pauseBtn').hidden = false; updateController();
  showBanner('🗺️ Survival Indonesia — mulai di Jakarta, bertahanlah!');
  audio.bells();
  survival.updateHud();
}
function survivalGameOver(result) {
  state.mode = 'over';
  $('highScore').textContent = `🏆 ${Math.max(state.high, survival.state.high).toLocaleString('id-ID')}`;
  $('overTitle').textContent = result.title;
  $('overText').textContent = result.text;
  $('overStats').innerHTML = result.stats
    .map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
  $('restartBtn').textContent = 'Survival lagi 🗺️⚡';
  $('changeBtn').textContent = 'Ganti mode / motor';
  $('overOverlay').hidden = false; $('pauseBtn').hidden = true; clearPad(); updateController();
  handleRunScore(result.score, result);
  renderAccount();
}
function toMenu() {
  state.mode = 'menu'; state.speed = 0;
  if (survival) survival.state.active = false;
  $('menu').hidden = false; $('overOverlay').hidden = true; $('pauseOverlay').hidden = true;
  $('hud').hidden = true; $('survivalHud').hidden = true; $('pauseBtn').hidden = true; clearPad(); updateController();
  $('restartBtn').textContent = 'Coba lagi 🎄⚡';
  $('changeBtn').textContent = 'Ganti motor';
  audio.setSpeed(0, false); buildMenu(); renderAccount();
}
function pause(on) {
  if (on && state.mode === 'playing') {
    state.mode = 'paused';
    $('pauseInfo').textContent = state.gameMode === 'survival'
      ? `🗺️ Survival Hari ${survival.state.day} · skor ${survival.state.score.toLocaleString('id-ID')} · 💰 Rp${Math.round(survival.state.money).toLocaleString('id-ID')} · ⭐ wanted ${survival.state.wanted} · 🎯 ${survival.state.missionsDone} misi · ❤️ ${Math.round(survival.state.health)} · 🍜 ${Math.round(survival.state.hunger)} · ${survival.state.citiesVisited.size} kota. Tombol di bawah mengakhiri survival & menyimpan skor.`
      : `${state.vehicle.name} · skor ${Math.floor(state.score).toLocaleString('id-ID')} · baterai ${Math.round(state.battery)}% · ${checkpointName()}`;
    $('pauseOverlay').hidden = false; audio.setSpeed(0, false); clearPad(); updateController();
  } else if (!on && state.mode === 'paused') {
    state.mode = 'playing'; $('pauseOverlay').hidden = true; updateController();
  }
}
function gameOver(title, text) {
  state.mode = 'over';
  const final = Math.floor(state.score);
  const isHigh = final > state.high;
  if (isHigh) { state.high = final; localStorage.setItem(HIGH_KEY, String(final)); }
  $('highScore').textContent = `🏆 ${state.high.toLocaleString('id-ID')}`;
  $('overTitle').textContent = title;
  $('overText').textContent = text + (isHigh ? ' Skor tertinggi baru! 🎉' : '');
  const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
  $('overStats').innerHTML = [
    [final.toLocaleString('id-ID'), 'SKOR'],
    [`${(state.distance / 1000).toFixed(2).replace('.', ',')} km`, 'JARAK'],
    [state.nearMisses, 'NYELIP TIPIS'],
    [`x${state.bestCombo}`, 'COMBO TERBAIK'],
    [`${mins}:${String(secs).padStart(2, '0')}`, 'WAKTU'],
    [`${Math.round(state.battery)}%`, 'SISA BATERAI'],
  ].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
  $('overOverlay').hidden = false; $('pauseBtn').hidden = true; clearPad(); updateController();
  audio.setSpeed(0, false);
  handleRunScore(final);
  renderAccount();
}
function checkpointName() {
  let name = CHECKPOINTS[0].name;
  for (const c of CHECKPOINTS) if (state.distance >= c.at) name = c.name;
  return name;
}
let bannerTimer = 0, popupTimer = 0;
function showBanner(text) {
  const el = $('banner'); el.textContent = text; el.classList.add('show');
  clearTimeout(bannerTimer); bannerTimer = setTimeout(() => el.classList.remove('show'), 2400);
}
function showPopup(text) {
  const el = $('popup'); el.textContent = text;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(popupTimer); popupTimer = setTimeout(() => el.classList.remove('show'), 820);
}

// ---------- Spawn ----------
const PLATES = ['B 1234 EV', 'B 5678 LS', 'B 9012 KW', 'B 3456 SP', 'B 7890 TB', 'B 2468 JK'];
function spawnTraffic(z = 260) {
  // Sisakan minimal satu celah: jangan penuhi semua lajur di z yang sama
  const lane = LANES[Math.floor(Math.random() * LANES.length)];
  const near = state.traffic.filter((v) => Math.abs(v.z - z) < 16);
  if (near.some((v) => Math.abs(v.x - lane) < 0.4)) return;
  if (new Set(near.map((v) => v.x)).size >= 3) return;
  const t = TRAFFIC_TYPES[Math.floor(Math.random() * TRAFFIC_TYPES.length)];
  state.traffic.push({
    kind: t.kind, label: t.label, w: t.w, x: lane, z,
    color: t.colors[Math.floor(Math.random() * t.colors.length)],
    speed: 16 + Math.random() * 30, plate: PLATES[Math.floor(Math.random() * PLATES.length)],
    counted: false,
  });
}
function spawnPickup() {
  state.pickups.push({ x: LANES[Math.floor(Math.random() * LANES.length)], z: 260 });
}

// ---------- Update ----------
function update(dt) {
  const v = state.vehicle.stats;
  const topSpeed = 62 + v.top * 7.5;               // 99–137 km/j
  const accel = 13 + v.torque * 2.6;               // km/j per detik
  const gas = state.keys.ArrowUp || state.keys.KeyW || state.touch.gas;
  const brake = state.keys.ArrowDown || state.keys.KeyS || state.touch.brake;
  const left = state.keys.ArrowLeft || state.keys.KeyA || state.touch.left;
  const right = state.keys.ArrowRight || state.keys.KeyD || state.touch.right;

  if (gas && state.battery > 0) state.speed += accel * dt * (1 - state.speed / (topSpeed * 1.15));
  else state.speed -= (brake ? 62 : 7) * dt;
  if (brake) state.speed -= 30 * dt;
  state.speed = Math.max(0, Math.min(topSpeed, state.speed));

  const steer = (right ? 1 : 0) - (left ? 1 : 0);
  const agility = 0.85 + v.agility * 0.24;
  state.playerX += steer * agility * dt * (0.35 + state.speed / topSpeed);
  state.playerX = Math.max(-1.42, Math.min(1.42, state.playerX));
  state.lean += ((steer || 0) - state.lean) * Math.min(1, dt * 8);

  const meters = (state.speed / 3.6) * dt * 2.1;   // skala arcade biar rute ~3 menit
  state.distance += meters;
  state.elapsed += dt;
  state.score += meters * (1 + state.combo * 0.08);

  // Baterai: boros saat ngebut, regen dari nyelip & SPKLU
  const drain = (0.16 + Math.pow(state.speed / topSpeed, 2) * 0.85) * (11 - v.battery) / 6;
  state.battery = Math.max(0, state.battery - drain * dt);
  if (state.battery <= 0 && state.speed < 4) {
    return gameOver('🪫 Baterai habis di malam Natal!', `Motor listrikmu berhenti di ${checkpointName()}, di bawah lampu Natal. Lain kali rajin nyelip tipis buat regen, atau sambar kado SPKLU 🎁⚡.`);
  }

  // Checkpoint
  const idx = CHECKPOINTS.filter((c) => state.distance >= c.at).length - 1;
  if (idx > state.checkpointIdx) {
    state.checkpointIdx = idx;
    showBanner(`🎄 📍 ${CHECKPOINTS[idx].name} 🎁`);
    audio.bells([1568, 2093, 2637]);
  }
  if (state.distance >= ROUTE_METERS) {
    state.score += state.battery * 20 + state.health * 300;
    audio.bells([1568, 2093, 2637, 3136, 2637, 2093]);
    return gameOver('🎄 SAMPAI PASAR REBO! 🎅', `Lebak Bulus → Pasar Rebo tembus pakai ${state.vehicle.name} Edisi Natal. Senyap, bersih, tetap nyelip. Selamat Natal! 🎁`);
  }

  // Spawn makin rapat seiring jarak
  state.spawnIn -= meters;
  if (state.spawnIn <= 0) {
    spawnTraffic();
    if (Math.random() < 0.45) spawnTraffic(268);
    state.spawnIn = Math.max(17, 40 - state.distance / 260) * (0.7 + Math.random() * 0.7);
  }
  state.pickupIn -= meters;
  if (state.pickupIn <= 0) { spawnPickup(); state.pickupIn = 750 + Math.random() * 650; }

  state.invuln = Math.max(0, state.invuln - dt);
  state.shake = Math.max(0, state.shake - dt * 2.4);

  // Lalu lintas
  for (const t of state.traffic) {
    const prevZ = t.z;
    t.z -= ((state.speed - t.speed) / 3.6) * dt * 2.1;
    const gap = Math.abs(t.x - state.playerX);
    const overlap = gap < (t.w / 2 + 0.21);
    if (!t.counted && prevZ > 0 && t.z <= 0) {
      t.counted = true;
      if (!overlap && gap < t.w / 2 + 0.52 && state.speed > 38) {
        state.combo += 1; state.bestCombo = Math.max(state.bestCombo, state.combo);
        state.nearMisses += 1;
        const pts = 100 + state.combo * 50;
        state.score += pts;
        state.battery = Math.min(100, state.battery + 2);
        showPopup(`${NEAR_MISS_TEXT[Math.floor(Math.random() * NEAR_MISS_TEXT.length)]} +${pts}`);
        audio.nearMiss(state.combo);
      } else if (gap >= t.w / 2 + 0.52) {
        state.combo = 0;
      }
    }
    if (overlap && t.z > -4.5 && t.z < 4.5 && state.invuln <= 0 && state.speed > 12) {
      state.health -= 1; state.combo = 0; state.invuln = 1.6; state.shake = 1;
      state.speed = Math.min(state.speed, t.speed * 0.55);
      state.playerX += (state.playerX < t.x ? -0.32 : 0.32);
      audio.crash(); buzz([70, 40, 70]);
      if (state.health <= 0) {
        return gameOver('💥 Bodi penyok total!', `Senggolan terakhir di ${checkpointName()}. Topi Santanya miring, motor listriknya masuk bengkel dulu, ya. 🎄`);
      }
      showPopup('ADUH! 💥');
    }
  }
  state.traffic = state.traffic.filter((t) => t.z > -22);

  for (const p of state.pickups) {
    p.z -= (state.speed / 3.6) * dt * 2.1;
    if (!p.taken && Math.abs(p.z) < 5 && Math.abs(p.x - state.playerX) < 0.42) {
      p.taken = true;
      state.battery = Math.min(100, state.battery + 30);
      state.score += 150;
      showPopup('🎁⚡ NGECAS +30%');
      audio.pickup();
    }
  }
  state.pickups = state.pickups.filter((p) => !p.taken && p.z > -15);
  audio.setSpeed(state.speed, true);
  updateHud();
}

function updateHud() {
  $('score').textContent = Math.floor(state.score).toLocaleString('id-ID');
  $('combo').textContent = state.combo > 1 ? `COMBO x${state.combo} 🔥` : '';
  $('speed').textContent = Math.round(state.speed);
  $('battFill').style.width = `${state.battery}%`;
  $('battFill').classList.toggle('low', state.battery < 25);
  $('battText').textContent = `${Math.round(state.battery)}%`;
  $('health').textContent = '♥'.repeat(Math.max(0, state.health)) + '♡'.repeat(Math.max(0, 4 - state.health));
  $('checkpoint').textContent = `🎄 ${checkpointName()}`;
  $('routeFill').style.width = `${Math.min(100, state.distance / ROUTE_METERS * 100)}%`;
  $('routeText').textContent = `${(state.distance / 1000).toFixed(1).replace('.', ',')} / 6,3 km`;
}

// ---------- Render loop ----------
let last = performance.now();
function frame(now) {
  // Jaga-jaga rotasi/fullscreen di HP: kalau ukuran tampil canvas sudah
  // berubah tapi event resize kelewat, samakan lagi sebelum menggambar.
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (Math.abs(canvas.clientWidth * dpr - state.view.w) > 2 ||
      Math.abs(canvas.clientHeight * dpr - state.view.h) > 2) resize();
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  const inSurvival = state.gameMode === 'survival' && state.mode !== 'menu' && survival.state.active;
  if (state.mode === 'playing' && inSurvival) survival.update(dt, { keys: state.keys });
  else if (state.mode === 'playing') update(dt);
  else if (state.mode === 'menu') { state.distance += dt * 14; state.speed = 0; } // latar jalan pelan di menu
  if (inSurvival) {
    ctx.save();
    if (state.shake > 0) ctx.translate((Math.random() - 0.5) * 14 * state.shake, (Math.random() - 0.5) * 10 * state.shake);
    survival.draw(ctx, canvas, state.time);
    ctx.restore();
    drawSnow(ctx, state);
    requestAnimationFrame(frame);
    return;
  }
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * 14 * state.shake, (Math.random() - 0.5) * 10 * state.shake);
  drawScene(ctx, state);
  const sorted = [...state.traffic].sort((a, b) => b.z - a.z);
  for (const p of state.pickups) drawPickup(ctx, state, p);
  for (const t of sorted) drawTrafficVehicle(ctx, state, t);
  if (state.mode !== 'menu') {
    if (!(state.invuln > 0 && Math.floor(state.time * 10) % 2 === 0)) drawPlayer(ctx, state);
  }
  ctx.restore();
  drawSnow(ctx, state);
  requestAnimationFrame(frame);
}

// ---------- Input ----------
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  state.keys[e.code] = true;
  if (e.code === 'Space' && state.mode === 'playing' && state.gameMode === 'race') audio.horn();
  if (state.mode === 'playing' && state.gameMode === 'survival' && !e.repeat) {
    if (e.code === 'KeyE') survival.toggleMount();
    if (e.code === 'KeyF') survival.punch();
    if (e.code === 'KeyG') survival.spray();
    if (e.code === 'KeyH' || e.code === 'Space') survival.horn();
  }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (state.mode === 'playing') pause(true); else if (state.mode === 'paused') pause(false);
  }
  if (e.code === 'KeyF' && !(state.mode === 'playing' && state.gameMode === 'survival') && !e.metaKey && !e.ctrlKey && !e.altKey) {
    const t = e.target;
    if (!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable))) toggleFullscreen();
  }
  if (e.code === 'Enter' && state.mode === 'menu' && $('leaderboardOverlay').hidden) start();
  if (e.code === 'Enter' && state.mode === 'over') start();
});
window.addEventListener('keyup', (e) => { state.keys[e.code] = false; });

// Multi-touch sejati: tiap tombol melacak pointerId-nya sendiri, jadi
// belok + gas bisa ditahan barengan pakai dua jempol.
function bindPad(id, key) {
  const el = $(id);
  const pointers = padPointers[key];
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audio.ensure();
    try { el.setPointerCapture(e.pointerId); } catch { /* abaikan */ }
    pointers.add(e.pointerId);
    state.touch[key] = true;
    el.classList.add('on');
    buzz(12);
  });
  const release = (e) => {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size === 0) { state.touch[key] = false; el.classList.remove('on'); }
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('lostpointercapture', release);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
bindPad('btnLeft', 'left'); bindPad('btnRight', 'right');
bindPad('btnGas', 'gas'); bindPad('btnBrake', 'brake');
$('btnHorn').addEventListener('pointerdown', (e) => {
  e.preventDefault(); audio.ensure(); audio.horn(); buzz(25);
  $('btnHorn').classList.add('on');
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'])
  $('btnHorn').addEventListener(t, () => $('btnHorn').classList.remove('on'));
$('btnHorn').addEventListener('contextmenu', (e) => e.preventDefault());
$('btnPauseCtl').addEventListener('click', () => { if (state.mode === 'playing') pause(true); });
$('padBtn').addEventListener('click', () => {
  state.controllerOn = !state.controllerOn;
  localStorage.setItem(PAD_KEY, state.controllerOn ? 'on' : 'off');
  if (!state.controllerOn) clearPad();
  updateController();
  toast(state.controllerOn
    ? '🎮 Controller layar ditampilkan — tahan ◀ ▶ dan GAS barengan!'
    : '🎮 Controller layar disembunyikan. Keyboard & geser jari tetap jalan.');
});

// Geser jari di layar buat belok
let swipeX = null;
canvas.addEventListener('pointerdown', (e) => { swipeX = e.clientX; });
canvas.addEventListener('pointermove', (e) => {
  if (swipeX === null || state.mode !== 'playing' || state.gameMode !== 'race') return;
  const dx = e.clientX - swipeX;
  state.playerX = Math.max(-1.42, Math.min(1.42, state.playerX + dx / 160));
  state.lean = Math.max(-1, Math.min(1, dx / 40));
  swipeX = e.clientX;
});
window.addEventListener('pointerup', () => { swipeX = null; });

$('startBtn').addEventListener('click', start);
$('restartBtn').addEventListener('click', start);
$('changeBtn').addEventListener('click', toMenu);
$('quitBtn').addEventListener('click', () => {
  if (state.gameMode === 'survival' && survival.state.active && !survival.state.over) {
    $('pauseOverlay').hidden = true;
    survival.finish('🏁 Survival selesai — pulang kampung');
  } else toMenu();
});
$('resumeBtn').addEventListener('click', () => pause(false));
$('pauseBtn').addEventListener('click', () => { if (state.mode === 'playing') pause(true); else if (state.mode === 'paused') pause(false); });
$('soundBtn').addEventListener('click', () => {
  audio.ensure();
  $('soundBtn').textContent = audio.toggle() ? '🔊' : '🔇';
});
document.addEventListener('visibilitychange', () => { if (document.hidden && state.mode === 'playing') pause(true); });
$('fsBtn').addEventListener('click', toggleFullscreen);
$('fsMenuBtn').addEventListener('click', toggleFullscreen);
$('leaderboardBtn').addEventListener('click', openLeaderboard);
$('overLeaderboardBtn').addEventListener('click', openLeaderboard);
$('lbCloseBtn').addEventListener('click', () => { $('leaderboardOverlay').hidden = true; });
window.addEventListener('storage', (e) => {
  if (e.key === 'chainlyid_session' || e.key === 'chainlyid_profile') renderAccount();
});

// ---------- Pilih mode: Balap / Survival 🗺️ ----------
function updateModeUi() {
  const survivalMode = state.gameMode === 'survival';
  $('modeRaceBtn').classList.toggle('selected', !survivalMode);
  $('modeSurvivalBtn').classList.toggle('selected', survivalMode);
  $('modeRaceBtn').setAttribute('aria-selected', survivalMode ? 'false' : 'true');
  $('modeSurvivalBtn').setAttribute('aria-selected', survivalMode ? 'true' : 'false');
  $('survivalHint').hidden = !survivalMode;
  $('startBtn').textContent = survivalMode ? 'MULAI SURVIVAL 🗺️⚡' : 'GAS NATAL! 🎄⚡';
}
$('modeRaceBtn').addEventListener('click', () => { state.gameMode = 'race'; audio.ensure(); audio.beep(740, 0.06, 'triangle', 0.05); updateModeUi(); });
$('modeSurvivalBtn').addEventListener('click', () => { state.gameMode = 'survival'; audio.ensure(); audio.bells([1319, 1760]); updateModeUi(); });

// Controller survival: D-pad + LARI (tahan) + MOTOR (ketuk)
function bindSurvivalPad(id, key) {
  const el = $(id);
  const pointers = new Set();
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault(); audio.ensure();
    try { el.setPointerCapture(e.pointerId); } catch { /* abaikan */ }
    pointers.add(e.pointerId);
    survival.state.touch[key] = true;
    el.classList.add('on'); buzz(12);
  });
  const release = (e) => {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size === 0) { survival.state.touch[key] = false; el.classList.remove('on'); }
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('lostpointercapture', release);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
bindSurvivalPad('svUp', 'up'); bindSurvivalPad('svDown', 'down');
bindSurvivalPad('svLeft', 'left'); bindSurvivalPad('svRight', 'right');
bindSurvivalPad('svSprint', 'sprint');
$('svMount').addEventListener('pointerdown', (e) => {
  e.preventDefault(); audio.ensure(); survival.toggleMount();
  $('svMount').classList.add('on');
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'])
  $('svMount').addEventListener(t, () => $('svMount').classList.remove('on'));
$('svMount').addEventListener('contextmenu', (e) => e.preventDefault());
$('svPauseCtl').addEventListener('click', () => { if (state.mode === 'playing') pause(true); });
for (const [id, fn] of [['svPunch', () => survival.punch()], ['svSpray', () => survival.spray()], ['svHorn', () => survival.horn()]]) {
  const el = $(id);
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); audio.ensure(); fn(); el.classList.add('on'); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'])
    el.addEventListener(t, () => el.classList.remove('on'));
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}

// ---------- Boot ----------
resize();
updateModeUi();
updateController();
updateFsUi();
buildMenu();
renderAccount();
handleAuthReturn();
renderAccount();
if (getSession()) recordActivity('visit');
requestAnimationFrame(frame);
window.__nyelipReady = true;
$('loading').remove();
