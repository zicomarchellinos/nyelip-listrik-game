// Mode Survival — Open Map Indonesia 🗺️ (jelajah bebas ala open-world)
// Peta stilasi original, jalan kaki / naik kendaraan apa pun, wanted ⭐,
// polisi, NPC, misi, uang Rp, toko, radar. Tanpa aset eksternal/dependensi,
// semua nama, art, dan mekanik implementasi original.

const WORLD = { w: 3600, h: 1900 };
const HIGH_KEY = 'nyelipSurvivalHighScore';
const SAVE_KEY = 'nyelipSurvivalProgress';

const ISLANDS = [
  { name: 'SUMATRA', color: '#2e9e5b', pts: [[180,270],[420,175],[535,295],[700,500],[905,765],[1085,975],[945,1015],[745,750],[520,495],[300,385]] },
  { name: 'JAWA', color: '#35b06a', pts: [[815,1185],[1240,1115],[1740,1135],[2060,1195],[2010,1335],[1500,1365],[950,1335],[795,1265]] },
  { name: 'KALIMANTAN', color: '#27965a', pts: [[1255,385],[1550,255],[1905,320],[2055,560],[1955,855],[1650,945],[1350,855],[1195,620]] },
  { name: 'SULAWESI', color: '#2fae63', pts: [[2180,525],[2385,415],[2525,520],[2405,645],[2585,765],[2505,985],[2355,900],[2285,1085],[2155,985],[2220,760],[2095,645]] },
  { name: 'PAPUA', color: '#248f57', pts: [[2725,625],[2900,555],[3160,560],[3460,625],[3530,825],[3305,1025],[3000,985],[2825,865],[2740,760]] },
];
const ISLETS = [
  [1130, 760, 70, 42, 'Bangka'], [1245, 700, 42, 60, 'Belitung'],
  [2065, 1425, 62, 34, 'BALI'], [2205, 1445, 58, 32, 'Lombok'],
  [2355, 1470, 78, 30, 'Sumbawa'], [2520, 1505, 95, 34, 'Flores'],
  [2720, 1560, 150, 48, 'Timor'], [2660, 900, 55, 80, 'Halmahera'],
  [2760, 1080, 70, 42, 'Seram'], [2620, 1180, 48, 36, 'Buru'],
  [430, 1080, 55, 30, ''], [600, 1180, 48, 26, ''],
  [1520, 1010, 40, 24, ''], [3300, 420, 60, 30, ''],
];

export const CITIES = [
  { name: 'Medan', x: 445, y: 335 }, { name: 'Padang', x: 575, y: 565 },
  { name: 'Palembang', x: 905, y: 855 }, { name: 'Jakarta', x: 985, y: 1215 },
  { name: 'Bandung', x: 1145, y: 1275 }, { name: 'Semarang', x: 1460, y: 1215 },
  { name: 'Surabaya', x: 1865, y: 1245 }, { name: 'Denpasar', x: 2065, y: 1425 },
  { name: 'Pontianak', x: 1335, y: 625 }, { name: 'Balikpapan', x: 1885, y: 705 },
  { name: 'Banjarmasin', x: 1760, y: 875 }, { name: 'Makassar', x: 2265, y: 975 },
  { name: 'Manado', x: 2455, y: 475 }, { name: 'Jayapura', x: 3395, y: 685 },
  { name: 'Kupang', x: 2645, y: 1555 },
];
const ROADS = [
  ['Medan','Padang'], ['Padang','Palembang'], ['Jakarta','Bandung'],
  ['Bandung','Semarang'], ['Semarang','Surabaya'],
  ['Pontianak','Banjarmasin'], ['Banjarmasin','Balikpapan'],
  ['Makassar','Manado'],
];
const cityByName = Object.fromEntries(CITIES.map((c) => [c.name, c]));

function inPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export function isLand(x, y) {
  if (ISLANDS.some((i) => inPoly(x, y, i.pts))) return true;
  return ISLETS.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1);
}
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rp = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');

const TREES = (() => {
  const r = rng(20261225), out = [];
  for (let i = 0; i < 2600 && out.length < 650; i++) {
    const x = 80 + r() * (WORLD.w - 160), y = 80 + r() * (WORLD.h - 160);
    if (isLand(x, y) && !CITIES.some((c) => Math.hypot(c.x - x, c.y - y) < 120))
      out.push({ x, y, s: 0.7 + r() * 0.9, pine: r() < 0.16 });
  }
  return out;
})();

// Bangunan kota (blok-blok) + POI: polisi, RS, warung, bengkel, toko
const BUILDINGS = [], POIS = [];
{
  const roof = ['#b45309', '#9a3412', '#475569', '#0e7490', '#7c2d12', '#334155', '#a16207'];
  for (const c of CITIES) {
    const poi = (type, dx, dy, label, icon) => {
      let x = c.x + dx, y = c.y + dy;
      if (!isLand(x, y)) { x = c.x + dx * 0.45; y = c.y + dy * 0.45; }
      POIS.push({ type, x, y, city: c.name, label, icon });
    };
    poi('polisi', -150, -105, 'Kantor Polisi', '🚔');
    poi('rs', 150, -105, 'Rumah Sakit', '🏥');
    poi('warung', 120, 105, 'Warung Makan', '🍜');
    poi('bengkel', -120, 105, 'Bengkel + SPKLU', '🔧');
    poi('toko', 0, 160, 'Toko Serba Ada', '🛒');
  }
  for (const c of CITIES) {
    const r = rng(c.x * 7 + c.y * 13);
    for (let i = 0; i < 20; i++) {
      const gx = (i % 5 - 2) * 82 + (r() - 0.5) * 20;
      const gy = (Math.floor(i / 5) - 1.5) * 78 + (r() - 0.5) * 18;
      // Jaga alun-alun, jalan silang kota, dan area POI tetap bebas bangunan
      if (Math.hypot(gx, gy) < 138 || Math.abs(gx) < 34 || Math.abs(gy) < 34) continue;
      const x = c.x + gx, y = c.y + gy;
      if (!isLand(x, y)) continue;
      if (POIS.some((p) => Math.hypot(p.x - x, p.y - y) < 105)) continue;
      const bw = 40 + r() * 26, bh = 32 + r() * 22;
      const wins = Array.from({ length: 6 }, () => [r(), r(), r()]);
      BUILDINGS.push({ x, y, w: bw, h: bh, color: roof[Math.floor(r() * roof.length)], wins });
    }
  }
}

const VEHICLE_TYPES = {
  motor:  { label: 'Motor warga', top: 300, accel: 340, len: 52, wid: 22, ev: false },
  mobil:  { label: 'Mobil', top: 330, accel: 300, len: 66, wid: 34, ev: false },
  angkot: { label: 'Angkot', top: 250, accel: 230, len: 72, wid: 36, ev: false },
  bus:    { label: 'Bus kota', top: 235, accel: 190, len: 96, wid: 40, ev: false },
  truk:   { label: 'Truk barang', top: 225, accel: 180, len: 92, wid: 42, ev: false },
  polisi: { label: 'Mobil patroli', top: 365, accel: 380, len: 68, wid: 35, ev: false },
};
const VEH_COLORS = ['#e5e7eb', '#93c5fd', '#fca5a5', '#fde68a', '#86efac', '#f0abfc', '#fdba74', '#67e8f9'];
const PED_COLORS = ['#f59e0b', '#3b82f6', '#ef4444', '#10b981', '#8b5cf6', '#ec4899', '#f97316', '#14b8a6'];

function makePickups() {
  const r = rng(987654), out = [];
  const nearCity = (spread) => {
    const c = CITIES[Math.floor(r() * CITIES.length)];
    return { x: c.x + (r() - 0.5) * spread, y: c.y + (r() - 0.5) * spread };
  };
  const scatter = (type, n, spread) => {
    for (let i = 0, guard = 0; i < n && guard < n * 30; guard++) {
      const p = nearCity(spread);
      if (!isLand(p.x, p.y)) continue;
      if (out.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 90)) continue;
      out.push({ type, x: p.x, y: p.y, taken: false, respawn: 0 });
      i++;
    }
  };
  scatter('food', 26, 620); scatter('spklu', 18, 560);
  scatter('health', 14, 700); scatter('cash', 22, 760);
  out.push({ type: 'food', x: 1065, y: 1185, taken: false, respawn: 0 });
  out.push({ type: 'spklu', x: 925, y: 1300, taken: false, respawn: 0 });
  out.push({ type: 'health', x: 1090, y: 1305, taken: false, respawn: 0 });
  out.push({ type: 'cash', x: 900, y: 1150, taken: false, respawn: 0 });
  return out;
}

let vehId = 0;
function makeVehicle(type, x, y, angle, opts = {}) {
  return {
    id: ++vehId, type, x, y, angle, vx: 0, vy: 0, speed: 0,
    color: opts.color || VEH_COLORS[Math.floor(Math.random() * VEH_COLORS.length)],
    fuel: 55 + Math.random() * 45, health: 100,
    parked: !!opts.parked, driver: !!opts.driver,
    route: opts.route || null, t: opts.t || 0, dir: opts.dir || 1,
    routeSpeed: opts.routeSpeed || 0.022, honkAt: 0, smoke: 0,
  };
}

export function createSurvival(deps) {
  const { audio, showBanner, showPopup, toast, buzz, onGameOver } = deps;
  const S = {
    active: false, vehicle: null,
    player: { x: 985, y: 1245, angle: 0, moving: false, walkPhase: 0 },
    bike: { x: 1050, y: 1270, angle: 0 },
    riding: false, inVehicle: null, vel: { x: 0, y: 0 }, speedNow: 0,
    health: 100, armor: 0, hunger: 100, stamina: 100, battery: 100,
    money: 150000, wanted: 0, heat: 0, busted: 0, lastCrimeAt: -99,
    day: 1, hour: 7, elapsed: 0, distance: 0, score: 0,
    pickupsTaken: 0, missionsDone: 0, bustedCount: 0, wastedCount: 0,
    citiesVisited: new Set(['Jakarta']),
    pickups: [], creatures: [], rain: [], cars: [], vehicles: [], peds: [], police: [],
    mission: null, missionCooldown: 0, shopCooldown: 0, punchAt: -9, sprayAt: -9,
    rainOn: false, rainTimer: 40, sirenAt: 0,
    invuln: 0, warnAt: {}, touch: { up: false, down: false, left: false, right: false, sprint: false },
    high: Number(localStorage.getItem(HIGH_KEY) || 0),
    over: false,
  };

  function loadSave() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!s) return null;
      return s;
    } catch { return null; }
  }
  function saveProgress() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        money: Math.round(S.money), missionsDone: S.missionsDone,
        cities: [...S.citiesVisited], bestDays: Math.max(S.day, loadSave()?.bestDays || 1),
      }));
    } catch { /* abaikan */ }
  }

  function spawnWorld() {
    S.vehicles = []; S.peds = []; S.police = [];
    const r = rng(13579);
    // Kendaraan terparkir di kota-kota (bisa dimasuki semua)
    const types = ['mobil', 'angkot', 'motor', 'mobil', 'bus', 'truk', 'motor'];
    for (const c of CITIES) {
      const n = c.name === 'Jakarta' ? 6 : 3;
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2, d = 95 + r() * 130;
        const x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d;
        if (!isLand(x, y)) continue;
        S.vehicles.push(makeVehicle(types[Math.floor(r() * types.length)], x, y, r() * Math.PI * 2, { parked: true }));
      }
      // Pejalan kaki NPC di kota
      for (let i = 0; i < 5; i++) {
        const x = c.x + (r() - 0.5) * 300, y = c.y + (r() - 0.5) * 240;
        if (!isLand(x, y)) continue;
        S.peds.push({ x, y, home: c, angle: r() * Math.PI * 2, phase: r() * 9, color: PED_COLORS[Math.floor(r() * PED_COLORS.length)], flee: 0, dizzy: 0, wet: 0, tx: x, ty: y, wait: r() * 3 });
      }
    }
    // Lalu lintas bergerak di jalan antar-kota (ada sopirnya)
    S.cars = [];
    ROADS.forEach(([a, b], i) => {
      for (let k = 0; k < 2; k++) {
        const v = makeVehicle(['mobil', 'angkot', 'bus', 'truk', 'motor'][(i + k) % 5], 0, 0, 0, {
          driver: true, route: [cityByName[a], cityByName[b]],
          t: 0.15 + ((i * 0.29 + k * 0.45) % 0.7), dir: (i + k) % 2 ? -1 : 1,
          routeSpeed: 0.016 + ((i + k) % 3) * 0.005,
        });
        placeOnRoute(v);
        S.vehicles.push(v); S.cars.push(v);
      }
    });
  }
  function placeOnRoute(v) {
    const [a, b] = v.route;
    v.x = a.x + (b.x - a.x) * v.t; v.y = a.y + (b.y - a.y) * v.t;
    v.angle = Math.atan2((b.y - a.y) * v.dir, (b.x - a.x) * v.dir);
  }

  function reset(vehicle) {
    S.vehicle = vehicle;
    S.active = true; S.over = false; S.riding = false; S.inVehicle = null;
    S.player = { x: 985, y: 1245, angle: 0, moving: false, walkPhase: 0 };
    S.bike = { x: 1050, y: 1270, angle: 0 };
    S.vel = { x: 0, y: 0 }; S.speedNow = 0;
    S.health = 100; S.armor = 0; S.hunger = 100; S.stamina = 100; S.battery = 100;
    S.wanted = 0; S.heat = 0; S.busted = 0; S.lastCrimeAt = -99;
    S.day = 1; S.hour = 7; S.elapsed = 0; S.distance = 0; S.score = 0;
    S.pickupsTaken = 0; S.bustedCount = 0; S.wastedCount = 0;
    const save = loadSave();
    S.money = save?.money ?? 150000;
    S.missionsDone = save?.missionsDone ?? 0;
    S.citiesVisited = new Set(save?.cities?.length ? save.cities : ['Jakarta']);
    if (!S.citiesVisited.has('Jakarta')) S.citiesVisited.add('Jakarta');
    S.pickups = makePickups(); S.creatures = []; S.invuln = 0; S.warnAt = {};
    S.mission = null; S.missionCooldown = 0; S.shopCooldown = 0;
    S.rainOn = false; S.rainTimer = 50;
    const r = rng(4242);
    S.rain = [0, 1, 2].map(() => ({ x: 600 + r() * 2400, y: 400 + r() * 1100, r: 210 + r() * 130, vx: 14 + r() * 16, vy: 6 - r() * 12 }));
    spawnWorld();
    updateHud();
  }

  function nearestCity() {
    let best = null, bd = 1e9;
    for (const c of CITIES) { const d = dist(S.player, c); if (d < bd) { bd = d; best = c; } }
    return { city: best, d: bd };
  }
  function nearestPoi(type) {
    let best = null, bd = 1e9;
    for (const p of POIS) { if (p.type !== type) continue; const d = dist(S.player, p); if (d < bd) { bd = d; best = p; } }
    return best;
  }
  const arrowTo = (target) => {
    const arrows = ['➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️', '⬆️', '↗️'];
    const ang = Math.atan2(target.y - S.player.y, target.x - S.player.x);
    return arrows[Math.round(((ang * 180 / Math.PI) + 360) / 45) % 8];
  };
  function objective() {
    if (S.wanted > 0) return `⭐${'★'.repeat(S.wanted)} POLISI MENGEJAR! Kabur & sembunyi biar bintang turun`;
    if (S.mission?.stage === 'go') {
      const m = S.mission, target = m.checkpoints ? m.checkpoints[m.cp] : m.target;
      return `${m.icon} ${m.title}: ${arrowTo(target)} ${Math.round(dist(S.player, target) * 2)} m · ⏱️ ${Math.max(0, Math.ceil(m.timeLeft))} dtk · hadiah ${rp(m.reward)}`;
    }
    if (S.mission?.stage === 'offer')
      return `${S.mission.icon} Misi tersedia di ${S.mission.giverCity}: ${arrowTo(S.mission.giver)} ${Math.round(dist(S.player, S.mission.giver) * 2)} m — dekati penanda kuning`;
    const unvisited = CITIES.filter((c) => !S.citiesVisited.has(c.name));
    if (!unvisited.length) return '🏆 Semua kota dijelajahi! Ambil misi 📦🧍🏁 buat cari Rp.';
    let best = unvisited[0], bd = 1e9;
    for (const c of unvisited) { const d = dist(S.player, c); if (d < bd) { bd = d; best = c; } }
    return `${arrowTo(best)} Jelajah kota: ${best.name} (${Math.round(bd * 2)} m) · ${S.citiesVisited.size}/${CITIES.length} kota · misi 📦 di kota`;
  }

  // ---------- Wanted / polisi ----------
  function addHeat(amount, reason) {
    const before = S.wanted;
    S.heat = clamp(S.heat + amount, 0, 5.99);
    S.wanted = Math.floor(S.heat);
    S.lastCrimeAt = S.elapsed;
    if (S.wanted > before) {
      showPopup(`⭐ WANTED ${'★'.repeat(S.wanted)}${'☆'.repeat(5 - S.wanted)} — ${reason}`);
      audio.beep(1180, 0.14, 'square', 0.07);
      setTimeout(() => audio.beep(880, 0.16, 'square', 0.07), 130);
    } else if (reason) showPopup(reason);
  }
  function updatePolice(dt) {
    const wantCount = S.wanted === 0 ? 0 : Math.min(6, S.wanted + 1);
    while (S.police.length < wantCount) {
      const a = Math.random() * Math.PI * 2, d = 560 + Math.random() * 220;
      let x = clamp(S.player.x + Math.cos(a) * d, 40, WORLD.w - 40);
      let y = clamp(S.player.y + Math.sin(a) * d, 40, WORLD.h - 40);
      if (!isLand(x, y)) { const c = nearestCity().city; x = c.x + 140; y = c.y + 60; }
      const p = makeVehicle('polisi', x, y, Math.atan2(S.player.y - y, S.player.x - x), { color: '#f8fafc', driver: true });
      p.isPolice = true; p.ramAt = 0;
      S.police.push(p);
    }
    if (S.wanted === 0 && S.police.length) { S.police = []; S.busted = 0; }
    let nearest = 1e9;
    for (const p of S.police) {
      const d = dist(p, S.player); nearest = Math.min(nearest, d);
      const tx = S.player.x + S.vel.x * 0.35, ty = S.player.y + S.vel.y * 0.35;
      const desired = Math.atan2(ty - p.y, tx - p.x);
      let diff = desired - p.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.angle += clamp(diff, -2.6 * dt, 2.6 * dt);
      const top = VEHICLE_TYPES.polisi.top * (d < 130 ? 0.72 : 1);
      p.speed = clamp(p.speed + VEHICLE_TYPES.polisi.accel * dt, 0, top);
      p.x += Math.cos(p.angle) * p.speed * dt;
      p.y += Math.sin(p.angle) * p.speed * dt;
      p.vx = Math.cos(p.angle) * p.speed; p.vy = Math.sin(p.angle) * p.speed;
      if (!isLand(p.x, p.y)) { p.x -= Math.cos(p.angle) * p.speed * dt * 1.4; p.y -= Math.sin(p.angle) * p.speed * dt * 1.4; p.speed *= 0.5; }
      // Ramming / blocking
      if (d < 58 && S.elapsed - p.ramAt > 1.2) {
        p.ramAt = S.elapsed;
        S.vel.x *= 0.45; S.vel.y *= 0.45;
        if (S.inVehicle) S.inVehicle.health = clamp(S.inVehicle.health - 7, 0, 100);
        damage(3, '🚔 DISERUDUK PATROLI!');
        buzz([70, 40, 70]);
      }
    }
    // Sirene dua nada original
    if (S.police.length && nearest < 650 && S.elapsed - S.sirenAt > 0.85) {
      S.sirenAt = S.elapsed;
      audio.beep(950, 0.18, 'triangle', 0.035);
      setTimeout(() => audio.beep(700, 0.18, 'triangle', 0.035), 190);
    }
    // Busted meter: lambat + polisi dekat
    if (S.wanted > 0 && nearest < 150 && S.speedNow < 85) {
      S.busted = clamp(S.busted + dt * (nearest < 85 ? 30 : 17), 0, 100);
      if (S.busted >= 100) return busted();
    } else S.busted = clamp(S.busted - dt * 16, 0, 100);
    // Bintang turun kalau jauh dari polisi / sembunyi
    if (S.heat > 0 && nearest > 480 && S.elapsed - S.lastCrimeAt > 6) {
      const hiding = !S.riding && BUILDINGS.some((b) => dist(S.player, b) < 95);
      S.heat = clamp(S.heat - dt * (hiding ? 0.055 : 0.028), 0, 5.99);
      const w = Math.floor(S.heat);
      if (w < S.wanted) {
        S.wanted = w;
        showPopup(w === 0 ? '😌 Polisi kehilangan jejakmu. Aman!' : `⭐ Wanted turun: ${'★'.repeat(w)}${'☆'.repeat(5 - w)}`);
        if (w === 0) audio.bells([1319, 1760]);
      }
    }
  }
  function exitVehicle(silent = false) {
    const v = S.inVehicle;
    if (v) {
      v.parked = true; v.driver = false; v.route = null; v.vx = 0; v.vy = 0; v.speed = 0;
      S.player.x = v.x + Math.cos(v.angle + Math.PI / 2) * 44;
      S.player.y = v.y + Math.sin(v.angle + Math.PI / 2) * 44;
      S.inVehicle = null;
    }
    S.riding = false; S.vel = { x: 0, y: 0 };
    if (!silent) { showPopup('🚶 TURUN KENDARAAN'); audio.beep(520, 0.08, 'triangle', 0.06); }
  }
  function busted() {
    S.bustedCount += 1;
    const fine = Math.min(S.money, 25000 + S.wanted * 20000);
    S.money -= fine;
    exitVehicle(true);
    const poi = nearestPoi('polisi');
    S.player.x = poi.x + 40; S.player.y = poi.y + 55;
    S.heat = 0; S.wanted = 0; S.busted = 0; S.police = [];
    S.hour = (S.hour + 2) % 24;
    S.health = clamp(S.health, 35, 100);
    showBanner(`🚔 TERTANGKAP! Denda ${rp(fine)} — bebas di ${poi.label} ${poi.city}`);
    audio.crash(); buzz([90, 50, 90]);
    saveProgress();
  }
  function wasted(why) {
    S.wastedCount += 1;
    const cost = Math.min(S.money, Math.max(10000, Math.floor(S.money * 0.1)));
    S.money -= cost;
    exitVehicle(true);
    const poi = nearestPoi('rs');
    S.player.x = poi.x + 40; S.player.y = poi.y + 55;
    S.health = 70; S.hunger = Math.max(S.hunger, 50); S.armor = 0;
    S.heat = 0; S.wanted = 0; S.busted = 0; S.police = [];
    S.hour = (S.hour + 3) % 24;
    showBanner(`🏥 PINGSAN (${why}) — dirawat di RS ${poi.city}, biaya ${rp(cost)}`);
    audio.bells([880, 660, 523]); buzz([90, 50, 90]);
    saveProgress();
  }

  // ---------- Masuk/keluar kendaraan apa pun ----------
  function nearestVehicle(maxD = 92) {
    let best = null, bd = maxD;
    for (const v of S.vehicles) { const d = dist(S.player, v); if (d < bd) { bd = d; best = v; } }
    return best;
  }
  function toggleMount() {
    if (!S.active || S.over) return;
    if (S.inVehicle) { exitVehicle(); buzz(18); return; }
    if (S.riding) { // turun motor listrik sendiri
      S.riding = false; S.vel = { x: 0, y: 0 };
      S.player.x = S.bike.x + 26; S.player.y = S.bike.y + 10;
      showPopup('🚶 TURUN MOTOR'); audio.beep(520, 0.08, 'triangle', 0.06); buzz(18);
      return;
    }
    const v = nearestVehicle();
    const bikeD = dist(S.player, S.bike);
    if (v && (!bikeD || dist(S.player, v) < bikeD)) {
      const stolen = v.driver || v.parked;
      if (v.fuel <= 1) { toast(`⛽ ${VEHICLE_TYPES[v.type].label} ini kehabisan bahan bakar. Cari kendaraan lain.`); return; }
      if (v.driver) { // sopir kabur/marah
        S.peds.push({ x: v.x + 34, y: v.y + 20, home: nearestCity().city, angle: 0, phase: 0, color: '#111827', flee: 5, dizzy: 0, wet: 0, tx: v.x, ty: v.y, wait: 0, driver: true });
        showPopup('😱 Sopirnya kabur! "Woi, kendaraanku!"');
      }
      v.driver = false; v.parked = false; v.route = null;
      S.inVehicle = v; S.riding = true;
      S.player.x = v.x; S.player.y = v.y; S.player.angle = v.angle;
      S.vel = { x: v.vx || 0, y: v.vy || 0 };
      showPopup(`🚗 MASUK ${VEHICLE_TYPES[v.type].label.toUpperCase()}`);
      audio.horn(); buzz(22);
      if (stolen) addHeat(1, 'nyuri kendaraan warga');
      return;
    }
    if (bikeD < 92) {
      if (S.battery <= 1) { toast('🪫 Baterai motor habis! Cari SPKLU ⚡ / bengkel 🔧 terdekat.'); return; }
      S.riding = true;
      showPopup('🏍️⚡ NAIK MOTOR LISTRIK SENDIRI');
      audio.horn(); buzz(18);
      return;
    }
    toast('🚗 Dekati kendaraan apa pun (mobil/angkot/bus/truk/motor) lalu tekan E / tombol MASUK.');
  }
  function horn() {
    if (!S.active || S.over) return;
    audio.ensure?.(); audio.horn(); buzz(20);
    for (const p of S.peds) if (dist(S.player, p) < 170) p.flee = Math.max(p.flee, 1.6);
    for (const v of S.vehicles) if (v.driver && dist(S.player, v) < 190 && S.elapsed - v.honkAt > 4) {
      v.honkAt = S.elapsed; setTimeout(() => audio.horn(), 220);
    }
  }

  // ---------- Combat-lite kartun ----------
  function punch() {
    if (!S.active || S.over || S.riding || S.elapsed - S.punchAt < 0.42) return;
    S.punchAt = S.elapsed;
    audio.beep(150, 0.12, 'square', 0.1); buzz(30);
    let best = null, bd = 64;
    for (const p of S.peds) { const d = dist(S.player, p); if (d < bd) { bd = d; best = p; } }
    if (best) {
      best.dizzy = 2.4; best.flee = 4;
      best.x += Math.cos(S.player.angle) * 26; best.y += Math.sin(S.player.angle) * 26;
      showPopup('👊💫 Kena! Warga pusing lalu kabur');
      addHeat(0.6, 'mukulin warga');
      return;
    }
    const v = nearestVehicle(84);
    if (v) {
      v.health = clamp(v.health - 9, 0, 100);
      showPopup('👊💥 Kendaraan penyok!');
      addHeat(0.5, 'ngerusak kendaraan');
    } else showPopup('👊 Swing!');
  }
  function spray() {
    if (!S.active || S.over || S.riding || S.elapsed - S.sprayAt < 0.5) return;
    S.sprayAt = S.elapsed;
    audio.beep(1900, 0.16, 'sine', 0.05); buzz(16);
    let hit = 0;
    for (const p of S.peds) {
      const d = dist(S.player, p);
      const ang = Math.abs(Math.atan2(p.y - S.player.y, p.x - S.player.x) - S.player.angle);
      if (d < 165 && (ang < 0.55 || ang > Math.PI * 2 - 0.55)) { p.wet = 4; p.flee = 3.5; hit++; }
    }
    showPopup(hit ? `💦 Semprotan air kena ${hit} warga — basah kuyup, kabur!` : '💦 Semprot air!');
    if (hit) addHeat(0.35, 'nyemprot warga');
  }

  // ---------- Misi ----------
  const MISSION_KINDS = [
    { kind: 'paket', icon: '📦', title: 'Antar Paket Kilat', verb: 'Antar paket ke' },
    { kind: 'penumpang', icon: '🧍', title: 'Antar Penumpang', verb: 'Antar penumpang ke' },
    { kind: 'balapan', icon: '🏁', title: 'Balapan Checkpoint', verb: 'Lewati checkpoint' },
    { kind: 'barang', icon: '🛍️', title: 'Ambil Barang Titipan', verb: 'Ambil barang di' },
  ];
  function offerMission() {
    const { city } = nearestCity();
    const def = MISSION_KINDS[S.missionsDone % MISSION_KINDS.length];
    const others = CITIES.filter((c) => c.name !== city.name && dist(c, city) > 260 && dist(c, city) < 1500);
    const targetCity = others[Math.floor(Math.random() * others.length)] || CITIES[3];
    const giver = { x: city.x + 72, y: city.y - 58 };
    if (!isLand(giver.x, giver.y)) { giver.x = city.x; giver.y = city.y; }
    const target = { x: targetCity.x + (Math.random() - 0.5) * 90, y: targetCity.y + (Math.random() - 0.5) * 70 };
    const d = dist(giver, target);
    S.mission = {
      ...def, stage: 'offer', giver, giverCity: city.name, target, targetCity: targetCity.name,
      reward: Math.round((45000 + d * 95) / 500) * 500,
      timeLeft: 0, timeLimit: Math.round(d / 52 + 55), cp: 0,
      checkpoints: def.kind === 'balapan' ? [0.33, 0.66, 1].map((f) => ({
        x: giver.x + (target.x - giver.x) * f, y: giver.y + (target.y - giver.y) * f,
      })) : null,
    };
  }
  function updateMission(dt) {
    if (!S.mission) {
      S.missionCooldown -= dt;
      if (S.missionCooldown <= 0) offerMission();
      return;
    }
    const m = S.mission;
    if (m.stage === 'offer') {
      if (dist(S.player, m.giver) < 62) {
        if (m.kind === 'penumpang' && !S.riding) {
          warn('missionveh', '🧍 Penumpang butuh kendaraan — masuk mobil/motor dulu (E)!');
          return;
        }
        m.stage = 'go'; m.timeLeft = m.timeLimit;
        showBanner(`${m.icon} MISI: ${m.title} — ${m.verb} ${m.targetCity}! Hadiah ${rp(m.reward)}`);
        audio.bells([1047, 1319, 1568]);
      }
      return;
    }
    m.timeLeft -= dt;
    if (m.timeLeft <= 0) {
      showBanner(`⏱️ Misi ${m.title} gagal — waktu habis.`);
      audio.beep(392, 0.3, 'triangle', 0.08);
      S.mission = null; S.missionCooldown = 12;
      return;
    }
    const target = m.checkpoints ? m.checkpoints[m.cp] : m.target;
    if (dist(S.player, target) < 78) {
      if (m.checkpoints && m.cp < m.checkpoints.length - 1) {
        m.cp += 1; m.timeLeft += 22;
        showPopup(`🏁 Checkpoint ${m.cp}/${m.checkpoints.length} — lanjut! +22 dtk`);
        audio.bells([1319, 1760]);
        return;
      }
      const bonus = Math.round(m.timeLeft * 350 / 500) * 500;
      const total = m.reward + bonus;
      S.money += total; S.missionsDone += 1;
      showBanner(`🎉 MISI SELESAI! ${m.title} +${rp(total)} (bonus cepat ${rp(bonus)})`);
      audio.bells([1047, 1319, 1568, 2093, 2637]); // jingle original
      buzz([40, 40, 80]);
      S.mission = null; S.missionCooldown = 14;
      saveProgress();
    }
  }

  // ---------- Toko / layanan ----------
  function updateShops(dt) {
    S.shopCooldown = Math.max(0, S.shopCooldown - dt);
    if (S.shopCooldown > 0) return;
    for (const p of POIS) {
      if (dist(S.player, p) > 68) continue;
      if (p.type === 'warung' && S.hunger < 72) {
        if (S.money >= 15000) {
          S.money -= 15000; S.hunger = clamp(S.hunger + 62, 0, 100); S.health = clamp(S.health + 8, 0, 100);
          showPopup(`🍜 Makan di warung ${p.city} −${rp(15000)} · lapar pulih`);
          audio.pickup();
        } else warn('nomoney', `💸 Uang kurang buat makan (${rp(15000)}). Ambil misi 📦!`);
        S.shopCooldown = 4; saveProgress(); return;
      }
      if (p.type === 'bengkel' && (S.battery < 78 || (S.inVehicle && (S.inVehicle.health < 82 || S.inVehicle.fuel < 70)))) {
        if (S.money >= 25000) {
          S.money -= 25000; S.battery = 100;
          if (S.inVehicle) { S.inVehicle.health = 100; S.inVehicle.fuel = 100; }
          showPopup(`🔧 Servis + cas/isi penuh di ${p.city} −${rp(25000)}`);
          audio.pickup();
        } else warn('nomoney', `💸 Uang kurang buat bengkel (${rp(25000)}).`);
        S.shopCooldown = 4; saveProgress(); return;
      }
      if (p.type === 'toko' && (S.armor < 60 || S.stamina < 45)) {
        if (S.armor < 60 && S.money >= 50000) {
          S.money -= 50000; S.armor = 100;
          showPopup(`🛡️ Beli rompi pelindung −${rp(50000)} · armor penuh`);
          audio.pickup();
        } else if (S.stamina < 45 && S.money >= 10000) {
          S.money -= 10000; S.stamina = 100; S.hunger = clamp(S.hunger + 10, 0, 100);
          showPopup(`🥤 Minuman stamina −${rp(10000)}`);
          audio.pickup();
        } else warn('nomoney', '💸 Uang kurang buat belanja di toko.');
        S.shopCooldown = 4; saveProgress(); return;
      }
    }
  }

  function warn(key, text) {
    if (S.elapsed - (S.warnAt[key] || -99) < 25) return;
    S.warnAt[key] = S.elapsed;
    showPopup(text);
  }
  function damage(amount, why) {
    if (S.invuln > 0 || S.over) return;
    let left = amount;
    if (S.armor > 0) {
      const absorbed = Math.min(S.armor, amount * 0.65);
      S.armor = clamp(S.armor - absorbed, 0, 100);
      left = amount - absorbed;
    }
    S.health = clamp(S.health - left, 0, 100);
    S.invuln = 1.1;
    showPopup(why);
    audio.crash(); buzz([60, 40, 60]);
    if (S.health <= 0) wasted(why.replace(/^[^\w]+/, '').trim() || 'cedera');
  }
  function finish(title = '🏁 Survival selesai') {
    if (S.over) return;
    S.over = true;
    S.score = computeScore();
    const isHigh = S.score > S.high;
    if (isHigh) { S.high = S.score; localStorage.setItem(HIGH_KEY, String(S.score)); }
    audio.setSpeed(0, false);
    saveProgress();
    onGameOver({
      title,
      text: `Kamu bertahan ${S.day} hari di open map Indonesia, menjelajahi ${S.citiesVisited.size} dari ${CITIES.length} kota, menyelesaikan ${S.missionsDone} misi, sisa uang ${rp(S.money)}.` + (isHigh ? ' Skor survival tertinggi baru! 🎉' : ''),
      score: S.score,
      distance: Math.round(S.distance),
      checkpoint: `Survival Hari ${S.day} · ${S.citiesVisited.size} kota · ${S.missionsDone} misi`,
      motor: S.vehicle.name,
      stats: [
        [S.score.toLocaleString('id-ID'), 'SKOR SURVIVAL'],
        [`Hari ${S.day}`, 'BERTAHAN'],
        [`${S.citiesVisited.size}/${CITIES.length}`, 'KOTA DIJELAJAHI'],
        [S.missionsDone, 'MISI SELESAI'],
        [rp(S.money), 'SISA UANG'],
        [`${S.bustedCount}× / ${S.wastedCount}×`, 'TERTANGKAP / PINGSAN'],
      ],
    });
  }
  function computeScore() {
    return Math.floor((S.day - 1) * 1500 + S.distance / 8 + S.pickupsTaken * 75
      + (S.citiesVisited.size - 1) * 500 + S.missionsDone * 400 + S.money / 1000);
  }

  // ---------- Update utama ----------
  function update(dt, input) {
    if (!S.active || S.over) return;
    S.elapsed += dt;
    const prevHour = S.hour;
    S.hour += dt * (24 / 180);
    if (S.hour >= 24) { S.hour -= 24; S.day += 1; showBanner(`🌅 Hari ${S.day} — masih bertahan!`); audio.bells([1319, 1760, 2093]); saveProgress(); }
    const night = S.hour >= 18.5 || S.hour < 5.5;
    if (prevHour < 18.5 && S.hour >= 18.5) showBanner('🌙 Malam tiba — hati-hati hewan liar!');
    if (prevHour < 5.5 && S.hour >= 5.5 && S.day > 1) showBanner('☀️ Pagi! Hewan liar pergi.');

    // Hujan sesekali (global)
    S.rainTimer -= dt;
    if (S.rainTimer <= 0) {
      S.rainOn = !S.rainOn;
      S.rainTimer = S.rainOn ? 26 + Math.random() * 20 : 55 + Math.random() * 70;
      if (S.rainOn) showPopup('🌧️ Hujan turun — jalanan licin!');
    }

    const k = input.keys, t = S.touch;
    let mx = ((k.ArrowRight || k.KeyD || t.right) ? 1 : 0) - ((k.ArrowLeft || k.KeyA || t.left) ? 1 : 0);
    let my = ((k.ArrowDown || k.KeyS || t.down) ? 1 : 0) - ((k.ArrowUp || k.KeyW || t.up) ? 1 : 0);
    const mag = Math.hypot(mx, my);
    if (mag > 0) { mx /= mag; my /= mag; }
    const inWater = !isLand(S.player.x, S.player.y);
    const sprintKey = k.ShiftLeft || k.ShiftRight || t.sprint;
    const prevX = S.player.x, prevY = S.player.y;

    if (S.riding) {
      // Fisika berkendara: akselerasi + momentum (licin saat hujan)
      const spec = S.inVehicle ? VEHICLE_TYPES[S.inVehicle.type] : null;
      let top = spec ? spec.top : 205 + S.vehicle.stats.top * 16;
      let accel = spec ? spec.accel : 380;
      if (S.inVehicle && S.inVehicle.fuel <= 0) top = 45;
      if (!S.inVehicle && S.battery <= 0) top = 45;
      if (S.inVehicle && S.inVehicle.health < 25) top *= 0.55;
      const grip = S.rainOn ? 1.5 : 3.2;
      const tx = mx * top, ty = my * top;
      const blend = clamp(dt * (mag > 0 ? Math.max(2.6, accel / Math.max(top, 1) * 3.4) : grip), 0, 1);
      S.vel.x += (tx - S.vel.x) * blend;
      S.vel.y += (ty - S.vel.y) * blend;
      let nx = clamp(S.player.x + S.vel.x * dt, 30, WORLD.w - 30);
      let ny = clamp(S.player.y + S.vel.y * dt, 30, WORLD.h - 30);
      if (!isLand(nx, ny)) {
        warn('water', '🌊 Kendaraan nggak bisa nyeberang laut — turun dulu (E) lalu berenang!');
        nx = S.player.x; ny = S.player.y; S.vel.x *= 0.3; S.vel.y *= 0.3;
      }
      S.player.x = nx; S.player.y = ny;
      S.speedNow = Math.hypot(S.vel.x, S.vel.y);
      if (S.speedNow > 12) S.player.angle = Math.atan2(S.vel.y, S.vel.x);
      S.player.moving = S.speedNow > 18;
      S.player.walkPhase += dt * 2;
      if (S.inVehicle) {
        const v = S.inVehicle;
        v.x = nx; v.y = ny; v.angle = S.player.angle; v.vx = S.vel.x; v.vy = S.vel.y; v.speed = S.speedNow;
        if (S.speedNow > 20) v.fuel = clamp(v.fuel - dt * (1.5 + S.speedNow / 160), 0, 100);
        v.smoke = v.health < 45 ? Math.min(1, v.smoke + dt) : Math.max(0, v.smoke - dt);
        if (v.health <= 0) {
          showPopup('💥🔥 Kendaraan rusak total — ditinggal!');
          audio.crash(); exitVehicle(true);
          S.vehicles = S.vehicles.filter((x) => x !== v);
        }
      } else {
        S.bike.x = nx; S.bike.y = ny; S.bike.angle = S.player.angle;
      }
    } else {
      const speed = inWater ? 58 : sprintKey && S.stamina > 1 ? 198 : 132;
      S.speedNow = mag > 0 ? speed : 0;
      S.vel = { x: mx * speed, y: my * speed };
      S.player.moving = mag > 0;
      if (mag > 0) {
        S.player.x = clamp(S.player.x + mx * speed * dt, 30, WORLD.w - 30);
        S.player.y = clamp(S.player.y + my * speed * dt, 30, WORLD.h - 30);
        S.player.angle = Math.atan2(my, mx);
        S.player.walkPhase += dt * (speed / 14);
      }
    }
    S.distance += Math.hypot(S.player.x - prevX, S.player.y - prevY) * 2;
    audio.setSpeed(S.riding && S.speedNow > 15 ? 30 + S.speedNow / 4 : 0, S.riding && S.speedNow > 15);

    // Tabrakan bangunan
    for (const b of BUILDINGS) {
      if (Math.abs(b.x - S.player.x) > 90 || Math.abs(b.y - S.player.y) > 90) continue;
      const hw = b.w / 2 + (S.riding ? 20 : 13), hh = b.h / 2 + (S.riding ? 20 : 13);
      const dx = S.player.x - b.x, dy = S.player.y - b.y;
      if (Math.abs(dx) < hw && Math.abs(dy) < hh) {
        const impact = S.speedNow;
        if (hw - Math.abs(dx) < hh - Math.abs(dy)) S.player.x = b.x + Math.sign(dx || 1) * hw;
        else S.player.y = b.y + Math.sign(dy || 1) * hh;
        if (S.riding && impact > 150) {
          S.vel.x *= 0.25; S.vel.y *= 0.25;
          if (S.inVehicle) S.inVehicle.health = clamp(S.inVehicle.health - 12, 0, 100);
          damage(6, '🧱 NABRAK BANGUNAN!');
          addHeat(0.5, 'nabrak properti warga');
        } else { S.vel.x *= 0.4; S.vel.y *= 0.4; }
        if (S.inVehicle) { S.inVehicle.x = S.player.x; S.inVehicle.y = S.player.y; }
        if (S.riding && !S.inVehicle) { S.bike.x = S.player.x; S.bike.y = S.player.y; }
      }
    }

    // Kebutuhan survival
    const moving = S.speedNow > 15;
    S.hunger = clamp(S.hunger - dt * (moving ? (S.riding ? 0.3 : sprintKey ? 0.62 : 0.45) : 0.22), 0, 100);
    if (!S.riding && sprintKey && moving && !inWater) S.stamina = clamp(S.stamina - dt * 17, 0, 100);
    else if (inWater && moving) S.stamina = clamp(S.stamina - dt * 9, 0, 100);
    else S.stamina = clamp(S.stamina + dt * (S.hunger > 25 ? 11 : 5), 0, 100);
    if (S.riding && !S.inVehicle && moving) {
      S.battery = clamp(S.battery - dt * (2.6 - S.vehicle.stats.battery * 0.16), 0, 100);
      if (S.battery <= 0) warn('batt0', '🪫 BATERAI HABIS — cari SPKLU ⚡ / bengkel 🔧');
      else if (S.battery < 20) warn('batt', '🪫 Baterai motor menipis!');
    }
    if (S.hunger <= 0) {
      S.health = clamp(S.health - dt * 2.4, 0, 100);
      warn('starve', '🍜 KELAPARAN! Cari warung 🍜');
      if (S.health <= 0) return wasted('kelaparan');
    } else if (S.hunger < 25) warn('hungry', '🍜 Perut keroncongan… cari warung');
    else if (S.hunger > 70 && S.health < 100) S.health = clamp(S.health + dt * 0.7, 0, 100);
    if (inWater && !S.riding && S.stamina <= 0) {
      S.health = clamp(S.health - dt * 3, 0, 100);
      warn('drown', '🌊 Kelelahan berenang! Ke darat!');
      if (S.health <= 0) return wasted('kelelahan berenang');
    }
    S.invuln = Math.max(0, S.invuln - dt);

    // Pickup
    for (const p of S.pickups) {
      if (p.taken) { p.respawn -= dt; if (p.respawn <= 0) p.taken = false; continue; }
      if (dist(S.player, p) < 48) {
        p.taken = true; p.respawn = 50; S.pickupsTaken += 1;
        if (p.type === 'food') { S.hunger = clamp(S.hunger + 48, 0, 100); S.health = clamp(S.health + 6, 0, 100); showPopup('🍜 MAKAN DI WARUNG +48'); }
        if (p.type === 'spklu') { S.battery = clamp(S.battery + 65, 0, 100); showPopup('⚡ NGECAS DI SPKLU +65%'); }
        if (p.type === 'health') { S.health = clamp(S.health + 38, 0, 100); showPopup('✚ P3K +38 NYAWA'); }
        if (p.type === 'cash') { const amt = 20000 + Math.floor(Math.random() * 40000); S.money += amt; showPopup(`💸 NEMU UANG +${rp(amt)}`); saveProgress(); }
        audio.pickup(); buzz(20);
      }
    }

    // Kota
    for (const c of CITIES) {
      if (!S.citiesVisited.has(c.name) && dist(S.player, c) < 95) {
        S.citiesVisited.add(c.name);
        S.hunger = clamp(S.hunger + 15, 0, 100);
        S.health = clamp(S.health + 10, 0, 100);
        showBanner(`📍 Sampai di ${c.name}! +500 · ${S.citiesVisited.size}/${CITIES.length} kota`);
        audio.bells(); saveProgress();
      }
    }

    // Badai bergerak
    for (const z of S.rain) {
      z.x += z.vx * dt; z.y += z.vy * dt;
      if (z.x - z.r > WORLD.w) z.x = -z.r;
      if (z.y < 60 || z.y > WORLD.h - 60) z.vy *= -1;
      if (dist(S.player, z) < z.r) {
        S.stamina = clamp(S.stamina - dt * 6, 0, 100);
        S.health = clamp(S.health - dt * 0.9, 0, 100);
        warn('rain', '⛈️ Badai! Stamina & nyawa terkuras');
        if (S.health <= 0) return wasted('diterjang badai');
      }
    }

    // Lalu lintas AI + kendaraan lain
    for (const v of S.vehicles) {
      if (v === S.inVehicle) continue;
      if (v.route && v.driver) {
        v.t += v.dir * v.routeSpeed * dt * (dist(S.player, v) < 130 && S.riding ? 0.35 : 1);
        if (v.t > 1) { v.t = 1; v.dir = -1; }
        if (v.t < 0) { v.t = 0; v.dir = 1; }
        placeOnRoute(v);
        v.speed = 130;
      }
      const d = dist(S.player, v);
      if (d < 52 && S.riding && S.speedNow > 90) {
        // Pemain nabrak kendaraan
        S.vel.x *= 0.35; S.vel.y *= 0.35;
        v.health = clamp(v.health - 14, 0, 100);
        if (S.inVehicle) S.inVehicle.health = clamp(S.inVehicle.health - 10, 0, 100);
        damage(5, `💥 NABRAK ${VEHICLE_TYPES[v.type].label.toUpperCase()}!`);
        addHeat(0.7, 'tabrak lari');
        const push = Math.atan2(S.player.y - v.y, S.player.x - v.x);
        S.player.x += Math.cos(push) * 30; S.player.y += Math.sin(push) * 30;
        if (S.inVehicle) { S.inVehicle.x = S.player.x; S.inVehicle.y = S.player.y; }
      } else if (d < 34 && v.route && v.driver && !S.riding) {
        const push = Math.atan2(S.player.y - v.y, S.player.x - v.x);
        S.player.x += Math.cos(push) * 38; S.player.y += Math.sin(push) * 38;
        damage(9, '🚗 KESENGGOL LALU LINTAS! -9');
      }
    }

    // NPC pejalan kaki
    for (const p of S.peds) {
      const d = dist(S.player, p);
      if (d > 1400) continue;
      p.dizzy = Math.max(0, p.dizzy - dt); p.wet = Math.max(0, p.wet - dt);
      p.flee = Math.max(0, p.flee - dt);
      if (S.riding && S.speedNow > 120 && d < 150) p.flee = Math.max(p.flee, 1.2);
      if (p.dizzy > 0) continue;
      let tx, ty, sp;
      if (p.flee > 0) {
        const a = Math.atan2(p.y - S.player.y, p.x - S.player.x);
        tx = p.x + Math.cos(a) * 200; ty = p.y + Math.sin(a) * 200; sp = 165;
      } else {
        p.wait -= dt;
        if (p.wait <= 0 || Math.hypot(p.tx - p.x, p.ty - p.y) < 18) {
          p.tx = p.home.x + (Math.random() - 0.5) * 340;
          p.ty = p.home.y + (Math.random() - 0.5) * 260;
          p.wait = 2 + Math.random() * 4;
        }
        tx = p.tx; ty = p.ty; sp = 52;
      }
      const dd = Math.hypot(tx - p.x, ty - p.y) || 1;
      const nx = p.x + ((tx - p.x) / dd) * sp * dt;
      const ny = p.y + ((ty - p.y) / dd) * sp * dt;
      if (isLand(nx, ny)) { p.x = nx; p.y = ny; p.angle = Math.atan2(ty - p.y, tx - p.x); }
      p.phase += dt * (sp / 12);
      // Tertabrak pemain
      if (d < 40 && S.riding && S.speedNow > 85) {
        p.dizzy = 3; p.flee = 4;
        p.x += Math.cos(S.player.angle) * 44; p.y += Math.sin(S.player.angle) * 44;
        showPopup('😵 Warga kesenggol kendaraanmu!');
        addHeat(1, 'nabrak pejalan kaki');
        S.vel.x *= 0.6; S.vel.y *= 0.6;
      } else if (d < 30 && !S.riding) {
        p.x += (p.x - S.player.x) * dt * 3; p.y += (p.y - S.player.y) * dt * 3;
      }
    }

    // Hewan liar malam
    if (night && S.creatures.length < 6 && Math.random() < dt * 0.35) {
      const a = Math.random() * Math.PI * 2, d = 520 + Math.random() * 220;
      const cx = clamp(S.player.x + Math.cos(a) * d, 40, WORLD.w - 40);
      const cy = clamp(S.player.y + Math.sin(a) * d, 40, WORLD.h - 40);
      if (isLand(cx, cy)) S.creatures.push({ x: cx, y: cy, phase: Math.random() * 9 });
    }
    if (!night) S.creatures = [];
    for (const cr of S.creatures) {
      const d = dist(S.player, cr) || 1;
      const cs = S.riding ? 118 : 96;
      cr.x += ((S.player.x - cr.x) / d) * cs * dt;
      cr.y += ((S.player.y - cr.y) / d) * cs * dt;
      cr.phase += dt * 7;
      if (d < 40) damage(9, '🐗 DISERANG HEWAN LIAR! -9');
    }
    S.creatures = S.creatures.filter((c) => dist(S.player, c) < 1300);

    updateMission(dt);
    updateShops(dt);
    updatePolice(dt);
    S.score = computeScore();
    updateHud(night);
  }

  // ---------- HUD + radar ----------
  const $ = (id) => document.getElementById(id);
  function bar(id, val) {
    const el = $(id); if (!el) return;
    el.style.width = `${clamp(val, 0, 100)}%`;
    el.classList.toggle('low', val < 25);
  }
  function updateHud(night = S.hour >= 18.5 || S.hour < 5.5) {
    if (!$('survivalHud')) return;
    bar('svHealthFill', S.health); bar('svHungerFill', S.hunger);
    bar('svStaminaFill', S.stamina);
    bar('svBatteryFill', S.inVehicle ? S.inVehicle.fuel : S.battery);
    bar('svArmorFill', S.armor);
    const hh = Math.floor(S.hour), mm = Math.floor((S.hour - hh) * 60);
    $('svDay').textContent = `${night ? '🌙' : '☀️'} Hari ${S.day} · ${String(hh).padStart(2, '0')}.${String(mm).padStart(2, '0')}${S.rainOn ? ' 🌧️' : ''}`;
    $('svScore').textContent = S.score.toLocaleString('id-ID');
    if ($('svMoney')) $('svMoney').textContent = rp(S.money);
    if ($('svWanted')) {
      $('svWanted').textContent = S.wanted > 0 ? '★'.repeat(S.wanted) + '☆'.repeat(5 - S.wanted) : '';
      $('svWanted').classList.toggle('hot', S.wanted >= 3);
    }
    if ($('svBustedWrap')) {
      $('svBustedWrap').hidden = S.busted <= 1;
      bar('svBustedFill', S.busted);
    }
    if ($('svVehicle')) {
      $('svVehicle').textContent = S.inVehicle
        ? `🚗 ${VEHICLE_TYPES[S.inVehicle.type].label} · ${Math.round(S.speedNow / 3.2)} km/j · bodi ${Math.round(S.inVehicle.health)}% · ⛽ ${Math.round(S.inVehicle.fuel)}%`
        : S.riding ? `🏍️⚡ ${S.vehicle.name} · ${Math.round(S.speedNow / 3.2)} km/j · baterai ${Math.round(S.battery)}%` : '';
    }
    const enterBtn = $('svMount');
    if (enterBtn) {
      const near = !S.riding && (nearestVehicle() || dist(S.player, S.bike) < 92);
      enterBtn.querySelector('.pad-text').textContent = S.riding ? 'KELUAR' : near ? 'MASUK' : 'MOTOR';
      enterBtn.classList.toggle('ready', !!near || S.riding);
    }
    const { city, d } = nearestCity();
    $('svPlace').textContent = isLand(S.player.x, S.player.y)
      ? `📍 Dekat ${city.name} (${Math.round(d * 2)} m)${S.inVehicle ? ' · 🚗 berkendara' : S.riding ? ' · 🏍️ naik motor' : ' · 🚶 jalan kaki'}`
      : '🌊 Berenang di laut — stamina terkuras!';
    $('svObjective').textContent = objective();
    if (S.elapsed - (S.radarAt || 0) > 0.12) { S.radarAt = S.elapsed; drawRadar(); }
  }
  function drawRadar() {
    const mm = $('svMinimap'); if (!mm) return;
    const c = mm.getContext('2d'), W = mm.width, H = mm.height;
    const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 3;
    const range = 780; // radius dunia yang terlihat di radar
    const scale = R / range;
    const toRadar = (x, y) => [cx + (x - S.player.x) * scale, cy + (y - S.player.y) * scale];
    c.clearRect(0, 0, W, H);
    c.save();
    c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip();
    c.fillStyle = '#0b3b66'; c.fillRect(0, 0, W, H);
    // Daratan
    c.fillStyle = '#2f9e5f';
    for (const isl of ISLANDS) {
      c.beginPath();
      isl.pts.forEach(([x, y], i) => { const [rx, ry] = toRadar(x, y); i ? c.lineTo(rx, ry) : c.moveTo(rx, ry); });
      c.closePath(); c.fill();
    }
    for (const [ix, iy, irx, iry] of ISLETS) {
      const [rx, ry] = toRadar(ix, iy);
      c.beginPath(); c.ellipse(rx, ry, Math.max(2, irx * scale), Math.max(2, iry * scale), 0, 0, 7); c.fill();
    }
    // Jalan
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2;
    for (const [a, b] of ROADS) {
      const [ax, ay] = toRadar(cityByName[a].x, cityByName[a].y);
      const [bx, by] = toRadar(cityByName[b].x, cityByName[b].y);
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    }
    const blip = (x, y, color, r = 3.4) => {
      let [rx, ry] = toRadar(x, y);
      const dd = Math.hypot(rx - cx, ry - cy);
      if (dd > R - 7) { rx = cx + (rx - cx) / dd * (R - 7); ry = cy + (ry - cy) / dd * (R - 7); }
      c.fillStyle = color; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 1;
      c.beginPath(); c.arc(rx, ry, r, 0, 7); c.fill(); c.stroke();
    };
    for (const city of CITIES) blip(city.x, city.y, S.citiesVisited.has(city.name) ? '#ffd32a' : '#fff', 2.6);
    for (const p of POIS) {
      if (dist(S.player, p) > range) continue;
      blip(p.x, p.y, p.type === 'rs' ? '#fb7185' : p.type === 'polisi' ? '#60a5fa' : p.type === 'warung' ? '#f97316' : p.type === 'bengkel' ? '#b6ff3c' : '#e879f9', 3);
    }
    if (!S.riding) blip(S.bike.x, S.bike.y, '#54a0ff', 3.6);
    if (S.mission) {
      const m = S.mission;
      const target = m.stage === 'offer' ? m.giver : (m.checkpoints ? m.checkpoints[m.cp] : m.target);
      blip(target.x, target.y, '#facc15', 5);
    }
    const flash = Math.floor(S.elapsed * 3) % 2 === 0;
    for (const p of S.police) blip(p.x, p.y, flash ? '#3b82f6' : '#ef4444', 4.2);
    c.restore();
    // Bingkai + utara + panah pemain
    c.strokeStyle = 'rgba(245,179,1,.9)'; c.lineWidth = 3;
    c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
    c.fillStyle = '#fff'; c.font = '900 13px system-ui'; c.textAlign = 'center';
    c.fillText('N', cx, cy - R + 15);
    c.save(); c.translate(cx, cy); c.rotate(S.player.angle);
    c.fillStyle = '#ff4757'; c.strokeStyle = '#fff'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(9, 0); c.lineTo(-6, -6); c.lineTo(-3, 0); c.lineTo(-6, 6); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }

  // ---------- Render dunia ----------
  function draw(ctx, canvas, time) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = canvas.width / dpr, vh = canvas.height / dpr;
    const zoom = vw < vh ? clamp(vh / 980, 0.62, 1.05) : clamp(Math.min(vw / 1150, vh / 620), 0.62, 1.1);
    const camX = clamp(S.player.x - vw / zoom / 2, 0, Math.max(0, WORLD.w - vw / zoom));
    const camY = clamp(S.player.y - vh / zoom / 2, 0, Math.max(0, WORLD.h - vh / zoom));
    const night = S.hour >= 18.5 || S.hour < 5.5;
    const inView = (x, y, m = 90) => x > camX - m && x < camX + vw / zoom + m && y > camY - m && y < camY + vh / zoom + m;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sea = ctx.createLinearGradient(0, 0, 0, vh);
    sea.addColorStop(0, '#0e5a8a'); sea.addColorStop(1, '#083a63');
    ctx.fillStyle = sea; ctx.fillRect(0, 0, vw, vh);
    ctx.save();
    ctx.scale(zoom, zoom); ctx.translate(-camX, -camY);
    ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 3;
    const wr = rng(777);
    for (let i = 0; i < 90; i++) {
      const x = wr() * WORLD.w, y = wr() * WORLD.h;
      if (!inView(x, y) || isLand(x, y)) continue;
      ctx.beginPath(); ctx.arc(x, y, 16 + (i % 4) * 6, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    }
    for (const isl of ISLANDS) {
      ctx.beginPath();
      isl.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath();
      ctx.fillStyle = isl.color; ctx.fill();
      ctx.lineWidth = 16; ctx.strokeStyle = '#e8d28a'; ctx.stroke();
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,58,99,.55)'; ctx.stroke();
    }
    for (const [cx2, cy2, rx, ry, name] of ISLETS) {
      ctx.beginPath(); ctx.ellipse(cx2, cy2, rx, ry, 0, 0, 7);
      ctx.fillStyle = '#35b06a'; ctx.fill();
      ctx.lineWidth = 10; ctx.strokeStyle = '#e8d28a'; ctx.stroke();
      if (name && inView(cx2, cy2, 200)) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '700 21px system-ui'; ctx.textAlign = 'center'; ctx.fillText(name, cx2, cy2 - ry - 10); }
    }
    ctx.textAlign = 'center';
    const labels = [['SUMATRA', 620, 600, -0.7], ['KALIMANTAN', 1630, 610, 0], ['SULAWESI', 2330, 720, 0], ['JAWA', 1430, 1470, 0], ['PAPUA', 3120, 800, 0]];
    for (const [name, x, y, rot] of labels) {
      if (!inView(x, y, 320)) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.font = '1000 44px system-ui'; ctx.fillStyle = 'rgba(255,255,255,.34)';
      ctx.fillText(name, 0, 0); ctx.restore();
    }
    // Jalan antar-kota + jalan kota
    ctx.lineCap = 'round';
    for (const [a, b] of ROADS) {
      const A = cityByName[a], B = cityByName[b];
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y);
      ctx.lineWidth = 19; ctx.strokeStyle = '#5b6472'; ctx.stroke();
      ctx.lineWidth = 3; ctx.setLineDash([22, 20]); ctx.strokeStyle = '#f8fafc'; ctx.stroke(); ctx.setLineDash([]);
    }
    for (const c of CITIES) {
      if (!inView(c.x, c.y, 420)) continue;
      ctx.strokeStyle = '#646e7d'; ctx.lineWidth = 26;
      ctx.beginPath(); ctx.moveTo(c.x - 230, c.y); ctx.lineTo(c.x + 230, c.y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(c.x, c.y - 190); ctx.lineTo(c.x, c.y + 190); ctx.stroke();
      ctx.strokeStyle = 'rgba(248,250,252,.8)'; ctx.lineWidth = 2.5; ctx.setLineDash([16, 14]);
      ctx.beginPath(); ctx.moveTo(c.x - 230, c.y); ctx.lineTo(c.x + 230, c.y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(c.x, c.y - 190); ctx.lineTo(c.x, c.y + 190); ctx.stroke();
      ctx.setLineDash([]);
      // lampu jalan
      for (let i = -2; i <= 2; i++) {
        if (!i) continue;
        for (const [lx, ly] of [[c.x + i * 95, c.y - 22], [c.x + 22, c.y + i * 82]]) {
          ctx.fillStyle = '#334155'; ctx.fillRect(lx - 2, ly - 14, 4, 16);
          ctx.fillStyle = night ? '#fde68a' : '#e2e8f0';
          ctx.beginPath(); ctx.arc(lx, ly - 16, 5, 0, 7); ctx.fill();
          if (night) { ctx.fillStyle = 'rgba(253,230,138,.16)'; ctx.beginPath(); ctx.arc(lx, ly - 10, 34, 0, 7); ctx.fill(); }
        }
      }
    }
    // Bangunan
    for (const b of BUILDINGS) {
      if (!inView(b.x, b.y)) continue;
      ctx.fillStyle = 'rgba(0,0,0,.22)';
      ctx.fillRect(b.x - b.w / 2 + 5, b.y - b.h / 2 + 7, b.w, b.h);
      ctx.fillStyle = '#f1e7d0'; ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
      ctx.fillStyle = b.color; ctx.fillRect(b.x - b.w / 2 + 4, b.y - b.h / 2 + 4, b.w - 8, b.h - 8);
      // jendela (menyala malam), posisi precomputed
      for (const [fx, fy, lit] of b.wins) {
        ctx.fillStyle = night && lit > 0.35 ? '#fde68a' : 'rgba(30,41,59,.55)';
        ctx.fillRect(b.x - b.w / 2 + 8 + fx * (b.w - 16), b.y - b.h / 2 + 8 + fy * (b.h - 16), 6, 6);
      }
    }
    // POI (label hanya yang terdekat biar tidak numpuk)
    let nearestPoiLabel = null, nearestPoiD = 255;
    for (const p of POIS) { const d = dist(S.player, p); if (d < nearestPoiD) { nearestPoiD = d; nearestPoiLabel = p; } }
    for (const p of POIS) {
      if (!inView(p.x, p.y, 160)) continue;
      const colors = { polisi: '#1d4ed8', rs: '#e11d48', warung: '#ea580c', bengkel: '#65a30d', toko: '#a21caf' };
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(p.x - 34 + 5, p.y - 26 + 7, 68, 52);
      ctx.fillStyle = '#fff7e6'; ctx.fillRect(p.x - 34, p.y - 26, 68, 52);
      ctx.fillStyle = colors[p.type]; ctx.fillRect(p.x - 34, p.y - 26, 68, 17);
      ctx.font = '26px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(p.icon, p.x, p.y + 17);
      if (p === nearestPoiLabel) {
        ctx.font = '900 17px system-ui'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,22,54,.8)';
        const label = p.type === 'warung' ? `${p.label} · makan ${rp(15000)}`
          : p.type === 'bengkel' ? `${p.label} · servis ${rp(25000)}`
          : p.type === 'toko' ? `${p.label} · armor ${rp(50000)}` : `${p.label} ${p.city}`;
        ctx.strokeText(label, p.x, p.y - 38);
        ctx.fillStyle = '#fff'; ctx.fillText(label, p.x, p.y - 38);
      }
    }
    // Pohon
    for (const tr of TREES) {
      if (!inView(tr.x, tr.y, 60)) continue;
      if (tr.pine) {
        ctx.fillStyle = '#0e7a3d';
        ctx.beginPath(); ctx.moveTo(tr.x, tr.y - 30 * tr.s); ctx.lineTo(tr.x - 15 * tr.s, tr.y + 8 * tr.s); ctx.lineTo(tr.x + 15 * tr.s, tr.y + 8 * tr.s); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffd32a'; ctx.beginPath(); ctx.arc(tr.x, tr.y - 30 * tr.s, 3.4, 0, 7); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(tr.x + 4, tr.y + 8 * tr.s, 15 * tr.s, 6 * tr.s, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#1d7a45'; ctx.beginPath(); ctx.arc(tr.x, tr.y, 16 * tr.s, 0, 7); ctx.fill();
        ctx.fillStyle = '#2fae63'; ctx.beginPath(); ctx.arc(tr.x - 5 * tr.s, tr.y - 5 * tr.s, 10 * tr.s, 0, 7); ctx.fill();
      }
    }
    // Nama kota
    for (const c of CITIES) {
      if (!inView(c.x, c.y, 300)) continue;
      const visited = S.citiesVisited.has(c.name);
      ctx.fillStyle = visited ? '#ffd32a' : '#ffffff';
      ctx.strokeStyle = '#0b1f4a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(c.x, c.y, 10, 0, 7); ctx.fill(); ctx.stroke();
      if (dist(S.player, c) < 560) {
        ctx.font = '900 24px system-ui'; ctx.textAlign = 'center';
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(8,22,54,.75)';
        ctx.strokeText(`${visited ? '✓ ' : ''}${c.name}`, c.x, c.y - 30);
        ctx.fillStyle = '#fff'; ctx.fillText(`${visited ? '✓ ' : ''}${c.name}`, c.x, c.y - 30);
      }
    }
    // Pickup
    const icons = { food: '🍜', spklu: '⚡', health: '✚', cash: '💸' };
    const ring = { food: '#f97316', spklu: '#b6ff3c', health: '#fb7185', cash: '#4ade80' };
    for (const p of S.pickups) {
      if (p.taken || !inView(p.x, p.y, 70)) continue;
      const bob = Math.sin(time * 3 + p.x) * 4;
      ctx.fillStyle = 'rgba(11,31,74,.85)';
      ctx.strokeStyle = ring[p.type]; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(p.x, p.y + bob, 19, 0, 7); ctx.fill(); ctx.stroke();
      ctx.font = '21px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(icons[p.type], p.x, p.y + bob + 1);
      ctx.textBaseline = 'alphabetic';
    }
    // Penanda misi (tiang cahaya kuning)
    if (S.mission) {
      const m = S.mission;
      const target = m.stage === 'offer' ? m.giver : (m.checkpoints ? m.checkpoints[m.cp] : m.target);
      if (inView(target.x, target.y, 220)) {
        const pulse = 34 + Math.sin(time * 5) * 7;
        ctx.fillStyle = 'rgba(250,204,21,.28)';
        ctx.beginPath(); ctx.arc(target.x, target.y, pulse + 22, 0, 7); ctx.fill();
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(target.x, target.y, pulse, 0, 7); ctx.stroke();
        ctx.font = '40px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(m.icon, target.x, target.y - 44 + Math.sin(time * 4) * 5);
      }
    }
    // Kendaraan dunia + polisi
    for (const v of S.vehicles) { if (v !== S.inVehicle && inView(v.x, v.y, 130)) drawVehicle(ctx, v, time, night); }
    for (const p of S.police) { if (inView(p.x, p.y, 150)) drawVehicle(ctx, p, time, night); }
    // NPC
    for (const p of S.peds) { if (inView(p.x, p.y, 80)) drawPed(ctx, p, time); }
    // Motor sendiri terparkir
    if (!S.riding) drawBike(ctx, S.bike.x, S.bike.y, S.bike.angle, S.vehicle);
    // Hewan liar
    for (const cr of S.creatures) {
      const bounce = Math.abs(Math.sin(cr.phase)) * 7;
      ctx.font = '40px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('🐗', cr.x, cr.y - bounce);
      ctx.fillStyle = '#ff4757'; ctx.beginPath(); ctx.arc(cr.x + 13, cr.y - 22 - bounce, 3.2, 0, 7); ctx.fill();
    }
    // Pemain / kendaraan pemain
    const blink = S.invuln > 0 && Math.floor(time * 10) % 2 === 0;
    if (!blink) {
      if (S.inVehicle) { drawVehicle(ctx, S.inVehicle, time, night, true); }
      else if (S.riding) { drawBike(ctx, S.player.x, S.player.y, S.player.angle, S.vehicle); drawRider(ctx, S.player, time); }
      else drawWalker(ctx, S.player, time, isLand(S.player.x, S.player.y));
    }
    // Semprotan air visual singkat
    if (!S.riding && S.elapsed - S.sprayAt < 0.28) {
      ctx.strokeStyle = 'rgba(125,211,252,.85)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        const a = S.player.angle + i * 0.14;
        ctx.beginPath();
        ctx.moveTo(S.player.x + Math.cos(a) * 24, S.player.y + Math.sin(a) * 24);
        ctx.lineTo(S.player.x + Math.cos(a) * 150, S.player.y + Math.sin(a) * 150);
        ctx.stroke();
      }
    }
    // Petunjuk masuk kendaraan
    if (!S.riding) {
      const v = nearestVehicle();
      const target = v && dist(S.player, v) < dist(S.player, S.bike) ? v : (dist(S.player, S.bike) < 92 ? S.bike : null);
      if (target) {
        ctx.font = '900 21px system-ui'; ctx.textAlign = 'center';
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(8,22,54,.85)';
        const label = target === S.bike ? 'E / MASUK: motor listrik sendiri 🏍️⚡'
          : `E / MASUK: ${VEHICLE_TYPES[target.type].label}${target.driver ? ' (ada sopir!)' : ''} 🚗`;
        ctx.strokeText(label, target.x, target.y - 56);
        ctx.fillStyle = '#b6ff3c'; ctx.fillText(label, target.x, target.y - 56);
      }
    }
    // Zona badai
    for (const z of S.rain) {
      if (!inView(z.x, z.y, z.r)) continue;
      ctx.fillStyle = 'rgba(30,41,59,.22)';
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(147,197,253,.65)'; ctx.lineWidth = 3;
      const rr = rng(Math.floor(z.x) + Math.floor(time * 2) * 131);
      for (let i = 0; i < 42; i++) {
        const a = rr() * Math.PI * 2, d = Math.sqrt(rr()) * z.r;
        const x = z.x + Math.cos(a) * d, y = z.y + Math.sin(a) * d;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 20); ctx.stroke();
      }
      ctx.font = '34px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('⛈️', z.x, z.y - z.r + 6);
    }
    ctx.restore();
    // Gelap malam + cahaya
    const darkness = S.hour >= 19 || S.hour < 5 ? 0.5
      : S.hour >= 17.5 ? (S.hour - 17.5) / 1.5 * 0.5
      : S.hour < 6.5 ? (6.5 - S.hour) / 1.5 * 0.5 : 0;
    if (darkness > 0.01) {
      ctx.fillStyle = `rgba(4,10,36,${darkness})`; ctx.fillRect(0, 0, vw, vh);
      const px = (S.player.x - camX) * zoom, py = (S.player.y - camY) * zoom;
      const glow = ctx.createRadialGradient(px, py, 30, px, py, 260);
      glow.addColorStop(0, 'rgba(255,214,120,.34)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, py, 260, 0, 7); ctx.fill();
    }
    // Hujan global
    if (S.rainOn) {
      ctx.strokeStyle = 'rgba(186,230,253,.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      const rr = rng(Math.floor(time * 9) * 977);
      for (let i = 0; i < 110; i++) {
        const x = rr() * vw, y = rr() * vh;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 17); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(15,23,42,.14)'; ctx.fillRect(0, 0, vw, vh);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function drawVehicle(ctx, v, time, night, isPlayer = false) {
    const spec = VEHICLE_TYPES[v.type];
    const L = spec.len, W = spec.wid;
    ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.angle);
    // lampu depan malam
    if (night) {
      const grad = ctx.createLinearGradient(L / 2, 0, L / 2 + 150, 0);
      grad.addColorStop(0, 'rgba(253,230,138,.4)'); grad.addColorStop(1, 'rgba(253,230,138,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(L / 2, -W / 3); ctx.lineTo(L / 2 + 150, -W); ctx.lineTo(L / 2 + 150, W); ctx.lineTo(L / 2, W / 3); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.beginPath(); ctx.roundRect(-L / 2 + 3, -W / 2 + 6, L, W, 10); ctx.fill();
    // roda
    ctx.fillStyle = '#0f172a';
    for (const [wx, wy] of [[-L / 3, -W / 2], [L / 3, -W / 2], [-L / 3, W / 2], [L / 3, W / 2]])
      ctx.fillRect(wx - 8, wy - 4, 16, 8);
    if (v.type === 'motor') {
      ctx.strokeStyle = v.color; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(0, -6); ctx.lineTo(22, 0); ctx.stroke();
      ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(-2, 0, 10, 0, 7); ctx.fill();
      ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(4, 0, 6.5, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = v.type === 'angkot' ? '#22c55e' : v.color;
      ctx.beginPath(); ctx.roundRect(-L / 2, -W / 2, L, W, v.type === 'bus' || v.type === 'truk' ? 6 : 11); ctx.fill();
      if (v.type === 'truk') {
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-L / 2 + 3, -W / 2 + 3, L * 0.58, W - 6);
        ctx.fillStyle = '#94a3b8'; ctx.font = '900 13px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('BARANG', -L / 5, 5);
      }
      // kaca
      ctx.fillStyle = '#1e293b';
      if (v.type === 'bus' || v.type === 'angkot') {
        for (let i = 0; i < 4; i++) ctx.fillRect(-L / 2 + 10 + i * (L / 4.4), -W / 2 + 4, L / 6.5, 8);
        for (let i = 0; i < 4; i++) ctx.fillRect(-L / 2 + 10 + i * (L / 4.4), W / 2 - 12, L / 6.5, 8);
      } else ctx.fillRect(-L / 6, -W / 2 + 4, L / 3, W - 8);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(L / 2 - 4, -W / 2 + 3, 4, 7); ctx.fillRect(L / 2 - 4, W / 2 - 10, 4, 7);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-L / 2, -W / 2 + 3, 4, 7); ctx.fillRect(-L / 2, W / 2 - 10, 4, 7);
      if (v.type === 'angkot') {
        ctx.fillStyle = '#14532d'; ctx.font = '900 12px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('ANGKOT', 0, 4);
      }
      if (v.isPolice) {
        ctx.fillStyle = '#1d4ed8'; ctx.fillRect(-L / 2, -7, L, 14);
        ctx.fillStyle = '#fff'; ctx.font = '1000 14px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('POLISI', 0, 5);
        const flash = Math.floor(time * 5) % 2 === 0;
        ctx.fillStyle = flash ? '#ef4444' : '#7f1d1d';
        ctx.beginPath(); ctx.arc(-8, 0, 7, 0, 7); ctx.fill();
        ctx.fillStyle = flash ? '#1e3a8a' : '#3b82f6';
        ctx.beginPath(); ctx.arc(8, 0, 7, 0, 7); ctx.fill();
        if (night || true) {
          ctx.fillStyle = flash ? 'rgba(239,68,68,.18)' : 'rgba(59,130,246,.18)';
          ctx.beginPath(); ctx.arc(0, 0, 74, 0, 7); ctx.fill();
        }
      }
    }
    // asap kerusakan
    if (v.health < 45) {
      ctx.fillStyle = 'rgba(71,85,105,.75)';
      for (let i = 0; i < 3; i++) {
        const sx = L / 3 + Math.sin(time * 6 + i * 2) * 5;
        ctx.beginPath(); ctx.arc(sx, -14 - i * 13 - (time * 22 + i * 9) % 16, 7 + i * 3.5, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
    if (isPlayer) { // penanda pemain
      ctx.fillStyle = '#ffd32a'; ctx.strokeStyle = '#0b1f4a'; ctx.lineWidth = 2;
      const bob = Math.sin(time * 5) * 4;
      ctx.beginPath();
      ctx.moveTo(v.x, v.y - W - 14 + bob); ctx.lineTo(v.x - 9, v.y - W - 30 + bob); ctx.lineTo(v.x + 9, v.y - W - 30 + bob);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  function drawPed(ctx, p, time) {
    const step = Math.sin(p.phase) * (p.flee > 0 ? 9 : 6);
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 17, 13, 5, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(step, 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(-step, 18); ctx.stroke();
    ctx.fillStyle = p.wet > 0 ? '#0369a1' : p.color;
    ctx.beginPath(); ctx.roundRect(-9, -12, 18, 24, 7); ctx.fill();
    ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(0, -20, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.arc(0, -24, 10, Math.PI, 0); ctx.fill();
    ctx.restore();
    if (p.dizzy > 0) {
      ctx.font = '19px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('💫', p.x + Math.sin(time * 7) * 10, p.y - 38);
    } else if (p.flee > 0.4) {
      ctx.font = '17px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('😱', p.x, p.y - 36);
    }
  }
  function drawBike(ctx, x, y, angle, vehicle) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(2, 12, 40, 12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(-30, 0, 13, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(32, 0, 13, 0, 7); ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.arc(-30, 0, 5.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(32, 0, 5.5, 0, 7); ctx.fill();
    ctx.strokeStyle = vehicle.color; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-4, -9); ctx.lineTo(20, -7); ctx.lineTo(32, 0); ctx.stroke();
    ctx.fillStyle = vehicle.color;
    ctx.beginPath(); ctx.roundRect(-22, -15, 38, 13, 6); ctx.fill();
    ctx.fillStyle = vehicle.accent; ctx.fillRect(-8, -12, 18, 6);
    ctx.font = '15px system-ui'; ctx.textAlign = 'center'; ctx.fillText('⚡', 1, -1);
    ctx.fillStyle = '#ff4757'; ctx.beginPath(); ctx.arc(-16, -13, 3, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd32a'; ctx.beginPath(); ctx.arc(2, -15, 3, 0, 7); ctx.fill();
    ctx.fillStyle = '#2ed573'; ctx.beginPath(); ctx.arc(18, -11, 3, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawRider(ctx, p, time) {
    const bob = Math.sin(time * 9) * 1.6;
    ctx.save(); ctx.translate(p.x, p.y - 16 + bob);
    ctx.fillStyle = '#123a8f'; ctx.beginPath(); ctx.roundRect(-11, -14, 22, 30, 9); ctx.fill();
    ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(0, -24, 12, 0, 7); ctx.fill();
    ctx.fillStyle = '#c81e2b'; ctx.beginPath(); ctx.moveTo(-12, -30); ctx.quadraticCurveTo(2, -48, 18, -36); ctx.quadraticCurveTo(4, -32, -12, -30); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-12, -33, 24, 6);
    ctx.beginPath(); ctx.arc(18, -35, 5, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawWalker(ctx, p, time, onLand) {
    const step = p.moving ? Math.sin(p.walkPhase) : 0;
    const punching = S.elapsed - S.punchAt < 0.22;
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 24, 17, 6, 0, 0, 7); ctx.fill();
    if (!onLand) {
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 14, 26 + Math.sin(time * 5) * 4, 10, 0, 0, 7); ctx.stroke();
    }
    ctx.strokeStyle = '#1e3a5f'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(step * 11, 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(-step * 11, 24); ctx.stroke();
    ctx.fillStyle = '#0e7a3d'; ctx.beginPath(); ctx.roundRect(-15, -12, 12, 24, 6); ctx.fill();
    ctx.fillStyle = '#0b6bff'; ctx.beginPath(); ctx.roundRect(-10, -16, 21, 30, 9); ctx.fill();
    if (S.armor > 0) { ctx.fillStyle = 'rgba(148,163,184,.9)'; ctx.beginPath(); ctx.roundRect(-9, -13, 19, 20, 6); ctx.fill(); }
    ctx.strokeStyle = '#0b6bff'; ctx.lineWidth = 7;
    if (punching) {
      ctx.beginPath(); ctx.moveTo(8, -8);
      ctx.lineTo(8 + Math.cos(p.angle) * 26, -8 + Math.sin(p.angle) * 26); ctx.stroke();
      ctx.fillStyle = '#f2c49b';
      ctx.beginPath(); ctx.arc(8 + Math.cos(p.angle) * 28, -8 + Math.sin(p.angle) * 28, 6, 0, 7); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(8, -8); ctx.lineTo(8 - step * 9, 10); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(-8 + step * 9, 10); ctx.stroke();
    ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(0, -27, 12.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#c81e2b'; ctx.beginPath(); ctx.moveTo(-12, -33); ctx.quadraticCurveTo(2, -52, 19, -39); ctx.quadraticCurveTo(4, -35, -12, -33); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-12, -36, 24, 6);
    ctx.beginPath(); ctx.arc(19, -38, 5, 0, 7); ctx.fill();
    ctx.restore();
  }

  return { state: S, reset, update, draw, toggleMount, enterExit: toggleMount, punch, spray, horn, finish, addHeat, updateHud, WORLD, CITIES, POIS };
}
