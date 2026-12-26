import { VEHICLES, CHECKPOINTS, ROUTE_METERS, TRAFFIC_TYPES, NEAR_MISS_TEXT, ROUTES, RACE_MODES, RIVALS, WEATHERS, UPGRADES, UPGRADE_COSTS, CUSTOM_COLORS, DECALS, HORNS, VEHICLE_CATEGORIES, ALL_VEHICLES, ENERGY_LABEL } from './data.js';
import { drawScene, drawTrafficVehicle, drawPickup, drawPlayer, drawSnow, drawRider, drawPolice, drawWeatherFx } from './render.js';
import { GameAudio } from './audio.js';
import { ChristmasMusic } from './music.js';
import { createSantaBackground } from './santa-bg.js';
import { initProfile } from './profile.js';
import { getSession, getProfilePhoto, authUrl, goLogin, logout, recordActivity, getLeaderboard, submitScore, myBest, savePending, takePending } from './account.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
const audio = new GameAudio();
const music = new ChristmasMusic();
window.__chainlyMusic = music; // buat smoke test
const LANES = [-1.125, -0.375, 0.375, 1.125];
const HIGH_KEY = 'nyelipListrikHighScore';
const PAD_KEY = 'nyelipListrikController';
const padPref = localStorage.getItem(PAD_KEY);
const padDefaultOn = window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 820;

const state = {
  mode: 'menu', // menu | playing | paused | over
  screen: 'hub', // hub (Chainly Games) | racing
  vehicle: { ...VEHICLES[0], cat: 'motor', width: 1 },
  view: { w: 800, h: 600 },
  time: 0, distance: 0, speed: 0, playerX: 0.375, lean: 0,
  battery: 100, health: 3, score: 0, combo: 0, bestCombo: 0, nearMisses: 0,
  traffic: [], pickups: [], spawnIn: 30, pickupIn: 500,
  invuln: 0, shake: 0, checkpointIdx: 0, startedAt: 0, elapsed: 0, runId: null, submitted: false,
  keys: {}, touch: { left: false, right: false, gas: false, brake: false, turbo: false },
  // --- update balap v1.5 ---
  raceMode: 'bebas', route: ROUTES[0], weatherPick: 'acak', weather: 'natal',
  rivals: [], racePos: 8, turbo: 0, boosting: false, drafting: false,
  wanted: 0, heat: 0, lastCrimeAt: -99, police: null, bustedMeter: 0, raziaIdx: 0, crashes: 0,
  ghost: null, ghostRec: [], ghostTimer: 0, ghostDelta: null,
  wallet: 150000, upgrades: { battery: 1, motor: 1, tires: 1, brake: 1 },
  custom: { bike: null, helmet: null, jacket: null, decal: 'petir', horn: 'klasik' },
  championship: 0, bestTimes: {}, daily: null, rewardPaid: false,
  quality: localStorage.getItem('nyelipQuality') || 'otomatis', qLevel: 1, qTimer: 0,
  padSize: localStorage.getItem('nyelipPadSize') || 'sedang',
  padOpacity: Number(localStorage.getItem('nyelipPadOpacity') || 1),
  buzzOn: localStorage.getItem('nyelipBuzz') !== 'off', steerVal: 0, hudTimer: 0,
  controllerOn: padPref === null ? padDefaultOn : padPref === 'on',
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  high: Number(localStorage.getItem(HIGH_KEY) || 0),
};
window.__game = state; // buat smoke test

// ---------- Profil balap: dompet, upgrade, kustomisasi ----------
const RACE_PROFILE_KEY = 'nyelipRaceProfile';
const rp = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');
function loadWallet() {
  // Dompet kini milik profil balap. Sekali migrasi: kalau profil belum punya
  // wallet, ambil saldo lama dari save mode lama (tidak ditampilkan lagi).
  try {
    const pr = JSON.parse(localStorage.getItem(RACE_PROFILE_KEY) || 'null');
    if (pr && typeof pr.wallet === 'number') { state.wallet = pr.wallet; return; }
    const old = JSON.parse(localStorage.getItem('nyelipSurvivalProgress') || 'null');
    state.wallet = old?.money ?? 150000;
  } catch { state.wallet = 150000; }
}
function saveWallet() { saveRaceProfile(); }
function loadRaceProfile() {
  loadWallet();
  try {
    const pr = JSON.parse(localStorage.getItem(RACE_PROFILE_KEY) || 'null');
    if (pr) {
      Object.assign(state.upgrades, pr.upgrades || {});
      Object.assign(state.custom, pr.custom || {});
      state.championship = pr.championship || 0;
      state.bestTimes = pr.bestTimes || {};
      state.ghostStore = pr.ghosts || {};
      state.dailyDone = pr.dailyDone || null;
      if (pr.vehicleId) state.vehicle = ALL_VEHICLES.find((v) => v.id === pr.vehicleId) || state.vehicle;
      if (pr.routeId) state.route = ROUTES.find((r) => r.id === pr.routeId) || ROUTES[0];
      if (pr.raceMode) state.raceMode = pr.raceMode;
      if (pr.weatherPick) state.weatherPick = pr.weatherPick;
    }
  } catch { /* abaikan */ }
  state.ghostStore = state.ghostStore || {};
  state.daily = dailyChallenge();
}
function saveRaceProfile() {
  try {
    localStorage.setItem(RACE_PROFILE_KEY, JSON.stringify({
      wallet: Math.round(state.wallet),
      upgrades: state.upgrades, custom: state.custom, championship: state.championship,
      bestTimes: state.bestTimes, ghosts: state.ghostStore, dailyDone: state.dailyDone,
      routeId: state.route.id, raceMode: state.raceMode, weatherPick: state.weatherPick, vehicleId: state.vehicle.id,
    }));
  } catch { /* abaikan */ }
}
// Tantangan harian deterministik dari tanggal (sama buat semua pemain hari itu)
function dailyChallenge(date = new Date()) {
  const key = date.toISOString().slice(0, 10);
  let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const route = ROUTES[h % ROUTES.length];
  const types = [
    { kind: 'time', label: (r) => `Finis rute ${r.name} di bawah ${Math.round(r.meters / 52)} detik`, target: Math.round(route.meters / 52) },
    { kind: 'combo', label: () => 'Capai combo nyelip x8 dalam satu balapan', target: 8 },
    { kind: 'clean', label: (r) => `Finis rute ${r.name} tanpa nabrak sama sekali`, target: 0 },
    { kind: 'nearmiss', label: () => 'Kumpulkan 15 nyelip tipis dalam satu balapan', target: 15 },
  ];
  const t = types[Math.floor(h / 7) % types.length];
  return { date: key, routeId: route.id, routeName: route.name, kind: t.kind, target: t.target,
    label: t.label(route), reward: 150000 };
}
function effStats() {
  const v = state.vehicle.stats, u = state.upgrades;
  return {
    top: v.top + (u.motor - 1) * 0.55,
    torque: v.torque + (u.motor - 1) * 0.5,
    agility: v.agility + (u.tires - 1) * 0.45,
    battery: v.battery + (u.battery - 1) * 0.6,
    tough: v.tough,
    brake: 1 + (u.brake - 1) * 0.18,
    grip: (WEATHERS.find((w) => w.id === state.weather)?.grip ?? 1) * (0.92 + (u.tires - 1) * 0.035),
  };
}
loadRaceProfile();

function dprCap() { return [1, 1.5, 2][state.qLevel ?? 1]; }
function applyQuality() {
  if (state.quality === 'ringan') state.qLevel = 0;
  else if (state.quality === 'sedang') state.qLevel = 1;
  else if (state.quality === 'tinggi') state.qLevel = 2;
  else if (state.qLevel === undefined) state.qLevel = 1;
  document.body.classList.toggle('q-ringan', state.qLevel === 0);
  if (window.__santaBg) window.__santaBg.setQuality(state.qLevel);
}
function resize() {
  const r = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, dprCap());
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
function bikeSvg(v, cust = null) {
  if (cust) v = { ...v, color: cust.bike || v.color, accent: v.accent };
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
const STAT_LABELS = [['top', 'Ngebut'], ['torque', 'Tarikan'], ['agility', 'Lincah'], ['battery', 'Energi'], ['tough', 'Tahan senggol']];
function buildMenu() {
  $('highScore').textContent = `🏆 ${state.high.toLocaleString('id-ID')}`;
  const catRow = $('vehicleCatRow'); catRow.innerHTML = '';
  VEHICLE_CATEGORIES.forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'weather-chip' + (state.vehicle.cat === c.id ? ' selected' : '');
    b.dataset.vehicleCat = c.id; b.textContent = `${c.emoji} ${c.name}`;
    b.addEventListener('click', () => {
      state.vehicle = ALL_VEHICLES.find((v) => v.cat === c.id) || state.vehicle;
      audio.ensure(); audio.beep(740, 0.06, 'triangle', 0.05);
      saveRaceProfile(); buildMenu();
    });
    catRow.appendChild(b);
  });
  const cat = VEHICLE_CATEGORIES.find((c) => c.id === state.vehicle.cat);
  $('vehicleCatDesc').textContent = cat ? `${cat.emoji} ${cat.desc}` : '';
  const grid = $('vehicleGrid');
  grid.innerHTML = '';
  ALL_VEHICLES.filter((v) => v.cat === state.vehicle.cat).forEach((v) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'card' + (v === state.vehicle ? ' selected' : '');
    b.setAttribute('role', 'option');
    b.setAttribute('aria-selected', v === state.vehicle ? 'true' : 'false');
    b.dataset.vehicle = v.id;
    const upBonus = { top: (state.upgrades.motor - 1) * 0.55, torque: (state.upgrades.motor - 1) * 0.5,
      agility: (state.upgrades.tires - 1) * 0.45, battery: (state.upgrades.battery - 1) * 0.6, tough: 0 };
    b.innerHTML = `${bikeSvg(v, v === state.vehicle ? state.custom : null)}<h3>${v.name}</h3><p>${v.tag}</p>` + STAT_LABELS.map(([k, label]) => {
      const eff = Math.min(12, v.stats[k] + upBonus[k]);
      return `<div class="stat"><span>${label}</span><span class="bar"><span class="fill" style="display:block;width:${Math.min(100, eff * 10)}%;background:${v.color}"></span></span><span>${Math.round(eff * 10) / 10}/10</span></div>`;
    }).join('');
    b.addEventListener('click', () => { state.vehicle = v; audio.ensure(); audio.beep(740, 0.06, 'triangle', 0.05); saveRaceProfile(); buildMenu(); });
    grid.appendChild(b);
  });
}

// ---------- Menu balap: sub-mode, rute, cuaca, garasi ----------
function fmtTime(sec) {
  if (!sec && sec !== 0) return '—';
  const m = Math.floor(sec / 60), ss = Math.floor(sec % 60);
  return `${m}:${String(ss).padStart(2, '0')}`;
}
function buildRaceSetup() {
  const mg = $('raceModeGrid'); mg.innerHTML = '';
  RACE_MODES.forEach((m) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'mode-card' + (state.raceMode === m.id ? ' selected' : '');
    b.dataset.raceMode = m.id;
    b.setAttribute('aria-selected', state.raceMode === m.id ? 'true' : 'false');
    b.innerHTML = `<span class="mode-emoji">${m.emoji}</span><strong>${m.name}</strong><span>${m.desc}</span>`;
    b.addEventListener('click', () => {
      state.raceMode = m.id;
      if (m.id === 'harian') state.route = ROUTES.find((r) => r.id === state.daily.routeId) || state.route;
      audio.ensure(); audio.beep(740, 0.06, 'triangle', 0.05);
      saveRaceProfile(); buildRaceSetup();
    });
    mg.appendChild(b);
  });
  const dc = $('dailyCard');
  const done = state.dailyDone === state.daily.date;
  dc.hidden = state.raceMode !== 'harian';
  dc.innerHTML = `🎯 <b>Tantangan hari ini (${state.daily.date}):</b> ${state.daily.label} di rute <b>${state.daily.routeName}</b>. Hadiah <b>${rp(state.daily.reward)}</b>. ${done ? '✅ Sudah selesai hari ini — main lagi tetap dapat Rp balapan biasa.' : 'Belum selesai, gas!'}`;
  const rg = $('routeGrid'); rg.innerHTML = '';
  ROUTES.forEach((r) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'route-card' + (state.route.id === r.id ? ' selected' : '');
    b.dataset.route = r.id;
    b.setAttribute('aria-selected', state.route.id === r.id ? 'true' : 'false');
    const best = state.bestTimes[r.id];
    b.innerHTML = `<span class="route-emoji">${r.emoji}</span><h3>${r.name}</h3><p>${r.desc}</p>
      <div class="route-meta"><span>${(r.meters / 1000).toFixed(1).replace('.', ',')} km</span><span>${r.difficulty}</span>
      <span>${r.checkpoints[0].name} → ${r.checkpoints[r.checkpoints.length - 1].name}</span>
      ${best ? `<span>⏱️ Terbaik ${fmtTime(best)}</span>` : ''}</div>`;
    b.addEventListener('click', () => {
      state.route = r; audio.ensure(); audio.beep(660, 0.06, 'triangle', 0.05);
      saveRaceProfile(); buildRaceSetup();
    });
    rg.appendChild(b);
  });
  const wr = $('weatherRow'); wr.innerHTML = '';
  WEATHERS.forEach((w) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'weather-chip' + (state.weatherPick === w.id ? ' selected' : '');
    b.dataset.weather = w.id;
    b.textContent = `${w.emoji} ${w.name}`;
    b.addEventListener('click', () => {
      state.weatherPick = w.id; audio.ensure(); audio.beep(880, 0.05, 'triangle', 0.04);
      saveRaceProfile(); buildRaceSetup();
    });
    wr.appendChild(b);
  });
  const qr = $('qualityRow'); qr.innerHTML = '';
  [['otomatis', '🤖 Otomatis'], ['ringan', '🪶 Ringan'], ['sedang', '⚖️ Sedang'], ['tinggi', '✨ Tinggi']].forEach(([id, label]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'weather-chip' + (state.quality === id ? ' selected' : '');
    b.dataset.quality = id; b.textContent = label;
    b.addEventListener('click', () => {
      state.quality = id; localStorage.setItem('nyelipQuality', id);
      if (id === 'otomatis') state.qLevel = 1;
      applyQuality(); resize(); buildRaceSetup();
      toast(`⚙️ Kualitas: ${label}`);
    });
    qr.appendChild(b);
  });
  applyPadPrefs();
  const s = getSession();
  $('raceProfileLine').innerHTML =
    `💰 Dompet <b>${rp(state.wallet)}</b> · 🏆 Poin kejuaraan turnamen <b>${state.championship}</b>` +
    ` · 🔧 Upgrade Baterai Lv${state.upgrades.battery} · Motor Lv${state.upgrades.motor} · Ban Lv${state.upgrades.tires} · Rem Lv${state.upgrades.brake}` +
    (s ? ` · 🎨 Kustomisasi tersimpan buat <b>${esc(s.name || s.email)}</b> (di perangkat ini)` : '');
}
function renderGarage() {
  $('garageWallet').textContent = `💰 Dompet: ${rp(state.wallet)}`;
  const s = getSession();
  $('garagePreview').innerHTML = `${bikeSvg(state.vehicle, state.custom)}
    <div class="gp-name">${state.vehicle.name}${s ? ` · rider ${esc(s.name || s.email)}` : ''}</div>`;
  const ul = $('upgradeList'); ul.innerHTML = '';
  UPGRADES.forEach((u0) => {
    const u = u0.id === 'battery'
      ? { ...u0, name: { sepeda: 'Stamina', santa: 'Sihir Natal', rusa: 'Energi Rusa' }[state.vehicle.cat] || u0.name,
          emoji: { sepeda: '🦵', santa: '✨', rusa: '🥕' }[state.vehicle.cat] || u0.emoji }
      : u0;
    const lv = state.upgrades[u.id];
    const cost = lv >= 5 ? null : UPGRADE_COSTS[lv]; // biaya naik dari Lv ini ke Lv berikutnya
    const row = document.createElement('div'); row.className = 'upgrade-row';
    row.innerHTML = `<div class="up-info"><div class="up-name">${u.emoji} ${u.name} <span class="up-pips">${'●'.repeat(lv)}${'○'.repeat(5 - lv)}</span> Lv${lv}/5</div>
      <div class="up-desc">${u.desc}</div></div>`;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'up-btn'; btn.dataset.upgrade = u.id;
    btn.textContent = lv >= 5 ? 'MAX ⭐' : `Upgrade ${rp(cost)}`;
    btn.disabled = lv >= 5 || state.wallet < cost;
    btn.addEventListener('click', () => {
      if (state.upgrades[u.id] >= 5 || state.wallet < cost) return;
      state.wallet -= cost; state.upgrades[u.id] += 1;
      saveWallet(); saveRaceProfile();
      audio.ensure(); audio.bells([1319, 1760, 2637]); buzz(30);
      toast(`🔧 ${u.name} naik ke Lv${state.upgrades[u.id]}! Sisa dompet ${rp(state.wallet)}`);
      renderGarage(); buildMenu(); buildRaceSetup();
    });
    row.appendChild(btn); ul.appendChild(row);
  });
  const cl = $('customList'); cl.innerHTML = '';
  const groups = [
    ['bike', '🏍️ Warna motor', 'color'], ['helmet', '🪖 Warna helm', 'color'], ['jacket', '🧥 Warna jaket', 'color'],
  ];
  for (const [key, label] of groups) {
    const g = document.createElement('div'); g.className = 'custom-group';
    g.innerHTML = `<div class="cg-label">${label}</div>`;
    const row = document.createElement('div'); row.className = 'swatch-row';
    CUSTOM_COLORS.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'swatch' + (state.custom[key] === c ? ' selected' : '');
      b.style.background = c; b.dataset.customKey = key; b.dataset.customVal = c;
      b.setAttribute('aria-label', `${label} ${c}`);
      b.addEventListener('click', () => {
        state.custom[key] = c; saveRaceProfile(); audio.ensure(); audio.beep(740, 0.05, 'triangle', 0.04);
        renderGarage(); buildMenu();
      });
      row.appendChild(b);
    });
    const def = document.createElement('button');
    def.type = 'button'; def.className = 'pick-chip' + (!state.custom[key] ? ' selected' : '');
    def.textContent = 'Bawaan motor';
    def.addEventListener('click', () => { state.custom[key] = null; saveRaceProfile(); renderGarage(); buildMenu(); });
    row.appendChild(def);
    g.appendChild(row); cl.appendChild(g);
  }
  const dg = document.createElement('div'); dg.className = 'custom-group';
  dg.innerHTML = '<div class="cg-label">✨ Stiker punggung</div>';
  const drow = document.createElement('div'); drow.className = 'chip-row';
  DECALS.forEach((d) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pick-chip' + (state.custom.decal === d.id ? ' selected' : '');
    b.dataset.decal = d.id; b.textContent = `${d.emoji} ${d.name}`;
    b.addEventListener('click', () => { state.custom.decal = d.id; saveRaceProfile(); renderGarage(); });
    drow.appendChild(b);
  });
  dg.appendChild(drow); cl.appendChild(dg);
  const hg = document.createElement('div'); hg.className = 'custom-group';
  hg.innerHTML = '<div class="cg-label">📣 Suara klakson</div>';
  const hrow = document.createElement('div'); hrow.className = 'chip-row';
  HORNS.forEach((hn) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pick-chip' + (state.custom.horn === hn.id ? ' selected' : '');
    b.dataset.horn = hn.id; b.textContent = hn.name;
    b.addEventListener('click', () => {
      state.custom.horn = hn.id; saveRaceProfile(); audio.ensure(); audio.horn(hn.id); renderGarage();
    });
    hrow.appendChild(b);
  });
  hg.appendChild(hrow); cl.appendChild(hg);
}

// ---------- Akun ChainlySSO + Leaderboard ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let toastTimer = 0;
function toast(text) {
  const el = $('toast'); el.textContent = text; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 4200);
}
function renderAccountBar(bar) {
  if (!bar) return;
  const s = getSession();
  if (s) {
    const photo = getProfilePhoto();
    const initial = esc((s.name || s.email).trim().charAt(0).toUpperCase());
    bar.innerHTML = `<button type="button" class="account-chip" data-acct="profile" title="Buka profil ChainlySSO" style="font:inherit;cursor:pointer">${photo ? `<img src="${esc(photo)}" alt="">` : `<span class="account-ava">${initial}</span>`}🎅 ${esc(s.name || s.email)} <span data-sso-sync data-sso-short>● …</span></button>
      <span class="account-note">Satu akun ChainlySSO untuk semua game</span>
      <button type="button" class="acct-btn logout" data-acct="logout">Keluar</button>`;
  } else {
    bar.innerHTML = `<span class="account-note">Main sebagai tamu bisa, tapi login biar skormu masuk leaderboard:</span>
      <button type="button" class="acct-btn" data-acct="login">Masuk dengan ChainlySSO</button>
      <button type="button" class="acct-btn register" data-acct="register">Daftar</button>`;
  }
  bar.querySelectorAll('[data-acct]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.acct === 'profile') { window.__chainlyProfile?.open(); }
    else if (b.dataset.acct === 'logout') { logout(); renderAccount(); renderHub(); toast('Sampai jumpa! Kamu sudah keluar dari ChainlySSO.'); }
    else goLogin(b.dataset.acct);
  }));
}
function renderAccount() {
  renderAccountBar($('accountBar'));
  renderAccountBar($('hubAccountBar'));
}
function renderLeaderboard() {
  const s = getSession();
  const rows = getLeaderboard().filter((r) => !/^Survival\b/i.test(r.checkpoint || '')).slice(0, 20); // entri mode lama disembunyikan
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
    checkpoint: override ? override.checkpoint : `${state.route.name} · ${checkpointName()}`,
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
  if (status) {
    const backTo = localStorage.getItem('chainlyGamesReturn');
    localStorage.removeItem('chainlyGamesReturn');
    history.replaceState(null, '', location.pathname + (backTo === 'racing' ? '#racing' : ''));
    if (backTo === 'racing') showRacing(false);
  }
  if (s) {
    const pending = takePending();
    if (pending) {
      const { rank } = submitScore({ ...pending, name: s.name || s.email, email: s.email });
      toast(`🏆 Skor pending tersimpan! Peringkat #${rank} atas nama ${s.name || s.email}.`);
    }
  }
}
window.__nyelipAuthUrl = authUrl; // buat smoke test


// ---------- 🎮 Chainly Games super-app hub ----------
const HUB_GAMES = [
  { id: 'racing', ico: '🏁🎄', title: 'ChainlyRacing', cat: 'balap', tag: '🏁 Balap · Unggulan', featured: true,
    desc: 'Balapan motor listrik di tengah salju Natal: turnamen lawan 7 rival AI, 6 rute, turbo slipstream, cuaca, upgrade & kustomisasi, razia polisi. Kategori Motor, Mobil, Sepeda, Kendaraan Santa & Rusa!' },
  { id: 'stumble', ico: '🎅🏃', title: 'Santa Stumble Party', cat: 'online', tag: '🌐 Online · Party Race', href: 'stumble/',
    desc: 'Balapan rintangan pesta Natal ala party game: 16 pembalap, 3 ronde kualifikasi (8 → 4 → 👑), palu hadiah, bar permen, pintu palsu, bola salju. Main lawan bot atau online kode room bareng teman!' },
  { id: 'maze', ico: '🎁', title: 'Santa Maze', cat: 'arcade', tag: '🕹️ Arcade', href: 'minigames/#maze',
    desc: 'Santa kumpulkan hadiah & kue di labirin salju, dikejar 4 penjaga. Ambil Bintang Natal buat memburu mereka balik!' },
  { id: 'flap', ico: '🦌', title: 'Santa Terbang', cat: 'arcade', tag: '🕹️ Arcade', href: 'minigames/#terbang',
    desc: 'Ketuk biar kereta rusa Santa terbang lewat celah pohon Natal & cerobong. Sejauh apa kamu bisa?' },
  { id: 'pinball', ico: '🔮', title: 'Santa Pinball', cat: 'pinball', tag: '🎱 Pinball', href: 'minigames/#pinball',
    desc: 'Pinball ornamen Natal: bumper, target hadiah, multibola, dan pengali skor sampai ×5.' },
  { id: 'word', ico: '📚', title: 'Lawan Kata Natal', cat: 'kata', tag: '🔤 Kata', href: 'minigames/#kata',
    desc: 'Adu cepat 80 pasang lawan kata Bahasa Indonesia. Streak combo, timer, dan 3 nyawa.' },
  { id: 'match', ico: '🧩', title: 'Santa Puzzle Match', cat: 'puzzle', tag: '🧩 Puzzle', href: 'minigames/#match',
    desc: 'Match-3 ornamen Natal: tukar, ledakkan garis 3+, combo berantai, capai target sebelum langkah habis!' },
  { id: 'snake', ico: '🦌', title: 'Rusa Snake', cat: 'arcade', tag: '🕹️ Arcade', href: 'minigames/#snake',
    desc: 'Rusa menarik kereta hadiah yang makin panjang. Makan kue, tangkap bintang emas, jangan menabrak!' },
  { id: 'breaker', ico: '🧱', title: 'Santa Breaker', cat: 'arcade', tag: '🕹️ Arcade', href: 'minigames/#breaker',
    desc: 'Brick breaker bola salju: pecahkan balok hadiah, tangkap power-up papan lebar, multibola & laser bintang.' },
  { id: 'tangkap', ico: '🎯', title: 'Tangkap Hadiah', cat: 'arcade', tag: '🕹️ Arcade', href: 'minigames/#tangkap',
    desc: 'Tangkap hadiah, kue & bintang yang jatuh dengan karung Santa. Hindari batu bara dan bom!' },
  { id: 'memory', ico: '🃏', title: 'Memory Card Natal', cat: 'puzzle', tag: '🧩 Puzzle', href: 'minigames/#memory',
    desc: 'Buka pasangan kartu gambar Natal yang sama. Papannya makin besar tiap level!' },
  { id: 'shooter', ico: '🚀', title: 'Santa Space Shooter', cat: 'aksi', tag: '🚀 Aksi', href: 'minigames/#shooter',
    desc: 'Tembak meteor & awan badai di luar angkasa, kalahkan Boss Awan Badai tiap 5 gelombang!' },
  { id: 'runner', ico: '🏃', title: 'Santa Runner', cat: 'aksi', tag: '🚀 Aksi', href: 'minigames/#runner',
    desc: 'Endless runner di atap bersalju: lompat, lompat ganda, meluncur, kumpulkan koin sejauh mungkin!' },
  { id: 'catur', ico: '♟️', title: 'Catur Santa vs Elf', cat: 'strategi', tag: '♟️ Strategi', href: 'minigames/#catur',
    desc: 'Catur aturan lengkap melawan AI Elf: rokade, en passant, promosi, skakmat. Tiga tingkat kesulitan!' },
  { id: 'spin', ico: '🎡', title: 'ChainlySpin', cat: 'keberuntungan', tag: '🎡 Keberuntungan · Roda & Slots', href: 'spin/',
    desc: 'Roda putar hadiah harian (3 spin gratis, jackpot Rp50.000 demo, streak bonus) + mesin slots Natal 3 gulungan taruhan saldo demo. Bukan uang asli!' },
  { id: 'draw', ico: '🎨', title: 'ChainlyDraw', cat: 'kreatif', tag: '🎨 Kreatif · Menggambar', href: 'draw/',
    desc: 'Game menggambar bebas: kuas warna, penghapus, isi warna, stiker Natal, template latar, undo/redo, simpan PNG + galeri. Tantangan gambar harian!' },
  { id: 'color', ico: '🖍️', title: 'ChainlyColor', cat: 'kreatif', tag: '🎨 Kreatif · Mewarnai', href: 'color/',
    desc: 'Game mewarnai tap-to-fill: Santa, rusa kutub, pohon Natal, motor listrik, rumah Natal. Selesaikan 100% buat reward demo!' },
  { id: 'horror', ico: '👻', title: 'ChainlyHorror', cat: 'horror', tag: '👻 Horror · Rumah Berhantu', href: 'horror/',
    desc: 'Rumah berhantu gelap: cari kunci dengan senter, kumpulkan baterai, kabur lewat pintu sebelum hantu menangkapmu. Jumpscare ringan bisa dimatikan.' },
  { id: 'fps', ico: '🔫', title: 'ChainlyFPS', cat: 'aksi', tag: '🚀 Aksi · FPS 3D', href: 'fps/',
    desc: 'FPS mini 3D: jaga markas Natal dari gelombang robot salju. WASD + aim mouse, joystick + tombol tembak di HP, 2 senjata, boss tiap 3 gelombang!' },
];
const HUB_CATS = [
  { id: 'semua', label: '🎮 Semua' }, { id: 'balap', label: '🏁 Balap' },
  { id: 'arcade', label: '🕹️ Arcade' }, { id: 'puzzle', label: '🧩 Puzzle' },
  { id: 'aksi', label: '🚀 Aksi' }, { id: 'strategi', label: '♟️ Strategi' },
  { id: 'pinball', label: '🎱 Pinball' },
  { id: 'kata', label: '🔤 Kata' }, { id: 'online', label: '🌐 Online' },
  { id: 'keberuntungan', label: '🎡 Keberuntungan' }, { id: 'kreatif', label: '🎨 Kreatif' },
  { id: 'horror', label: '👻 Horror' }, { id: 'favorit', label: '⭐ Favorit' },
];
state.hubCat = 'semua'; state.hubQuery = '';
function hubFavs() { try { return JSON.parse(localStorage.getItem('chainlyGamesFavs') || '[]'); } catch { return []; } }
function hubBest(id) {
  try {
    if (id === 'racing') return Number(localStorage.getItem(HIGH_KEY) || 0);
    const scores = JSON.parse(localStorage.getItem('santaMiniScores') || '{}');
    return Number(scores[id] || 0);
  } catch { return 0; }
}
function markPlayed(id) {
  try { localStorage.setItem('chainlyGamesLast', JSON.stringify({ id, at: Date.now() })); } catch { /* abaikan */ }
  const d = hubDaily(); if (!d.played.includes(id)) { d.played.push(id); hubDailySave(d); }
}
function openHubGame(id) {
  const g = HUB_GAMES.find((x) => x.id === id);
  if (!g) return;
  markPlayed(id);
  audio.ensure();
  if (id === 'racing') { showRacing(true); return; }
  location.href = g.href;
}

// Metadata tampilan super-app: rating/pemain adalah angka demo (dilabeli di UI).
const HUB_META = {
  racing:{rating:4.9,players:'12,4 rb',hue:210,badge:'🔥 #1 Populer'}, stumble:{rating:4.8,players:'9,8 rb',hue:350,badge:'🌐 Online'},
  maze:{rating:4.7,players:'3,1 rb',hue:150}, flap:{rating:4.6,players:'2,8 rb',hue:195}, pinball:{rating:4.7,players:'1,9 rb',hue:275},
  word:{rating:4.8,players:'2,2 rb',hue:35}, match:{rating:4.9,players:'5,6 rb',hue:320,badge:'🧩 Favorit'}, snake:{rating:4.6,players:'3,4 rb',hue:120},
  breaker:{rating:4.5,players:'1,7 rb',hue:15}, tangkap:{rating:4.6,players:'2,5 rb',hue:45}, memory:{rating:4.7,players:'1,8 rb',hue:260},
  shooter:{rating:4.8,players:'4,2 rb',hue:230}, runner:{rating:4.7,players:'4,9 rb',hue:175}, catur:{rating:4.9,players:'1,5 rb',hue:90,badge:'♟️ Strategi'},
  spin:{rating:4.9,players:'8,7 rb',hue:45,badge:'🆕 Baru'}, draw:{rating:4.8,players:'3,9 rb',hue:320,badge:'🎨 Kreatif'},
  color:{rating:4.8,players:'3,3 rb',hue:280}, horror:{rating:4.7,players:'4,6 rb',hue:260,badge:'👻 Seram'},
  fps:{rating:4.9,players:'7,1 rb',hue:0,badge:'🆕 Baru'},
};
const hubMeta=(g)=>HUB_META[g.id]||{rating:4.5,players:'1 rb',hue:210};
const DAILY_KEY='chainlyGamesDailyV6';
function hubDaily(){
  const today=new Date().toISOString().slice(0,10);
  let d=null; try{d=JSON.parse(localStorage.getItem(DAILY_KEY)||'null')}catch{}
  if(!d||d.date!==today){
    const y=new Date(Date.now()-864e5).toISOString().slice(0,10);
    d={date:today,claimed:false,streak:(d&&d.lastClaim===y)?(d.streak||0):0,lastClaim:d?.lastClaim||null,played:[],fav:false,search:false};
    hubDailySave(d);
  }
  return d;
}
function hubDailySave(d){try{localStorage.setItem(DAILY_KEY,JSON.stringify(d))}catch{}}
function hubPoints(){
  try{const p=JSON.parse(localStorage.getItem('chainly_points')||'null');return Number(p?.balance||0)}catch{return 0}
}
function addHubPoints(n){
  try{const p=JSON.parse(localStorage.getItem('chainly_points')||'{"balance":0,"demo":true,"ledger":[]}');
    p.balance=Number(p.balance||0)+n;p.demo=true;p.ledger=[...(p.ledger||[]),{label:'Hadiah harian Chainly Games',amount:n,at:new Date().toISOString()}].slice(-30);
    localStorage.setItem('chainly_points',JSON.stringify(p));}catch{}
}
function hubCardHtml(g,favs,row=false){
  const m=hubMeta(g),best=hubBest(g.id),fav=favs.includes(g.id);
  const cardAttr=row?`data-row-card="${g.id}"`:`data-hub-card="${g.id}"`;
  const playAttr=row?`data-row-play="${g.id}"`:`data-hub-play="${g.id}"`;
  const favAttr=row?`data-row-fav="${g.id}"`:`data-hub-fav="${g.id}"`;
  return `<article class="hub-card${g.featured&&!row?' featured':''}${row?' row-card':''}" ${cardAttr}>
    <div class="game-cover" style="--hue:${m.hue}"><span class="cover-ico" aria-hidden="true">${g.ico}</span>
      ${m.badge?`<span class="cover-badge">${m.badge}</span>`:''}
      <button type="button" class="hub-fav${fav?' on':''}" ${favAttr} aria-label="${fav?'Hapus dari':'Tambah ke'} favorit ${esc(g.title)}" aria-pressed="${fav}">${fav?'⭐':'☆'}</button>
    </div>
    <div class="hub-card-body">
      <span class="hub-tag">${g.tag}</span><h3>${esc(g.title)}</h3>
      ${row?'':`<p>${esc(g.desc)}</p>`}
      <div class="hub-meta"><span>⭐ ${String(m.rating).replace('.',',')}</span><span>👥 ${m.players} demo</span></div>
      <div class="hub-best">🏆 Skor terbaik: ${best.toLocaleString('id-ID')}</div>
      <div class="hub-earn">💰 Play-to-Earn demo: ${esc(window.ChainlyWallet?.REWARDS[g.id]?.range || '')}</div>
      <button type="button" class="hub-play" ${playAttr}>▶ Main</button>
    </div></article>`;
}
function bindHubCards(root){
  if(!root)return;
  root.querySelectorAll('[data-hub-play],[data-row-play]').forEach((b)=>
    b.addEventListener('click',()=>openHubGame(b.dataset.hubPlay||b.dataset.rowPlay)));
  root.querySelectorAll('[data-hub-fav],[data-row-fav]').forEach((b)=>
    b.addEventListener('click',()=>{
      const cur=hubFavs(),id=b.dataset.hubFav||b.dataset.rowFav;
      const next=cur.includes(id)?cur.filter((x)=>x!==id):[...cur,id];
      try{localStorage.setItem('chainlyGamesFavs',JSON.stringify(next))}catch{}
      const d=hubDaily();d.fav=true;hubDailySave(d);
      renderHub();
    }));
}
let carouselIdx=0,carouselTimer=0;
function renderCarousel(){
  const el=$('hubCarousel');if(!el)return;
  const d=hubDaily();
  const slides=[
    {id:'spin',kicker:'🎡 BARU · RODA & SLOTS',title:'ChainlySpin',desc:'3 spin gratis tiap hari, jackpot Rp50.000 demo + mesin slots Natal. Putar sekarang!',cta:'🎡 Putar Roda',hue:45,ico:'🎡🎰'},
    {id:'fps',kicker:'🔫 BARU · FPS 3D',title:'ChainlyFPS',desc:'Jaga markas Natal dari gelombang robot salju. Aim, tembak, bertahan!',cta:'🔫 Main FPS',hue:0,ico:'🔫⛄'},
    {id:'stumble',kicker:'🌐 PARTY ONLINE',title:'Santa Stumble Party',desc:'16 pembalap, 3 ronde eliminasi, rebut mahkota bareng teman pakai kode room!',cta:'▶ Main Sekarang',hue:350,ico:'🎅🏃'},
    {id:'racing',kicker:'🏁 UNGGULAN',title:'ChainlyRacing',desc:'Turnamen 8 pembalap, 6 rute Natal, turbo slipstream & razia polisi.',cta:'▶ Gas Balapan',hue:210,ico:'🏁🎄'},
    {id:'daily',kicker:'🎁 EVENT NATAL',title:d.claimed?'Hadiah hari ini terklaim ✓':'Hadiah login harian',desc:d.claimed?`Streak ${d.streak} hari. Selesaikan misi harian buat poin tambahan!`:'Klaim Rp25.000 + 50 poin demo hari ini, jaga streak-mu!',cta:d.claimed?'Lihat Misi':'🎁 Klaim Hadiah',hue:140,ico:'🎁🎄'},
  ];
  el.innerHTML=slides.map((x,i)=>`<article class="carousel-slide${i===carouselIdx?' active':''}" style="--hue:${x.hue}" data-slide="${i}">
    <div class="slide-txt"><span class="slide-kicker">${x.kicker}</span><h2>${x.title}</h2><p>${x.desc}</p>
    <button type="button" class="slide-cta" data-slide-cta="${x.id}">${x.cta}</button></div>
    <div class="slide-ico" aria-hidden="true">${x.ico}</div></article>`).join('');
  $('hubDots').innerHTML=slides.map((_,i)=>`<button type="button" class="dot${i===carouselIdx?' active':''}" data-dot="${i}" aria-label="Banner ${i+1}"></button>`).join('');
  el.querySelectorAll('[data-slide-cta]').forEach((b)=>b.addEventListener('click',()=>{
    if(b.dataset.slideCta==='daily'){$('hubDaily').scrollIntoView({behavior:state.reducedMotion?'auto':'smooth',block:'center'});}
    else openHubGame(b.dataset.slideCta);
  }));
  $('hubDots').querySelectorAll('[data-dot]').forEach((b)=>b.addEventListener('click',()=>{carouselIdx=Number(b.dataset.dot);renderCarousel();restartCarousel();}));
  // swipe
  let sx=null;
  el.onpointerdown=(e)=>{sx=e.clientX};
  el.onpointerup=(e)=>{if(sx===null)return;const dx=e.clientX-sx;sx=null;
    if(Math.abs(dx)>42){carouselIdx=(carouselIdx+(dx<0?1:slides.length-1))%slides.length;renderCarousel();restartCarousel();}};
  restartCarousel(slides.length);
}
function restartCarousel(n=5){
  clearInterval(carouselTimer);
  if(state.reducedMotion||state.screen!=='hub')return;
  carouselTimer=setInterval(()=>{
    if(document.hidden||state.screen!=='hub')return;
    carouselIdx=(carouselIdx+1)%n;renderCarousel();
  },4500);
}
function renderDaily(){
  const el=$('hubDaily');if(!el)return;
  const d=hubDaily(),favs=hubFavs();
  const missions=[
    {done:d.claimed,label:'Klaim hadiah login harian',reward:'Rp25rb + 50 poin'},
    {done:d.played.length>=1,label:'Main 1 game apa saja',reward:'+20 poin misi'},
    {done:d.fav||favs.length>0,label:'Favoritkan 1 game ⭐',reward:'+10 poin misi'},
    {done:d.search,label:'Cari game lewat pencarian',reward:'+10 poin misi'},
  ];
  const doneCount=missions.filter((m)=>m.done).length;
  el.innerHTML=`<div class="daily-head"><div><h2>🎁 Hadiah &amp; Misi Harian</h2>
    <p>Streak login <b>${d.streak} hari</b> · misi selesai <b>${doneCount}/${missions.length}</b> · saldo demo perangkat ini</p></div>
    <button type="button" id="dailyClaimBtn" class="daily-claim" ${d.claimed?'disabled':''}>${d.claimed?'✓ Terklaim':'🎁 Klaim Rp25.000'}</button></div>
    <div class="daily-progress"><div style="width:${doneCount/missions.length*100}%"></div></div>
    <ul class="mission-list">${missions.map((m)=>`<li class="${m.done?'done':''}"><span>${m.done?'✅':'⬜'}</span>${m.label}<small>${m.reward}</small></li>`).join('')}</ul>`;
  const btn=$('dailyClaimBtn');
  if(btn&&!d.claimed)btn.addEventListener('click',()=>{
    const dd=hubDaily();if(dd.claimed)return;
    dd.claimed=true;dd.lastClaim=dd.date;dd.streak=(dd.streak||0)+1;hubDailySave(dd);
    state.wallet+=25000;saveWallet();addHubPoints(50);
    window.ChainlyWallet?.record({id:window.ChainlyWallet.genRef('CG'),at:new Date().toISOString(),kind:'daily',label:'🎁 Hadiah login harian',amount:25000,points:50,balanceAfter:state.wallet});
    toast('🎁 Hadiah harian terklaim: Rp25.000 + 50 poin demo. Streak '+dd.streak+' hari!');
    renderHub();
  });
  const badge=$('hubNotifBadge');if(badge)badge.hidden=d.claimed;
}
function renderHub() {
  const catsEl = $('hubCats');
  if (!catsEl) return;
  // Sapaan + dompet super-app
  const sess=getSession();
  const firstName=sess?String(sess.name||sess.email).split(/[\s@]/)[0]:'Pemain';
  const greet=$('hubGreet');if(greet)greet.textContent=`Halo, ${firstName}! 👋`;
  const av=$('hubAvatar');
  if(av){const photo=getProfilePhoto();
    av.innerHTML=`${photo?`<img src="${esc(photo)}" alt="">`:(sess?esc(firstName.charAt(0).toUpperCase()):'🎅')}<span class="sync-dot" data-sync-dot></span>`;}
  if(window.ChainlyWallet)state.wallet=window.ChainlyWallet.balance();
  const wv=$('hubWalletVal');if(wv)wv.textContent=rp(state.wallet);
  renderP2E();applyCatsHidden();
  const pv=$('hubPointsVal');if(pv)pv.textContent=`⭐ ${hubPoints().toLocaleString('id-ID')} poin`;
  // Quick menu
  const quick=$('hubQuick');
  if(quick){
    const items=[['balap','🏁','Balap'],['online','🌐','Party Online'],['keberuntungan','🎡','Spin'],['kreatif','🎨','Kreatif'],['puzzle','🧩','Puzzle'],['arcade','🕹️','Arcade'],
      ['aksi','🔫','Aksi/FPS'],['horror','👻','Horror'],['strategi','♟️','Strategi'],['favorit','⭐','Favorit'],['leaderboard','🏆','Peringkat'],['semua','🎮','Semua']];
    quick.innerHTML=items.map(([id,ico,label])=>`<button type="button" class="quick-item${state.hubCat===id?' active':''}" data-quick="${id}">
      <span class="quick-ico">${ico}</span><span>${label}</span></button>`).join('');
    quick.querySelectorAll('[data-quick]').forEach((b)=>b.addEventListener('click',()=>{
      if(b.dataset.quick==='leaderboard'){openLeaderboard();return;}
      state.hubCat=b.dataset.quick;renderHub();
      $('hubAllTitle')?.scrollIntoView({behavior:state.reducedMotion?'auto':'smooth'});
    }));
  }
  renderCarousel();renderDaily();
  catsEl.innerHTML = HUB_CATS.map((c) =>
    `<button type="button" class="pick-chip${state.hubCat === c.id ? ' selected' : ''}" data-hub-cat="${c.id}" role="option" aria-selected="${state.hubCat === c.id}">${c.label}</button>`).join('');
  catsEl.querySelectorAll('[data-hub-cat]').forEach((b) => b.addEventListener('click', () => {
    state.hubCat = b.dataset.hubCat; renderHub();
  }));
  const favs = hubFavs();
  const q = state.hubQuery.trim().toLowerCase();
  const searching=Boolean(q)||state.hubCat!=='semua';
  document.querySelector('.app-home')?.classList.toggle('searching',searching);
  // Baris horizontal ala super-app
  const byId=(id)=>HUB_GAMES.find((g)=>g.id===id);
  let last=null;try{last=JSON.parse(localStorage.getItem('chainlyGamesLast')||'null')}catch{}
  const lastGame=last&&byId(last.id);
  const rows=[
    {title:'🔥 Sedang Populer',games:[...HUB_GAMES].sort((a,b)=>hubMeta(b).rating-hubMeta(a).rating).slice(0,8)},
    ...(lastGame?[{title:'▶️ Lanjut Main',games:[lastGame,...HUB_GAMES.filter((g)=>g.id!==lastGame.id).slice(0,5)]}]:[]),
    ...(favs.length?[{title:'⭐ Favorit Saya',games:favs.map(byId).filter(Boolean)}]:[]),
    {title:'🎄 Edisi Natal',games:HUB_GAMES.slice(0,10)},
    {title:'🆕 Terbaru',games:[byId('spin'),byId('fps'),byId('horror'),byId('draw'),byId('color'),byId('stumble'),byId('runner')].filter(Boolean)},
    {title:'🏆 Turnamen & Online',games:[byId('stumble'),byId('racing'),byId('catur'),byId('word')].filter(Boolean)},
  ];
  const sec=$('hubSections');
  if(sec){
    sec.innerHTML=rows.map((r)=>`<section class="app-row"><div class="row-head"><h2>${r.title}</h2></div>
      <div class="row-scroll">${r.games.map((g)=>hubCardHtml(g,favs,true)).join('')}</div></section>`).join('');
    bindHubCards(sec);
  }
  let list = HUB_GAMES.filter((g) =>
    (state.hubCat === 'semua' || (state.hubCat === 'favorit' ? favs.includes(g.id) : g.cat === state.hubCat)) &&
    (!q || (g.title + ' ' + g.desc + ' ' + g.tag).toLowerCase().includes(q)));
  const sort=$('hubSort')?.value||'populer';
  list=[...list].sort((a,b)=>sort==='nama'?a.title.localeCompare(b.title)
    :sort==='rating'?hubMeta(b).rating-hubMeta(a).rating
    :sort==='skor'?hubBest(b.id)-hubBest(a.id)
    :(b.featured?1:0)-(a.featured?1:0)||hubMeta(b).rating-hubMeta(a).rating);
  const count=$('hubCount');if(count)count.textContent=`(${list.length})`;
  $('hubGames').innerHTML = list.map((g) => hubCardHtml(g,favs)).join('');
  $('hubEmpty').hidden = list.length > 0;
  bindHubCards($('hubGames'));
  const lastEl = $('hubLastPlayed');
  if (lastGame) {
    lastEl.hidden = false;
    lastEl.innerHTML = `<button type="button" id="hubLastBtn">▶️ Lanjut main terakhir: ${lastGame.ico} ${esc(lastGame.title)}</button>`;
    $('hubLastBtn').addEventListener('click', () => openHubGame(lastGame.id));
  } else lastEl.hidden = true;
}
function updateTabbar() {
  const bar = $('tabbar');
  if (!bar) return;
  bar.hidden = state.screen !== 'hub' || state.mode === 'playing';
}
function setActiveTab(tab) {
  document.querySelectorAll('#tabbar .tab-btn').forEach((b) =>
    b.classList.toggle('active', b.dataset.tab === tab));
}
function showHub(scrollTop = true) {
  state.screen = 'hub'; state.mode = 'menu'; state.speed = 0; music.setDuck(1);
  $('hub').hidden = false; $('menu').hidden = true;
  $('overOverlay').hidden = true; $('pauseOverlay').hidden = true;
  $('hud').hidden = true; $('pauseBtn').hidden = true; clearPad(); updateController();
  audio.setSpeed(0, false);
  renderAccount(); renderHub(); updateTabbar(); setActiveTab('home');
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  if (scrollTop) $('hub').scrollTop = 0;
}
function showRacing(pushHash = true) {
  state.screen = 'racing'; state.mode = 'menu';
  $('hub').hidden = true; $('menu').hidden = false;
  $('overOverlay').hidden = true; $('pauseOverlay').hidden = true;
  $('hud').hidden = true; $('pauseBtn').hidden = true; updateController(); updateTabbar();
  buildMenu(); buildRaceSetup(); renderAccount();
  if (pushHash && location.hash !== '#racing') history.replaceState(null, '', location.pathname + location.search + '#racing');
  $('menu').scrollTop = 0;
}
window.__chainlyGames = { showHub, showRacing, openHubGame, renderHub, games: HUB_GAMES };
$('hubSearch').addEventListener('input', (e) => { state.hubQuery = e.target.value;
  if(e.target.value.trim()){const d=hubDaily();if(!d.search){d.search=true;hubDailySave(d);}}
  renderHub(); });
$('hubSort')?.addEventListener('change', renderHub);
$('hubAvatar')?.addEventListener('click', () => window.__chainlyProfile?.open());
$('hubWalletChip')?.addEventListener('click', () => openWallet());
$('hubNotifBtn')?.addEventListener('click', () => {
  const d=hubDaily();
  toast(d.claimed?'🔔 Hadiah harian sudah terklaim. Selesaikan misi buat poin tambahan!':'🎁 Hadiah harian Rp25.000 + 50 poin belum diklaim!');
  $('hubDaily')?.scrollIntoView({behavior:state.reducedMotion?'auto':'smooth',block:'center'});
});
$('backHubBtn').addEventListener('click', () => showHub());
$('pauseHubBtn').addEventListener('click', () => showHub());
$('overHubBtn').addEventListener('click', () => showHub());
$('brandBtn').addEventListener('click', () => { if (state.mode !== 'playing') showHub(); });
$('hubLeaderboardBtn').addEventListener('click', openLeaderboard);
$('hubFsBtn').addEventListener('click', toggleFullscreen);
document.querySelectorAll('#tabbar .tab-btn').forEach((b) => b.addEventListener('click', () => {
  const tab = b.dataset.tab;
  setActiveTab(tab);
  if (tab === 'home') { showHub(); }
  else if (tab === 'games') {
    if (state.screen !== 'hub') showHub(false);
    document.getElementById('hubAllTitle')?.scrollIntoView({ behavior: state.reducedMotion ? 'auto' : 'smooth' });
  } else if (tab === 'leaderboard') { openLeaderboard(); }
  else if (tab === 'profile') {
    window.__chainlyProfile?.open();
  }
}));
window.addEventListener('hashchange', () => {
  if (location.hash === '#racing' && state.screen !== 'racing' && state.mode === 'menu') showRacing(false);
  else if (!location.hash && state.screen === 'racing' && state.mode === 'menu') showHub(false);
});

// ---------- Controller layar 🎮 ----------
function buzz(pattern) {
  if (!audio.enabled || !state.buzzOn) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch { /* abaikan */ }
}
const padPointers = { left: new Set(), right: new Set(), gas: new Set(), brake: new Set(), turbo: new Set() };
const padOwner = new Map();
function clearPad() {
  padOwner.clear(); state.steerVal = 0;
  for (const k of Object.keys(padPointers)) { padPointers[k].clear(); state.touch[k] = false; }
  document.querySelectorAll('#controller .pad-btn.on').forEach((el) => el.classList.remove('on'));
}
function updateController() {
  $('controller').hidden = !(state.mode === 'playing' && state.controllerOn);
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
  state.daily = dailyChallenge();
  if (state.raceMode === 'harian') state.route = ROUTES.find((r) => r.id === state.daily.routeId) || state.route;
  state.weather = state.weatherPick === 'acak'
    ? ['cerah', 'natal', 'hujan', 'malam', 'kabut'][Math.floor(Math.random() * 5)]
    : state.weatherPick;
  Object.assign(state, {
    distance: 0, speed: 0, playerX: 0.375, lean: 0, battery: 100,
    health: state.vehicle.stats.tough >= 8 ? 4 : 3,
    score: 0, combo: 0, bestCombo: 0, nearMisses: 0,
    traffic: [], pickups: [], spawnIn: 55, pickupIn: 650,
    invuln: 0, shake: 0, checkpointIdx: 0, elapsed: 0, startedAt: performance.now(),
    runId: `run-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, submitted: false,
    turbo: 25, boosting: false, drafting: false, steerVal: 0, hudTimer: 0, wanted: 0, heat: 0, lastCrimeAt: -99,
    police: null, bustedMeter: 0, raziaIdx: 0, crashes: 0, rewardPaid: false,
    ghostRec: [], ghostTimer: 0, ghostDelta: null,
    ghost: state.raceMode === 'timetrial' ? (state.ghostStore[state.route.id] || null) : null,
    rivals: state.raceMode === 'turnamen'
      ? RIVALS.map((r, i) => ({ ...r, x: LANES[i % LANES.length], dist: -18 - i * 9, speed: 0,
          cat: ['motor', 'motor', 'mobil', 'sepeda', 'santa', 'rusa', 'motor'][i % 7],
          lanePhase: Math.random() * 9, finished: false, finishTime: null }))
      : [],
    racePos: state.raceMode === 'turnamen' ? 8 : 1,
  });
  // Macet pembuka: sudah ada kendaraan di depan biar langsung seru
  for (let i = 0; i < 7; i++) spawnTraffic(60 + i * 34);
}
function start() {
  audio.ensure();
  reset();
  state.mode = 'playing'; music.setDuck(0.55);
  $('menu').hidden = true; $('hub').hidden = true; $('overOverlay').hidden = true; $('pauseOverlay').hidden = true;
  $('hud').hidden = false; updateTabbar(); $('pauseBtn').hidden = false; updateController();
  const wInfo = WEATHERS.find((w) => w.id === state.weather);
  const mInfo = RACE_MODES.find((m) => m.id === state.raceMode);
  showBanner(`${mInfo.emoji} ${mInfo.name} · ${state.route.emoji} ${state.route.name} · ${wInfo.emoji} ${wInfo.name} — gas! ⚡`);
  audio.bells();
  updateHud();
}
function toMenu() {
  state.mode = 'menu'; state.speed = 0; music.setDuck(1);
  state.screen = 'racing';
  $('hub').hidden = true;
  $('menu').hidden = false; updateTabbar(); $('overOverlay').hidden = true; $('pauseOverlay').hidden = true;
  $('hud').hidden = true; $('pauseBtn').hidden = true; clearPad(); updateController();
  $('restartBtn').textContent = 'Coba lagi 🎄⚡';
  $('changeBtn').textContent = 'Ganti motor / rute';
  audio.setSpeed(0, false); buildMenu(); buildRaceSetup(); renderAccount();
}
function pause(on) {
  if (on && state.mode === 'playing') {
    state.mode = 'paused'; music.setDuck(0.8);
    $('pauseInfo').textContent = `${state.vehicle.name} · ${state.route.name} · skor ${Math.floor(state.score).toLocaleString('id-ID')} · baterai ${Math.round(state.battery)}% · ${checkpointName()}${state.raceMode === 'turnamen' ? ` · posisi ${state.racePos}/8` : ''} · 💰 ${rp(state.wallet)}`;
    $('pauseOverlay').hidden = false; audio.setSpeed(0, false); clearPad(); updateController();
  } else if (!on && state.mode === 'paused') {
    state.mode = 'playing'; music.setDuck(0.55); $('pauseOverlay').hidden = true; updateController();
  }
}
function settleRaceRewards(finished) {
  if (state.rewardPaid) return '';
  state.rewardPaid = true;
  const notes = [];
  let reward = Math.round(state.distance / 1000) * 8000 + state.nearMisses * 2500;
  if (finished) reward += 60000;
  if (state.raceMode === 'turnamen' && finished) {
    const pos = state.racePos;
    const prize = [300000, 200000, 140000, 90000, 60000, 40000, 25000, 15000][pos - 1] || 15000;
    const pts = [10, 8, 6, 5, 4, 3, 2, 1][pos - 1] || 1;
    reward += prize; state.championship += pts;
    notes.push(`🏁 Finis posisi ${pos}/8 · hadiah podium ${rp(prize)} · +${pts} poin kejuaraan (total ${state.championship})`);
  }
  if (finished) {
    const prevBest = state.bestTimes[state.route.id];
    if (!prevBest || state.elapsed < prevBest) {
      state.bestTimes[state.route.id] = Math.round(state.elapsed * 10) / 10;
      state.ghostStore[state.route.id] = state.ghostRec;
      notes.push(`⏱️ Rekor rute baru ${fmtTime(state.elapsed)}! Ghost-mu tersimpan buat Time Trial.`);
    } else {
      notes.push(`⏱️ Waktu ${fmtTime(state.elapsed)} · rekor rute ${fmtTime(prevBest)}`);
    }
  }
  // Tantangan harian dinilai di mode apa pun, rute harus sesuai
  const d = state.daily;
  if (d && state.dailyDone !== d.date && state.route.id === d.routeId) {
    const ok = (d.kind === 'time' && finished && state.elapsed <= d.target) ||
      (d.kind === 'combo' && state.bestCombo >= d.target) ||
      (d.kind === 'clean' && finished && state.crashes === 0) ||
      (d.kind === 'nearmiss' && state.nearMisses >= d.target);
    if (ok) {
      state.dailyDone = d.date; reward += d.reward;
      notes.push(`🎯 Tantangan harian SELESAI! Bonus ${rp(d.reward)}`);
    }
  }
  const earnRes=window.ChainlyWallet
    ? window.ChainlyWallet.earn('racing', Math.floor(state.score), { amountOverride: reward, durationSec: state.elapsed, toast:false })
    : null;
  if(earnRes&&earnRes.ok){state.wallet=earnRes.balance;notes.push(`💰 Play-to-Earn demo: +${rp(earnRes.amount)} +${earnRes.points} poin · dompet sekarang ${rp(state.wallet)} (bisa upgrade di Garasi / tarik ke ChainlyBank)`);}
  else if(earnRes&&earnRes.reason==='cooldown'){state.wallet=earnRes.balance;notes.push(`⭐ Reward Rp balap lagi cooldown (maks 6x/jam), +${earnRes.points} poin masuk dompet.`);}
  else{state.wallet+=reward;saveWallet();notes.push(`💰 Dapat ${rp(reward)} · dompet sekarang ${rp(state.wallet)} (bisa buat upgrade di Garasi)`);}
  saveRaceProfile();
  return notes.join('\n');
}
function gameOver(title, text, finished = false) {
  state.mode = 'over'; music.setDuck(1);
  const final = Math.floor(state.score);
  const isHigh = final > state.high;
  if (isHigh) { state.high = final; localStorage.setItem(HIGH_KEY, String(final)); }
  $('highScore').textContent = `🏆 ${state.high.toLocaleString('id-ID')}`;
  $('overTitle').textContent = title;
  const rewardNotes = settleRaceRewards(finished);
  let podium = '';
  if (state.raceMode === 'turnamen') {
    const rows = [
      ...state.rivals.map((r) => ({ name: r.name, dist: r.dist, time: r.finishTime, me: false })),
      { name: `${getSession()?.name || 'Kamu'} (kamu)`, dist: state.distance, time: finished ? state.elapsed : null, me: true },
    ].sort((a, b) => (b.dist - a.dist));
    podium = '\n🏁 Hasil turnamen:\n' + rows.map((r, i) =>
      `${['🥇', '🥈', '🥉'][i] || `${i + 1}.`} ${r.name}${r.time ? ` · ${fmtTime(r.time)}` : ` · ${(r.dist / 1000).toFixed(1).replace('.', ',')} km`}`).join('\n');
  }
  $('overText').style.whiteSpace = 'pre-line';
  $('overText').textContent = text + (isHigh ? ' Skor tertinggi baru! 🎉' : '') + podium + (rewardNotes ? `\n${rewardNotes}` : '');
  const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
  $('overStats').innerHTML = [
    [final.toLocaleString('id-ID'), 'SKOR'],
    [`${(state.distance / 1000).toFixed(2).replace('.', ',')} km`, 'JARAK'],
    [state.nearMisses, 'NYELIP TIPIS'],
    [`x${state.bestCombo}`, 'COMBO TERBAIK'],
    [`${mins}:${String(secs).padStart(2, '0')}`, 'WAKTU'],
    [`${Math.round(state.battery)}%`, 'SISA BATERAI'],
    ...(state.raceMode === 'turnamen' ? [[`${state.racePos}/8`, 'POSISI FINIS']] : []),
    [`${state.route.emoji} ${state.route.name}`, 'RUTE'],
  ].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
  $('overOverlay').hidden = false; $('pauseBtn').hidden = true; clearPad(); updateController();
  audio.setSpeed(0, false);
  handleRunScore(final);
  renderAccount();
}
function checkpointName() {
  const cps = state.route?.checkpoints || CHECKPOINTS;
  let name = cps[0].name;
  for (const c of cps) if (state.distance >= c.at) name = c.name;
  return name;
}
function routeMeters() { return state.route?.meters || ROUTE_METERS; }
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
  const mix = state.route?.mix || {};
  const pool = [];
  for (const tt of TRAFFIC_TYPES) for (let i = 0; i < (mix[tt.kind] ?? 1); i++) pool.push(tt);
  const t = pool[Math.floor(Math.random() * pool.length)] || TRAFFIC_TYPES[0];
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
function addWanted(n, why) {
  const before = state.wanted;
  state.wanted = Math.min(5, state.wanted + n);
  state.heat = Math.min(5.9, state.heat + n);
  state.lastCrimeAt = state.elapsed;
  if (state.wanted > before) {
    showPopup(`⭐ WANTED ${'★'.repeat(state.wanted)} — ${why}!`);
    audio.siren();
    if (!state.police) state.police = { x: state.playerX, z: -55, speed: 0, sirenTimer: 0 };
  }
}
function update(dt) {
  const v = effStats();
  const turboKey = state.keys.ShiftLeft || state.keys.ShiftRight || state.touch.turbo;
  state.boosting = !!(turboKey && state.turbo > 0 && state.speed > 18 && state.battery > 0);
  if (state.boosting && !state.wasBoosting) audio.turbo();
  state.wasBoosting = state.boosting;
  const topSpeed = 62 + v.top * 7.5 + (state.boosting ? 30 : 0);
  const accel = (13 + v.torque * 2.6) * (state.boosting ? 1.9 : 1);
  const gas = state.keys.ArrowUp || state.keys.KeyW || state.touch.gas || state.boosting;
  const brake = state.keys.ArrowDown || state.keys.KeyS || state.touch.brake;
  const left = state.keys.ArrowLeft || state.keys.KeyA || state.touch.left;
  const right = state.keys.ArrowRight || state.keys.KeyD || state.touch.right;

  if (gas && state.battery > 0) state.speed += accel * dt * (1 - state.speed / (topSpeed * 1.15));
  else state.speed -= (brake ? 62 * v.brake * v.grip : 7) * dt;
  if (brake) state.speed -= 30 * v.brake * v.grip * dt;
  state.speed = Math.max(0, Math.min(topSpeed, state.speed));
  if (state.boosting) state.turbo = Math.max(0, state.turbo - 30 * dt);

  const steerTarget = (right ? 1 : 0) - (left ? 1 : 0);
  // Belok progresif ala analog: tap singkat = halus, tahan = makin tajam.
  const ramp = steerTarget === 0 ? 9 : 3.4;
  state.steerVal += Math.max(-ramp * dt, Math.min(ramp * dt, steerTarget - state.steerVal));
  if (steerTarget === 0 && Math.abs(state.steerVal) < 0.02) state.steerVal = 0;
  const steer = state.steerVal;
  const agility = (0.85 + v.agility * 0.24) * v.grip;
  state.playerX += steer * agility * dt * (0.35 + state.speed / topSpeed);
  state.playerX = Math.max(-1.42, Math.min(1.42, state.playerX));
  state.lean += ((steer || 0) - state.lean) * Math.min(1, dt * 10);

  const meters = (state.speed / 3.6) * dt * 2.1;   // skala arcade biar rute ~3 menit
  state.distance += meters;
  state.elapsed += dt;
  state.score += meters * (1 + state.combo * 0.08);

  // Baterai: boros saat ngebut, regen dari nyelip & SPKLU
  const drain = (0.16 + Math.pow(state.speed / topSpeed, 2) * 0.85) * (11 - v.battery) / 6 * (state.boosting ? 1.8 : 1);
  state.battery = Math.max(0, state.battery - drain * dt);
  if (state.battery <= 0 && state.speed < 4) {
    return gameOver(`🪫 ${ENERGY_LABEL[state.vehicle.cat] || 'Baterai'} habis di malam Natal!`, `${state.vehicle.name} berhenti di ${checkpointName()}, di bawah lampu Natal. Lain kali rajin nyelip tipis buat regen, atau sambar kado SPKLU 🎁⚡.`);
  }

  // Checkpoint rute aktif
  const cps = state.route.checkpoints;
  const idx = cps.filter((c) => state.distance >= c.at).length - 1;
  if (idx > state.checkpointIdx) {
    state.checkpointIdx = idx;
    showBanner(`${state.route.emoji} 📍 ${cps[idx].name}`);
    audio.bells([1568, 2093, 2637]);
  }
  // Razia polisi di 30% / 60% / 85% rute
  const raziaPoints = [0.3, 0.6, 0.85];
  if (state.raziaIdx < raziaPoints.length && state.distance >= routeMeters() * raziaPoints[state.raziaIdx]) {
    state.raziaIdx += 1;
    if (state.speed > 95) addWanted(1, 'ngebut lewat razia');
    else showBanner('🚔 Lewat razia aman — kecepatan terkendali 👍');
  }
  if (state.distance >= routeMeters()) {
    state.score += state.battery * 20 + state.health * 300;
    audio.bells([1568, 2093, 2637, 3136, 2637, 2093]);
    const dest = cps[cps.length - 1].name;
    return gameOver(`🏁 SAMPAI ${dest.toUpperCase()}!`,
      `Rute ${state.route.name} (${cps[0].name} → ${dest}) tembus pakai ${state.vehicle.name} dalam ${fmtTime(state.elapsed)}. Senyap, bersih, tetap nyelip. ⚡`, true);
  }

  // Spawn makin rapat seiring jarak
  state.spawnIn -= meters;
  if (state.spawnIn <= 0) {
    spawnTraffic();
    if (Math.random() < 0.45) spawnTraffic(268);
    state.spawnIn = Math.max(15, 40 - state.distance / 260) * (0.7 + Math.random() * 0.7) / ((state.route.density || 1) * (state.raceMode === 'timetrial' ? 0.55 : 1));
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
    const airborne = state.boosting && (state.vehicle.cat === 'santa' || state.vehicle.cat === 'rusa');
    const overlap = !airborne && gap < (t.w / 2 + 0.21 * (state.vehicle.width || 1));
    if (!t.counted && prevZ > 0 && t.z <= 0) {
      t.counted = true;
      if (!overlap && gap < t.w / 2 + 0.52 && state.speed > 38) {
        state.combo += 1; state.bestCombo = Math.max(state.bestCombo, state.combo);
        state.nearMisses += 1;
        const pts = 100 + state.combo * 50;
        state.score += pts;
        state.battery = Math.min(100, state.battery + 2);
        state.turbo = Math.min(100, state.turbo + 12);
        if (state.speed > 108) addWanted(1, 'nyelip super bahaya');
        showPopup(`${NEAR_MISS_TEXT[Math.floor(Math.random() * NEAR_MISS_TEXT.length)]} +${pts} ⚡turbo+12`);
        audio.nearMiss(state.combo);
      } else if (gap >= t.w / 2 + 0.52) {
        state.combo = 0;
      }
    }
    if (overlap && t.z > -4.5 && t.z < 4.5 && state.invuln <= 0 && state.speed > 12) {
      state.health -= 1; state.combo = 0; state.invuln = 1.6; state.shake = 1; state.crashes += 1;
      state.turbo = Math.max(0, state.turbo - 25);
      addWanted(1, 'nabrak kendaraan');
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

  // --- Slipstream: nempel di belakang kendaraan = charge turbo ---
  state.drafting = state.speed > 42 && state.traffic.some((t) =>
    t.z > 7 && t.z < 24 && Math.abs(t.x - state.playerX) < 0.45);
  if (state.drafting) {
    state.turbo = Math.min(100, state.turbo + 16 * dt);
    state.score += 14 * dt;
  }

  // --- Rival AI turnamen ---
  if (state.rivals.length) {
    for (const r of state.rivals) {
      if (r.finished) continue;
      const gap = r.dist - state.distance;
      const rubber = gap < -280 ? 1.09 : gap > 280 ? 0.93 : 1;
      const target = (86 + r.skill * 42) * rubber * (0.97 + Math.sin(state.elapsed * 0.35 + r.lanePhase) * 0.035);
      r.speed += Math.max(-26 * dt, Math.min(20 * dt, (target - r.speed) * dt * 0.7));
      r.dist += (r.speed / 3.6) * dt * 2.1;
      r.x = Math.max(-1.3, Math.min(1.3, Math.sin(state.elapsed * 0.32 + r.lanePhase) * 1.05));
      if (r.dist >= routeMeters()) { r.finished = true; r.finishTime = state.elapsed; }
    }
    const newPos = 1 + state.rivals.filter((r) => r.dist > state.distance).length;
    if (newPos !== state.racePos && state.elapsed > 3) {
      showPopup(newPos < state.racePos ? `🏁 Naik ke posisi ${newPos}/8!` : `🏁 Turun ke posisi ${newPos}/8`);
    }
    state.racePos = newPos;
  }

  // --- Polisi balap: kejar, kabur, tertangkap ---
  if (state.wanted > 0) {
    if (!state.police) state.police = { x: state.playerX, z: -55, speed: 0, sirenTimer: 0 };
    const pol = state.police;
    const polTarget = Math.min(148, 92 + state.wanted * 11);
    pol.speed += Math.max(-30 * dt, Math.min(24 * dt, (polTarget - pol.speed) * dt * 0.8));
    pol.z += ((pol.speed - state.speed) / 3.6) * dt * 2.1;
    pol.z = Math.max(-95, Math.min(14, pol.z));
    pol.x += Math.max(-1.6 * dt, Math.min(1.6 * dt, (state.playerX - pol.x) * dt * 1.4));
    pol.sirenTimer -= dt;
    if (pol.sirenTimer <= 0 && pol.z > -70) { audio.siren(); pol.sirenTimer = 1.5; }
    if (pol.z > -9 && state.speed < 46) {
      state.bustedMeter = Math.min(100, state.bustedMeter + 26 * dt);
      if (state.bustedMeter >= 100) {
        const fine = Math.min(state.wallet, 40000 + state.wanted * 30000);
        state.wallet -= fine; saveWallet();
        state.elapsed += 10; state.speed = 0; state.wanted = 0; state.heat = 0;
        state.police = null; state.bustedMeter = 0; state.invuln = 2.5;
        showBanner(`🚔 TERTANGKAP! Denda ${rp(fine)} + penalti waktu 10 detik. Lanjut, jangan ngebut!`);
        audio.crash(); buzz([90, 50, 90]);
      }
    } else {
      state.bustedMeter = Math.max(0, state.bustedMeter - 18 * dt);
    }
    // Kabur bersih: jauh dari polisi + tidak bikin ulah = bintang turun
    if (state.police && pol.z < -72 && state.elapsed - state.lastCrimeAt > 9) {
      state.wanted -= 1; state.lastCrimeAt = state.elapsed;
      showPopup(state.wanted > 0 ? `⭐ Bintang turun jadi ${state.wanted}` : '⭐ Lolos dari polisi!');
      if (state.wanted <= 0) { state.police = null; state.heat = 0; }
    }
  } else if (state.police) {
    state.police.z -= 30 * dt;
    if (state.police.z < -110) state.police = null;
  }

  // --- Ghost: rekam run ini, bandingkan dengan ghost tersimpan ---
  state.ghostTimer -= dt;
  if (state.ghostTimer <= 0) {
    state.ghostTimer = 0.25;
    state.ghostRec.push([Math.round(state.elapsed * 100) / 100, Math.round(state.distance), Math.round(state.playerX * 100) / 100]);
  }
  if (state.ghost?.length) {
    let lo = 0, hi = state.ghost.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (state.ghost[mid][0] < state.elapsed) lo = mid + 1; else hi = mid; }
    const g = state.ghost[Math.min(lo, state.ghost.length - 1)];
    state.ghostDelta = (state.distance - g[1]) / Math.max(1, state.speed / 3.6 * 2.1); // detik di depan/belakang
    state.ghostNow = { dist: g[1], x: g[2] };
  } else { state.ghostDelta = null; state.ghostNow = null; }

  audio.setSpeed(state.speed, true);
  state.hudTimer -= dt;
  if (state.hudTimer <= 0) { state.hudTimer = 0.1; updateHud(); }
}

function updateHud() {
  $('score').textContent = Math.floor(state.score).toLocaleString('id-ID');
  $('combo').textContent = state.combo > 1 ? `COMBO x${state.combo} 🔥` : '';
  $('speed').textContent = Math.round(state.speed);
  $('battFill').style.width = `${state.battery}%`;
  $('battFill').classList.toggle('low', state.battery < 25);
  $('battText').textContent = `${Math.round(state.battery)}%`;
  $('health').textContent = '♥'.repeat(Math.max(0, state.health)) + '♡'.repeat(Math.max(0, 4 - state.health));
  $('checkpoint').textContent = `${state.route.emoji} ${checkpointName()}`;
  $('routeFill').style.width = `${Math.min(100, state.distance / routeMeters() * 100)}%`;
  $('routeText').textContent = `${(state.distance / 1000).toFixed(1).replace('.', ',')} / ${(routeMeters() / 1000).toFixed(1).replace('.', ',')} km · ${fmtTime(state.elapsed)}`;
  $('energyLabel').textContent = ENERGY_LABEL[state.vehicle.cat] || 'BATERAI';
  $('turboFill').style.width = `${state.turbo}%`;
  $('turboFill').classList.toggle('full', state.turbo >= 99);
  $('turboText').textContent = `${Math.round(state.turbo)}%${state.boosting ? ' 🚀' : ''}`;
  $('draftTag').textContent = state.drafting ? '· SLIPSTREAM!' : '';
  $('posBox').hidden = state.raceMode !== 'turnamen';
  $('racePos').textContent = `${state.racePos}/8`;
  $('raceWanted').textContent = state.wanted > 0 ? '★'.repeat(state.wanted) + '☆'.repeat(5 - state.wanted) : '';
  const wInfo = WEATHERS.find((w) => w.id === state.weather);
  const mInfo = RACE_MODES.find((m) => m.id === state.raceMode);
  $('raceMeta').textContent = `${mInfo.emoji} ${mInfo.name} · ${state.route.name} · ${wInfo.emoji} ${wInfo.name}`;
  $('raceMoney').textContent = rp(state.wallet);
  $('deltaBox').hidden = !(state.raceMode === 'timetrial' && state.ghost);
  if (state.ghostDelta !== null && state.ghost) {
    const d = state.ghostDelta;
    $('ghostDelta').textContent = `${d >= 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(1).replace('.', ',')} dtk`;
    $('ghostDelta').className = d >= 0 ? 'ahead' : 'behind';
  } else if (state.raceMode === 'timetrial') {
    $('ghostDelta').textContent = 'belum ada ghost';
  }
  const rb = $('rivalBar');
  rb.hidden = state.raceMode !== 'turnamen';
  if (state.raceMode === 'turnamen' && performance.now() - (state.rbAt || 0) > 250) {
    state.rbAt = performance.now();
    const dots = state.rivals.map((r) =>
      `<span class="rb-dot" title="${esc(r.name)}" style="left:${Math.min(100, r.dist / routeMeters() * 100)}%;background:${r.color}"></span>`).join('');
    const order = [...state.rivals.map((r) => ({ name: r.name, dist: r.dist, me: false })),
      { name: 'Kamu', dist: state.distance, me: true }].sort((a, b) => b.dist - a.dist);
    rb.innerHTML = `<div class="rb-track">${dots}<span class="rb-dot" style="left:${Math.min(100, state.distance / routeMeters() * 100)}%;background:#b6ff3c;width:14px;height:14px"></span></div>
      <div class="rb-names">${order.map((r, i) => `<span class="${r.me ? 'rb-me' : ''}">${i + 1}. ${esc(r.name)}</span>`).join('')}</div>`;
  }
}

// ---------- Render loop ----------
let last = performance.now();
function frame(now) {
  // Jaga-jaga rotasi/fullscreen di HP: kalau ukuran tampil canvas sudah
  // berubah tapi event resize kelewat, samakan lagi sebelum menggambar.
  const dpr = Math.min(window.devicePixelRatio || 1, dprCap());
  if (Math.abs(canvas.clientWidth * dpr - state.view.w) > 2 ||
      Math.abs(canvas.clientHeight * dpr - state.view.h) > 2) resize();
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  fpsFrames += 1;
  if (now - fpsLast >= 500) {
    const fps = Math.round(fpsFrames * 1000 / (now - fpsLast));
    const ms = Math.round(1000 / Math.max(1, fps) * 10) / 10;
    state.fps = fps;
    const el = $('fpsVal');
    el.textContent = window.innerWidth < 620 ? `${fps} FPS` : `${fps} FPS · ${ms} ms`;
    el.className = fps >= 50 ? 'good' : fps >= 30 ? 'ok' : 'bad';
    fpsFrames = 0; fpsLast = now;
    if (state.quality === 'otomatis') {
      if (fps < 45 && state.qLevel > 0) { state.qLevel -= 1; applyQuality(); resize(); }
      else if (fps > 57 && state.qLevel < (window.innerWidth <= 820 ? 1 : 2)) {
        state.qTimer += 1;
        if (state.qTimer >= 6) { state.qLevel += 1; state.qTimer = 0; applyQuality(); resize(); }
      } else state.qTimer = 0;
    }
  }
  state.time += dt;
  if (window.__santaBg) window.__santaBg.setVisible(state.mode !== 'playing');
  if (state.mode === 'playing') update(dt);
  else if (state.mode === 'menu') { state.distance += dt * 14; state.speed = 0; } // latar jalan pelan di menu
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * 14 * state.shake, (Math.random() - 0.5) * 10 * state.shake);
  drawScene(ctx, state);
  const sorted = [...state.traffic].sort((a, b) => b.z - a.z);
  for (const p of state.pickups) drawPickup(ctx, state, p);
  for (const t of sorted) drawTrafficVehicle(ctx, state, t);
  if (state.mode !== 'menu') {
    if (state.ghostNow && state.raceMode === 'timetrial') {
      const gz = state.ghostNow.dist - state.distance;
      if (gz > -6 && gz < 260) drawRider(ctx, state,
        { x: state.ghostNow.x, color: '#e2e8f0', helmet: '#f8fafc', jacket: '#94a3b8' },
        { z: Math.max(gz, 0), alpha: 0.45, label: '👻 GHOST' });
    }
    for (const r of [...state.rivals].sort((a, b) => b.dist - a.dist)) {
      const rz = r.dist - state.distance;
      if (rz > -8 && rz < 270) drawRider(ctx, state, r, { z: Math.max(rz, 0), label: r.name });
    }
    if (state.police) drawPolice(ctx, state, state.police);
    if (!(state.invuln > 0 && Math.floor(state.time * 10) % 2 === 0)) drawPlayer(ctx, state);
  }
  ctx.restore();
  drawWeatherFx(ctx, state);
  if ((state.weather || 'natal') === 'natal' || state.mode === 'menu') drawSnow(ctx, state);
  requestAnimationFrame(frame);
}

// ---------- Input ----------
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  state.keys[e.code] = true;
  if (e.code === 'Space' && state.mode === 'playing' && !e.repeat) audio.horn(state.custom.horn === 'klasik' && ['santa','rusa','sepeda'].includes(state.vehicle.cat) ? 'lonceng' : state.custom.horn);
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (state.mode === 'playing') pause(true); else if (state.mode === 'paused') pause(false);
  }
  if (e.code === 'KeyF' && state.mode !== 'playing' && !e.metaKey && !e.ctrlKey && !e.altKey) {
    const t = e.target;
    if (!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable))) toggleFullscreen();
  }
  if (e.code === 'Enter' && state.screen === 'racing' && state.mode === 'menu' && $('leaderboardOverlay').hidden && $('garageOverlay').hidden) start();
  if (e.code === 'Enter' && state.mode === 'over') start();
});
window.addEventListener('keyup', (e) => { state.keys[e.code] = false; });

// Multi-touch sejati: tiap tombol melacak pointerId-nya sendiri, jadi
// belok + gas bisa ditahan barengan pakai dua jempol.
function padSet(key, on) {
  state.touch[key] = on;
  const el = { left: 'btnLeft', right: 'btnRight', gas: 'btnGas', brake: 'btnBrake', turbo: 'btnTurbo' }[key];
  if (el) $(el).classList.toggle('on', on);
}
function bindPad(id, key) {
  const el = $(id);
  const press = (e) => {
    e.preventDefault();
    audio.ensure();
    const prev = padOwner.get(e.pointerId);
    if (prev && prev !== key) { padPointers[prev].delete(e.pointerId); if (!padPointers[prev].size) padSet(prev, false); }
    padOwner.set(e.pointerId, key);
    padPointers[key].add(e.pointerId);
    padSet(key, true);
    buzz(10);
  };
  const release = (e) => {
    if (padOwner.get(e.pointerId) !== key) return;
    padOwner.delete(e.pointerId);
    padPointers[key].delete(e.pointerId);
    if (!padPointers[key].size) padSet(key, false);
  };
  el.addEventListener('pointerdown', press);
  el.addEventListener('pointerenter', (e) => { if (e.buttons > 0) press(e); }); // geser jempol antar tombol
  el.addEventListener('pointerleave', release);
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
window.addEventListener('pointerup', (e) => {
  const key = padOwner.get(e.pointerId);
  if (key) { padOwner.delete(e.pointerId); padPointers[key].delete(e.pointerId); if (!padPointers[key].size) padSet(key, false); }
});
window.addEventListener('pointercancel', () => clearPad());
bindPad('btnLeft', 'left'); bindPad('btnRight', 'right');
bindPad('btnGas', 'gas'); bindPad('btnBrake', 'brake'); bindPad('btnTurbo', 'turbo');
$('btnHorn').addEventListener('pointerdown', (e) => {
  e.preventDefault(); audio.ensure(); audio.horn(state.custom.horn); buzz(25);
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
  if (swipeX === null || state.mode !== 'playing') return;
  const dx = e.clientX - swipeX;
  state.playerX = Math.max(-1.42, Math.min(1.42, state.playerX + dx / 160));
  state.lean = Math.max(-1, Math.min(1, dx / 40));
  swipeX = e.clientX;
});
window.addEventListener('pointerup', () => { swipeX = null; });

$('startBtn').addEventListener('click', start);
$('restartBtn').addEventListener('click', start);
$('changeBtn').addEventListener('click', toMenu);
$('quitBtn').addEventListener('click', toMenu);
$('resumeBtn').addEventListener('click', () => pause(false));
$('pauseBtn').addEventListener('click', () => { if (state.mode === 'playing') pause(true); else if (state.mode === 'paused') pause(false); });
$('soundBtn').addEventListener('click', () => {
  audio.ensure();
  const on = audio.toggle();
  $('soundBtn').textContent = on ? '🔊' : '🔇';
  music.setMasterMuted(!on);
  if (on) music.startAfterInteraction();
});
// ---------- 🎵 Musik Natal public domain ----------
function syncMusicUI() {
  $('musicSongTitle').textContent = music.song.title;
  $('musicPlayBtn').textContent = music.playing ? '⏸' : '▶️';
  $('musicPlayBtn').setAttribute('aria-label', music.playing ? 'Jeda musik' : 'Putar musik');
  $('musicBtn').classList.toggle('playing', music.playing);
  $('musicBtn').textContent = music.playing ? '🎶' : '🎵';
  if (document.activeElement !== $('musicVolume')) $('musicVolume').value = Math.round(music.prefs.volume * 100);
}
music.onChange = syncMusicUI;
$('musicBtn').addEventListener('click', () => {
  const panel = $('musicPanel');
  panel.hidden = !panel.hidden;
  $('musicBtn').setAttribute('aria-expanded', String(!panel.hidden));
  if (!panel.hidden) { music.startAfterInteraction(); syncMusicUI(); }
});
$('musicPlayBtn').addEventListener('click', () => { music.toggle(); syncMusicUI(); });
$('musicNextBtn').addEventListener('click', () => { music.next(); syncMusicUI(); });
$('musicVolume').addEventListener('input', (e) => music.setVolume(e.target.value / 100));
document.addEventListener('pointerdown', () => music.startAfterInteraction(), { once: true });
document.addEventListener('keydown', () => music.startAfterInteraction(), { once: true });
syncMusicUI();
document.addEventListener('visibilitychange', () => { if (document.hidden && state.mode === 'playing') pause(true); });
$('fsBtn').addEventListener('click', toggleFullscreen);
$('fsMenuBtn').addEventListener('click', toggleFullscreen);
$('leaderboardBtn').addEventListener('click', openLeaderboard);
$('overLeaderboardBtn').addEventListener('click', openLeaderboard);
$('lbCloseBtn').addEventListener('click', () => { $('leaderboardOverlay').hidden = true; });
$('garageBtn').addEventListener('click', () => { audio.ensure(); renderGarage(); $('garageOverlay').hidden = false; });
$('garageCloseBtn').addEventListener('click', () => { $('garageOverlay').hidden = true; buildMenu(); buildRaceSetup(); });
$('garageResetBtn').addEventListener('click', () => {
  state.upgrades = { battery: 1, motor: 1, tires: 1, brake: 1 };
  state.custom = { bike: null, helmet: null, jacket: null, decal: 'petir', horn: 'klasik' };
  saveRaceProfile(); renderGarage(); buildMenu(); buildRaceSetup();
  toast('🔧 Upgrade & kustomisasi direset ke bawaan (Rp tidak kembali).');
});
window.addEventListener('storage', (e) => {
  if (['chainlyid_session', 'chainlyid_profile', 'chainlyid_activity', 'chainlyid_consents'].includes(e.key)) {
    renderAccount(); renderHub();
  }
  if (['nyelipRaceProfile', 'chainly_points', 'chainlyGamesWalletLedger', 'chainlybank_state'].includes(e.key)) {
    if (window.ChainlyWallet) state.wallet = window.ChainlyWallet.balance();
    renderHub();
    if (!$('walletOverlay')?.hidden) renderWallet();
  }
});

// ---------- 🎮 Preferensi controller ----------
function applyPadPrefs() {
  const scale = { kecil: 0.82, sedang: 1, besar: 1.18 }[state.padSize] || 1;
  document.documentElement.style.setProperty('--pad-scale', scale);
  document.documentElement.style.setProperty('--pad-opacity', state.padOpacity);
  $('padSizeBtn').textContent = `🎮 Ukuran controller: ${state.padSize[0].toUpperCase() + state.padSize.slice(1)}`;
  $('padOpacityBtn').textContent = `👁️ Transparansi: ${Math.round(state.padOpacity * 100)}%`;
  $('buzzBtn').textContent = `📳 Getar: ${state.buzzOn ? 'Nyala' : 'Mati'}`;
}
$('padSizeBtn').addEventListener('click', () => {
  state.padSize = { kecil: 'sedang', sedang: 'besar', besar: 'kecil' }[state.padSize];
  localStorage.setItem('nyelipPadSize', state.padSize); applyPadPrefs(); buzz(15);
});
$('padOpacityBtn').addEventListener('click', () => {
  state.padOpacity = state.padOpacity >= 1 ? 0.65 : state.padOpacity >= 0.8 ? 1 : 0.8;
  localStorage.setItem('nyelipPadOpacity', String(state.padOpacity)); applyPadPrefs();
});
$('buzzBtn').addEventListener('click', () => {
  state.buzzOn = !state.buzzOn;
  localStorage.setItem('nyelipBuzz', state.buzzOn ? 'on' : 'off'); applyPadPrefs(); buzz(25);
});

// ---------- 🔄 Cek versi / check version ----------
const APP_VERSION = '6.5.0';
const APP_BUILD = 'chainlygames-6.5.0-20261226';
state.appVersion = APP_VERSION; state.appBuild = APP_BUILD;
async function clearAssetCacheAndReload(buildId) {
  // Hanya cache aset: localStorage progres/login/leaderboard TIDAK disentuh.
  try {
    if (window.caches) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    if (navigator.serviceWorker?.getRegistrations) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
  } catch { /* tetap reload */ }
  const url = `${location.pathname}?v=${encodeURIComponent(buildId || Date.now())}`;
  if (window.__nyelipReload) window.__nyelipReload(url);
  else location.replace(url);
}
async function checkVersion(manual = false) {
  try {
    const res = await fetch(`version.json?ts=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const newer = data.buildId && data.buildId !== APP_BUILD;
    state.latestVersion = data;
    if (newer) {
      $('versionBtn').classList.add('has-update');
      $('versionMenuBtn').textContent = `🔄 Update v${data.version} tersedia! Tap buat update`;
      $('hubVersionBtn').textContent = `🔄 Update v${data.version} tersedia! Tap buat update`;
      if (manual) {
        showWhatsNew(data);
      } else {
        toast(`🔄 Ada update Chainly Games v${data.version}. Tap tombol Cek Versi buat update (progres & login tetap aman).`);
      }
      return { update: true, data };
    }
    $('versionBtn').classList.remove('has-update');
    $('versionMenuBtn').textContent = `🔄 Cek Versi · v${APP_VERSION}`;
    $('hubVersionBtn').textContent = `🔄 Cek Versi · v${APP_VERSION}`;
    if (manual) toast(`✅ Sudah versi terbaru (v${APP_VERSION}). Tidak perlu clear cache.`);
    return { update: false, data };
  } catch (err) {
    if (manual) toast('📴 Gagal cek versi (koneksi?). Cache tidak dibersihkan, coba lagi nanti.');
    return { update: false, error: String(err) };
  }
}
$('versionBtn').addEventListener('click', () => checkVersion(true));
$('versionMenuBtn').addEventListener('click', () => checkVersion(true));
$('hubVersionBtn').addEventListener('click', () => checkVersion(true));
window.__checkVersion = checkVersion;

// ---------- 📊 FPS + koneksi internet ----------
const PERF_KEY = 'nyelipPerfHud';
state.perfOn = localStorage.getItem(PERF_KEY) !== 'off';
let fpsFrames = 0, fpsLast = performance.now(), pingMs = null, pingTimer = 0;
function updatePerfVisibility() {
  $('perfHud').style.display = state.perfOn ? '' : 'none';
  $('perfBtn').classList.toggle('off', !state.perfOn);
  $('perfBtn').setAttribute('aria-pressed', state.perfOn ? 'true' : 'false');
}
function netLabel() {
  if (!navigator.onLine) return { text: '📴 Offline', off: true };
  const c = navigator.connection;
  const small = window.innerWidth < 620;
  let extra = '';
  if (c?.effectiveType) extra += ` ${c.effectiveType}`;
  if (c?.downlink && !small) extra += ` · ${c.downlink} Mbps`;
  if (pingMs !== null) extra += ` · ${pingMs} ms`;
  else if (c?.rtt && !small) extra += ` · RTT ${c.rtt} ms`;
  return { text: `🌐 Online${extra}`, off: false };
}
function renderNet() {
  const n = netLabel();
  $('netVal').textContent = n.text;
  $('netVal').classList.toggle('off', n.off);
}
async function measurePing() {
  if (document.hidden || !navigator.onLine) return;
  try {
    const t0 = performance.now();
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 4000);
    await fetch(`${location.pathname}?ping=${Date.now()}`, { method: 'HEAD', cache: 'no-store', signal: ctrl.signal });
    clearTimeout(to);
    pingMs = Math.max(1, Math.round(performance.now() - t0));
  } catch { pingMs = null; }
  renderNet();
}
window.addEventListener('online', () => { renderNet(); measurePing(); });
window.addEventListener('offline', renderNet);
if (navigator.connection?.addEventListener) navigator.connection.addEventListener('change', renderNet);
$('perfBtn').addEventListener('click', () => {
  state.perfOn = !state.perfOn;
  localStorage.setItem(PERF_KEY, state.perfOn ? 'on' : 'off');
  updatePerfVisibility();
});
updatePerfVisibility(); renderNet(); measurePing();
checkVersion(false); // cek ringan sekali saat menu dibuka; clear+reload hanya via klik
pingTimer = setInterval(measurePing, 10000);
window.__nyelipPerf = { renderNet, measurePing };

// ---------- 🎅 Background Santa + 👤 Profil ChainlySSO ----------
const santaBg = createSantaBackground($('santaBg'), { quality: state.qLevel, reducedMotion: state.reducedMotion });
window.__santaBg = santaBg;
function syncBgButtons() {
  const on = santaBg.state.enabled;
  $('bgBtn').classList.toggle('off', !on);
  $('bgBtn').setAttribute('aria-pressed', String(on));
  $('bgBtn').title = on ? 'Matikan background Santa jalan-jalan' : 'Nyalakan background Santa jalan-jalan kasih hadiah';
  $('hubBgBtn').textContent = on ? '🎅 Background Santa: Nyala' : '🎅 Background Santa: Mati';
}
function toggleSantaBg() {
  const on = santaBg.toggle();
  syncBgButtons();
  toast(on ? '🎅 Background Santa jalan-jalan kasih hadiah: nyala' : '🎅 Background Santa dimatikan (lebih ringan).');
  return on;
}
$('bgBtn').addEventListener('click', toggleSantaBg);
$('hubBgBtn').addEventListener('click', toggleSantaBg);
syncBgButtons();
const profile = initProfile({
  onToggleBackground: () => { const on = santaBg.toggle(); syncBgButtons(); return on; },
  onToast: toast,
  onChange: () => { renderAccount(); renderHub(); },
});
$('profileBtn').addEventListener('click', () => profile.open());
$('hubProfileBtn').addEventListener('click', () => profile.open());

// ---------- Boot ----------
applyQuality();
applyPadPrefs();
resize();
updateController();
updateFsUi();
buildMenu();
buildRaceSetup();
renderAccount();
renderHub();
if (location.hash === '#racing') showRacing(false); else showHub(false);
handleAuthReturn();
renderAccount();
renderHub();
if (getSession()) recordActivity('visit');
requestAnimationFrame(frame);
window.__nyelipReady = true;
if (window.__loadProgress) window.__loadProgress(100, 'Siap main!');
const loadEl = $('loading');
const dismissLoading = () => {
  clearInterval(window.__loadTipTimer);
  loadEl.classList.add('done');
  setTimeout(() => loadEl.remove(), 380);
};
$('loadStartBtn').hidden = false;
$('loadStartBtn').addEventListener('click', () => { audio.ensure(); audio.bells(); dismissLoading(); });
loadEl.addEventListener('click', (e) => { if (e.target === loadEl) dismissLoading(); });
setTimeout(dismissLoading, 750); // tidak memperlambat start; klik GAS buat langsung masuk + suara

// ---------- 💰 Dompet Play-to-Earn demo + tarik/isi ChainlyBank (v6.2.0) ----------
let walletDir = 'withdraw'; // withdraw | topup
let walletBusy = false;
function renderP2E() {
  const el = $('hubP2E'); if (!el || !window.ChainlyWallet) return;
  const acct = window.ChainlyWallet.bankAccount();
  el.innerHTML = `<h2>💰 Play-to-Earn <small>DEMO</small></h2>
    <p>Semua 19 game sekarang menghasilkan <b>saldo Rp demo + poin</b> tiap selesai main. Saldo game <b>${rp(window.ChainlyWallet.balance())}</b> bisa <b>ditarik ke saldo demo ChainlyBank</b>${acct ? ` (••••${acct.number.slice(-4)})` : ''}. Bukan uang asli/crypto — demo satu browser ini saja.</p>
    <div class="p2e-actions">
      <button type="button" id="p2eWithdrawBtn">🏦 Tarik ke ChainlyBank</button>
      <button type="button" id="p2eWalletBtn" class="ghost">💰 Dompet &amp; Cara Dapat Saldo</button>
    </div>`;
  $('p2eWithdrawBtn').addEventListener('click', () => openWallet('withdraw'));
  $('p2eWalletBtn').addEventListener('click', () => openWallet());
}
function walletError(msg) {
  const e = $('walletError'); if (!e) return;
  e.hidden = !msg; e.textContent = msg || '';
}
function renderWallet() {
  const W = window.ChainlyWallet; if (!W) return;
  state.wallet = W.balance();
  $('walletGameBal').textContent = rp(W.balance());
  $('walletPointsBal').textContent = '⭐ ' + W.points().toLocaleString('id-ID');
  const acct = W.bankAccount();
  $('walletBankBal').textContent = acct ? rp(acct.balance) : 'Belum ada';
  $('walletDest').innerHTML = acct
    ? `🏦 Tujuan: <b>ChainlyBank</b> · ${esc(acct.holder)} · No. rek <b>••••${acct.number.slice(-4)}</b> · saldo bank demo <b>${rp(acct.balance)}</b>`
    : `🏦 Kamu belum punya rekening ChainlyBank di browser ini. Saldo game tetap aman — buat/masuk dulu di <a href="../chainlybank/" target="_blank" rel="noopener">ChainlyBank</a>, lalu kembali ke sini buat tarik saldo.`;
  $('walletPinWrap').style.display = acct && acct.hasPin ? '' : 'none';
  $('walletTabWithdraw').classList.toggle('on', walletDir === 'withdraw');
  $('walletTabTopup').classList.toggle('on', walletDir === 'topup');
  $('walletSubmit').textContent = walletDir === 'withdraw' ? '🏦 Tarik ke ChainlyBank' : '🎮 Isi dari ChainlyBank';
  $('walletSubmit').disabled = !acct || walletBusy;
  $('walletRewardTable').innerHTML = Object.values(W.REWARDS).map((r) =>
    `<div><span>${esc(r.title)}</span><b>${esc(r.range)}</b></div>`).join('');
  const led = W.ledger();
  $('walletLedger').innerHTML = led.length ? led.slice(0, 20).map((e) => {
    const d = new Date(e.at);
    const when = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) + ' ' +
      d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const amt = e.amount ? `<span class="${e.amount > 0 ? 'plus' : 'minus'}">${e.amount > 0 ? '+' : '−'}${rp(Math.abs(e.amount))}</span>` : '';
    const pts = e.points ? `<span class="${e.points > 0 ? 'plus' : 'minus'}">${e.points > 0 ? '+' : '−'}${Math.abs(e.points)} poin</span>` : '';
    return `<div><span>${esc(e.label)}<small>${when} · saldo ${rp(e.balanceAfter ?? 0)}${e.ref ? ' · Ref ' + esc(e.ref) : ''}</small></span><span>${amt} ${pts}</span></div>`;
  }).join('') : '<div><span>Belum ada transaksi. Main game apa saja buat dapat saldo Play-to-Earn demo 🎮</span></div>';
  const wv = $('hubWalletVal'); if (wv) wv.textContent = rp(W.balance());
  const pv = $('hubPointsVal'); if (pv) pv.textContent = `⭐ ${W.points().toLocaleString('id-ID')} poin`;
}
function openWallet(dir) {
  if (dir) walletDir = dir;
  walletError(''); $('walletReceipt').hidden = true;
  renderWallet();
  $('walletOverlay').hidden = false;
}
function closeWallet() { $('walletOverlay').hidden = true; renderHub(); }
window.__chainlyWalletUI = { open: openWallet, render: renderWallet };
$('walletCloseBtn')?.addEventListener('click', closeWallet);
$('walletOverlay')?.addEventListener('click', (e) => { if (e.target === e.currentTarget) closeWallet(); });
$('walletTabWithdraw')?.addEventListener('click', () => { walletDir = 'withdraw'; walletError(''); renderWallet(); });
$('walletTabTopup')?.addEventListener('click', () => { walletDir = 'topup'; walletError(''); renderWallet(); });
document.querySelectorAll('[data-wamt]').forEach((b) => b.addEventListener('click', () => {
  const W = window.ChainlyWallet;
  $('walletAmount').value = b.dataset.wamt === 'all'
    ? (walletDir === 'withdraw' ? W.balance() : (W.bankAccount()?.balance || 0))
    : b.dataset.wamt;
}));
$('walletConvert')?.addEventListener('click', () => {
  const W = window.ChainlyWallet;
  const res = W.convertPoints(W.points());
  if (!res.ok) { walletError(res.reason === 'below-minimum' ? 'Poin belum cukup: tukar minimal 100 poin = Rp1.000.' : 'Poin tidak cukup.'); return; }
  walletError(''); state.wallet = res.gamesBalance; renderWallet(); renderHub();
  toast(`⭐ ${res.points.toLocaleString('id-ID')} poin ditukar jadi ${rp(res.amount)} saldo game demo.`);
});
$('walletSubmit')?.addEventListener('click', () => {
  if (walletBusy) return; // anti dobel-klik
  const W = window.ChainlyWallet;
  const amount = Math.round(Number($('walletAmount').value) || 0);
  const pin = $('walletPin').value.trim();
  walletError('');
  if (amount < W.MIN_WITHDRAW) { walletError('Nominal minimal Rp1.000.'); return; }
  if (walletDir === 'withdraw' && amount > W.balance()) { walletError(`Saldo game tidak cukup (saldo ${rp(W.balance())}).`); return; }
  if (walletDir === 'topup' && amount > (W.bankAccount()?.balance || 0)) { walletError('Saldo ChainlyBank tidak cukup.'); return; }
  walletBusy = true; $('walletSubmit').disabled = true;
  $('walletSubmit').textContent = '⏳ Memproses…';
  const ref = W.genRef(walletDir === 'withdraw' ? 'CGWD' : 'CGTP');
  setTimeout(() => {
    const res = walletDir === 'withdraw' ? W.withdraw(amount, pin, ref) : W.topup(amount, pin, ref);
    walletBusy = false; $('walletPin').value = '';
    if (!res.ok) {
      renderWallet();
      walletError(res.reason === 'wrong-pin' ? 'PIN ChainlyBank salah. Coba lagi ya.'
        : res.reason === 'no-bank-account' ? 'Belum ada rekening ChainlyBank di browser ini.'
        : res.reason === 'insufficient' || res.reason === 'insufficient-bank' ? 'Saldo tidak cukup.'
        : 'Transaksi gagal, saldo tidak berubah. Coba lagi.');
      return;
    }
    state.wallet = res.gamesBalance;
    const rc = $('walletReceipt');
    rc.hidden = false;
    rc.innerHTML = `✅ <b>${walletDir === 'withdraw' ? 'Penarikan berhasil!' : 'Isi saldo berhasil!'}</b><br>` +
      `${rp(res.amount)} ${walletDir === 'withdraw' ? 'masuk ke ChainlyBank ••••' + res.account.number.slice(-4) : 'masuk ke dompet Chainly Games'}<br>` +
      `Saldo game: <b>${rp(res.gamesBalance)}</b> · Saldo ChainlyBank: <b>${rp(res.bankBalance)}</b><br>` +
      `Ref: <b>${esc(res.ref)}</b> · mutasi tercatat di ChainlyBank &amp; riwayat dompet.`;
    renderWallet(); renderHub();
    toast(walletDir === 'withdraw' ? `🏦 ${rp(res.amount)} masuk ke ChainlyBank (demo)` : `🎮 ${rp(res.amount)} masuk dompet game (demo)`);
  }, 650);
});

// ---------- 🙈 Hide/unhide pilihan kategori Semua Game ----------
const CATS_HIDDEN_KEY = 'chainlyGamesCatsHidden';
function catsHidden() { return localStorage.getItem('chainlyGamesCatsHidden') === '1'; }
function applyCatsHidden() {
  const row = $('hubCats'), btn = $('hubCatsToggle'), info = $('hubCatsHiddenInfo');
  if (!row || !btn) return;
  const hidden = catsHidden();
  row.classList.toggle('cats-hidden', hidden);
  row.setAttribute('aria-hidden', String(hidden));
  btn.setAttribute('aria-expanded', String(!hidden));
  btn.setAttribute('aria-label', hidden ? 'Tampilkan pilihan kategori' : 'Sembunyikan pilihan kategori');
  btn.textContent = hidden ? '👁️' : '⌄';
  if (info) {
    const active = HUB_CATS.find((c) => c.id === state.hubCat);
    info.hidden = !hidden;
    info.textContent = hidden ? `Kategori: ${active ? active.label : '🎮 Semua'} · tap 👁️ buat tampilkan` : '';
  }
}
$('hubCatsToggle')?.addEventListener('click', () => {
  localStorage.setItem(CATS_HIDDEN_KEY, catsHidden() ? '0' : '1');
  applyCatsHidden();
});
applyCatsHidden();

// ---------- ℹ️ Tentang Aplikasi + 🕘 Riwayat Versi (v6.3.0) ----------
const CHANGELOG = [
  { v: '6.5.0', date: '26 Des 2026', title: '4 game baru: Gambar, Mewarnai, Horror, FPS (19 game)', items: [
    '🎨 ChainlyDraw: menggambar bebas kuas/penghapus/isi warna, stiker Natal, template, undo/redo, simpan PNG + galeri, tantangan harian',
    '🖍️ ChainlyColor: mewarnai tap-to-fill Santa/rusa/pohon/motor/rumah, zoom, progress %, reward saat 100%',
    '👻 ChainlyHorror: rumah berhantu senter, cari kunci & kabur dari hantu, jumpscare ringan bisa dimatikan, level & nyawa',
    '🔫 ChainlyFPS: FPS mini 3D raycasting, gelombang robot salju, crosshair, 2 senjata, joystick + tombol tembak di HP',
    '🎮 Total 19 game, kategori baru Kreatif & Horror'] },
  { v: '6.4.0', date: '26 Des 2026', title: 'ChainlySpin: Roda Putar + Slots (15 game)', items: [
    '🎡 Roda hadiah: 3 spin gratis/hari, hadiah Rp500–jackpot Rp50.000 demo, poin, extra spin, streak bonus, tabel peluang transparan',
    '🎰 Slots Natal 3 gulungan: taruhan saldo demo, tuas, paytable sampai jackpot 7️⃣7️⃣7️⃣ 50×, auto spin maks 25×',
    '💰 Hadiah masuk dompet Play-to-Earn demo, riwayat spin, leaderboard menang terbesar, bagikan hasil',
    '⚠️ Demo saja: bukan uang asli, bukan judi uang nyata, tanpa pembelian'] },
  { v: '6.3.0', date: '25 Des 2026', title: 'Tentang Aplikasi & Riwayat Versi', items: [
    'ℹ️ Halaman Tentang Aplikasi: fitur, ekosistem Chainly, developer, disclaimer demo, lisensi musik & privasi',
    '🕘 Riwayat Versi lengkap dari v1 sampai sekarang, bisa dicari & dibuka per versi',
    '🔄 Cek Versi menampilkan ringkasan "Apa yang baru" sebelum update'] },
  { v: '6.2.0', date: '25 Des 2026', title: 'Play-to-Earn demo + tarik ke ChainlyBank', items: [
    '💰 Semua 14 game jadi Play-to-Earn DEMO: selesai main dapat saldo Rp demo + poin masuk dompet',
    '🏦 Tarik saldo game ke saldo demo ChainlyBank (PIN, struk, mutasi & notifikasi di bank) + isi saldo game dari ChainlyBank',
    '⭐ Tukar poin 100 = Rp1.000, panel dompet berisi riwayat transaksi & tabel reward per game',
    '🛡️ Anti-farming: skor > 0, durasi minimum, reward penuh maks 6x/jam per game',
    '🙈 Pilihan kategori Semua Game bisa di-hide/unhide (tersimpan)',
    '🐛 Hadiah Santa Stumble Party sekarang benar-benar masuk dompet (sebelumnya hanya ditampilkan)'] },
  { v: '6.0.0', date: '25 Des 2026', title: 'Halaman utama super-app mobile', items: [
    '📱 Redesign ala super-app: sapaan + dompet/poin, pencarian, carousel game unggulan',
    '⚡ Menu cepat kategori, hadiah & misi harian, baris Populer/Lanjut Main/Favorit/Edisi Natal/Terbaru/Online',
    '🎮 Semua Game dengan filter kategori nempel + urutan, kartu cover portrait, bottom navigation'] },
  { v: '5.2.0', date: '25 Des 2026', title: 'Stumble: maps, karakter, UI/UX', items: [
    '🗺️ 4 map Santa Stumble Party: Kampung Natal, Pabrik Mainan Santa, Kutub Utara Es, final Pohon Natal Raksasa',
    '🧑 Karakter lebih lucu: squash-stretch, ekspresi, aksesori, penanda karakter sendiri',
    '🕹️ Controller joystick analog saja, mode spectate, pause, rematch',
    '🐛 11 bug diperbaiki (countdown, respawn loop, bot nyangkut, pintu palsu, lompat telat, reward dobel, dll)'] },
  { v: '5.1.0', date: '25 Des 2026', title: 'Stumble ringan di HP', items: [
    '📱 Optimasi performa: sprite cache emoji, HUD throttle, AI bot bergiliran, LOD karakter jauh',
    '⚙️ Setting Kualitas Otomatis/Ringan/Sedang/Tinggi (tes HP lambat 15,5 → 51–55 FPS)'] },
  { v: '5.0.0', date: '25 Des 2026', title: 'Santa Stumble Party', items: [
    '🏃 Game party obstacle ala Stumble Guys: 16 peserta lari kaki, 3 ronde eliminasi, rebut mahkota',
    '🌐 Mode online kode room peer-to-peer + bot pengisi, kostum & emote'] },
  { v: '4.1.0', date: '25 Des 2026', title: 'Background Santa + profil sinkron', items: [
    '🎅 Background animasi Santa jalan-jalan membagikan hadiah, diikuti rusa & elf',
    '👤 Profil bisa diklik + status sinkron ChainlySSO antar-aplikasi di browser yang sama'] },
  { v: '4.0.0', date: '25 Des 2026', title: '13 game', items: [
    '🧩 8 game baru: Puzzle Match, Rusa Snake, Santa Breaker, Tangkap Hadiah, Memory Card, Space Shooter, Santa Runner, Catur Santa vs Elf (aturan lengkap + AI)'] },
  { v: '3.0.0', date: '25 Des 2026', title: 'Chainly Games super-app', items: [
    '🎮 Halaman utama Chainly Games: daftar game di bawah, favorit, lanjut main terakhir, bottom tab bar',
    '🔗 Deep-link per game, satu link untuk semua'] },
  { v: '2.1.0', date: '25 Des 2026', title: 'Musik Natal free lisensi', items: [
    '🎵 "We Wish You a Merry Christmas" + "Jingle Bells" melodi public domain, aransemen synth orisinal'] },
  { v: '2.0.0', date: '25 Des 2026', title: 'ChainlyRacing + Santa Mini Games', items: [
    '🏁 Turnamen 8 pembalap AI, 6 rute, turbo & slipstream, cuaca, upgrade garasi, tantangan harian, polisi razia, kustomisasi',
    '🚗 Kategori kendaraan: Motor, Mobil, Sepeda, Kendaraan Santa, Rusa',
    '📊 Indikator FPS + koneksi, kualitas adaptif HP, controller responsif, loading screen Santa',
    '🔄 Tombol Cek Versi (update = clear cache otomatis, sudah terbaru = tanpa clear)',
    '🎅 4 Santa Mini Games dalam link yang sama: Maze, Terbang, Pinball, Lawan Kata',
    '🗑️ Mode survival/open map dihapus sesuai permintaan'] },
  { v: '1.5.0', date: '25 Des 2026', title: 'Login, leaderboard, controller', items: [
    '👤 Login/register ChainlySSO + leaderboard (per-perangkat)',
    '🎮 Controller layar multi-touch + mode fullscreen',
    '🐛 Fix landscape: jalan & kendaraan terlihat benar di HP miring'] },
  { v: '1.1.0', date: '25 Des 2026', title: 'Edisi Natal', items: [
    '🎄 Tema Natal: salju, pohon & lampu Natal, topi Santa, lonceng synth'] },
  { v: '1.0.0', date: '25 Des 2026', title: 'NYELIP LISTRIK rilis', items: [
    '🏍️ Game motor listrik terobos macet TB Simatupang: 6 motor, nyelip combo, baterai & SPKLU, checkpoint sampai Pasar Rebo'] },
];
function renderChangelog(filter = '') {
  const q = filter.trim().toLowerCase();
  const list = CHANGELOG.filter((c) => !q ||
    (c.v + ' ' + c.title + ' ' + c.items.join(' ')).toLowerCase().includes(q));
  $('changelogList').innerHTML = list.length ? list.map((c, i) => `
    <article class="changelog-item" data-version="${c.v}">
      <button type="button" class="changelog-head" data-changelog-toggle="${c.v}" aria-expanded="${i === 0}">
        <b>v${c.v}</b><span>${esc(c.title)}</span><small>${c.date}</small>
        ${c.v === APP_VERSION ? '<span class="changelog-badge">📍 Kamu di sini</span>' : ''}
        ${i === 0 && !q ? '<span class="changelog-badge latest">Terbaru</span>' : ''}
        <span aria-hidden="true">${i === 0 ? '⌄' : '›'}</span>
      </button>
      <div class="changelog-body" ${i === 0 ? '' : 'hidden'}><ul>${c.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
    </article>`).join('')
    : '<p class="lb-note">Tidak ada versi yang cocok dengan pencarian.</p>';
  document.querySelectorAll('[data-changelog-toggle]').forEach((b) => b.addEventListener('click', () => {
    const body = b.parentElement.querySelector('.changelog-body');
    const open = body.hidden;
    body.hidden = !open;
    b.setAttribute('aria-expanded', String(open));
    b.lastElementChild.textContent = open ? '⌄' : '›';
  }));
}
function openAbout(tab = 'info') {
  $('aboutVersion').textContent = APP_VERSION;
  const info = tab === 'info';
  $('aboutInfo').hidden = !info;
  $('aboutHistory').hidden = info;
  $('aboutTabInfo').classList.toggle('on', info);
  $('aboutTabHistory').classList.toggle('on', !info);
  if (!info) renderChangelog($('changelogSearch').value || '');
  $('aboutOverlay').hidden = false;
}
function showWhatsNew(data) {
  openAbout('history');
  const entry = CHANGELOG.find((c) => c.v === data.version);
  const box = $('whatsNewBox');
  box.hidden = false;
  box.innerHTML = `🔄 <b>Apa yang baru di v${esc(data.version)}?</b><br>` +
    (entry ? entry.items.map((x) => '• ' + esc(x)).join('<br>') : esc(data.notes || 'Perbaikan & peningkatan.')) +
    `<br><button type="button" id="whatsNewUpdateBtn" style="margin-top:10px">⬇️ Update sekarang (cache dibersihkan, progres &amp; login aman)</button>`;
  $('whatsNewUpdateBtn').addEventListener('click', () => clearAssetCacheAndReload(data.buildId));
  toast(`🔄 Ada update v${data.version} — lihat apa yang baru, lalu tap Update sekarang.`);
}
window.__chainlyAbout = { open: openAbout, changelog: CHANGELOG };
$('hubAboutBtn')?.addEventListener('click', () => openAbout('info'));
$('hubChangelogBtn')?.addEventListener('click', () => openAbout('history'));
$('aboutTabInfo')?.addEventListener('click', () => openAbout('info'));
$('aboutTabHistory')?.addEventListener('click', () => openAbout('history'));
$('aboutCloseBtn')?.addEventListener('click', () => { $('aboutOverlay').hidden = true; });
$('aboutOverlay')?.addEventListener('click', (e) => { if (e.target === e.currentTarget) $('aboutOverlay').hidden = true; });
$('changelogSearch')?.addEventListener('input', (e) => renderChangelog(e.target.value));
