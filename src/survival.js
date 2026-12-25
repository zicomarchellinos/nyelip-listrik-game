// Mode Survival — Open Map Indonesia 🗺️
// Jelajah kepulauan Indonesia (peta stilasi original, digambar prosedural),
// jalan kaki / naik motor listrik, jaga nyawa, lapar, stamina, dan baterai.
// Tanpa aset eksternal, tanpa dependensi.

const WORLD = { w: 3600, h: 1900 };
const HIGH_KEY = 'nyelipSurvivalHighScore';

// Pulau-pulau besar sebagai poligon stilasi (koordinat dunia).
const ISLANDS = [
  { name: 'SUMATRA', color: '#2e9e5b', pts: [[180,270],[420,175],[535,295],[700,500],[905,765],[1085,975],[945,1015],[745,750],[520,495],[300,385]] },
  { name: 'JAWA', color: '#35b06a', pts: [[815,1185],[1240,1115],[1740,1135],[2060,1195],[2010,1335],[1500,1365],[950,1335],[795,1265]] },
  { name: 'KALIMANTAN', color: '#27965a', pts: [[1255,385],[1550,255],[1905,320],[2055,560],[1955,855],[1650,945],[1350,855],[1195,620]] },
  { name: 'SULAWESI', color: '#2fae63', pts: [[2180,525],[2385,415],[2525,520],[2405,645],[2585,765],[2505,985],[2355,900],[2285,1085],[2155,985],[2220,760],[2095,645]] },
  { name: 'PAPUA', color: '#248f57', pts: [[2725,625],[2900,555],[3160,560],[3460,625],[3530,825],[3305,1025],[3000,985],[2825,865],[2740,760]] },
];
// Pulau kecil sebagai elips [cx, cy, rx, ry, nama?]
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
// Jalan antar-kota (juga jalur lalu lintas berbahaya)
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
// RNG deterministik biar dekorasi/pickup konsisten tiap ronde
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

const TREES = (() => {
  const r = rng(20261225), out = [];
  for (let i = 0; i < 2600 && out.length < 650; i++) {
    const x = 80 + r() * (WORLD.w - 160), y = 80 + r() * (WORLD.h - 160);
    if (isLand(x, y) && !CITIES.some((c) => Math.hypot(c.x - x, c.y - y) < 85))
      out.push({ x, y, s: 0.7 + r() * 0.9, pine: r() < 0.16 });
  }
  return out;
})();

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
  scatter('food', 30, 620);   // 🍜 warung
  scatter('spklu', 20, 560);  // ⚡ SPKLU
  scatter('health', 16, 700); // ✚ kotak P3K
  // Jaminan dekat titik mulai (Jakarta) biar pemain langsung paham pickup
  out.push({ type: 'food', x: 1065, y: 1185, taken: false, respawn: 0 });
  out.push({ type: 'spklu', x: 925, y: 1300, taken: false, respawn: 0 });
  out.push({ type: 'health', x: 1090, y: 1305, taken: false, respawn: 0 });
  return out;
}

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createSurvival(deps) {
  const { audio, showBanner, showPopup, toast, buzz, onGameOver } = deps;
  const S = {
    active: false, vehicle: null,
    player: { x: 985, y: 1245, angle: 0, moving: false, walkPhase: 0 },
    bike: { x: 1045, y: 1265, angle: 0 },
    riding: false,
    health: 100, hunger: 100, stamina: 100, battery: 100,
    day: 1, hour: 7, elapsed: 0, distance: 0, score: 0,
    pickupsTaken: 0, citiesVisited: new Set(['Jakarta']),
    pickups: [], creatures: [], rain: [], cars: [],
    invuln: 0, warnAt: {}, touch: { up: false, down: false, left: false, right: false, sprint: false },
    high: Number(localStorage.getItem(HIGH_KEY) || 0),
    over: false,
  };

  function reset(vehicle) {
    S.vehicle = vehicle;
    S.active = true; S.over = false; S.riding = false;
    S.player = { x: 985, y: 1245, angle: 0, moving: false, walkPhase: 0 };
    S.bike = { x: 1050, y: 1270, angle: 0 };
    S.health = 100; S.hunger = 100; S.stamina = 100; S.battery = 100;
    S.day = 1; S.hour = 7; S.elapsed = 0; S.distance = 0; S.score = 0;
    S.pickupsTaken = 0; S.citiesVisited = new Set(['Jakarta']);
    S.pickups = makePickups(); S.creatures = []; S.invuln = 0; S.warnAt = {};
    const r = rng(4242);
    S.rain = [0, 1, 2].map(() => ({ x: 600 + r() * 2400, y: 400 + r() * 1100, r: 210 + r() * 130, vx: 14 + r() * 16, vy: 6 - r() * 12 }));
    S.cars = ROADS.map(([a, b], i) => ({
      a: cityByName[a], b: cityByName[b], t: 0.18 + ((i * 0.29) % 0.64),
      dir: i % 2 ? -1 : 1, speed: 0.02 + (i % 3) * 0.006,
      color: ['#e5e7eb', '#93c5fd', '#fca5a5', '#fde68a', '#22c55e'][i % 5],
    }));
    updateHud();
  }

  function nearestCity() {
    let best = null, bd = 1e9;
    for (const c of CITIES) { const d = dist(S.player, c); if (d < bd) { bd = d; best = c; } }
    return { city: best, d: bd };
  }
  function objective() {
    const unvisited = CITIES.filter((c) => !S.citiesVisited.has(c.name));
    if (!unvisited.length) return '🏆 Semua kota dijelajahi! Bertahan selama mungkin!';
    let best = unvisited[0], bd = 1e9;
    for (const c of unvisited) { const d = dist(S.player, c); if (d < bd) { bd = d; best = c; } }
    const arrows = ['➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️', '⬆️', '↗️'];
    const ang = Math.atan2(best.y - S.player.y, best.x - S.player.x);
    const arrow = arrows[Math.round(((ang * 180 / Math.PI) + 360) / 45) % 8];
    return `${arrow} Jelajah kota: ${best.name} (${Math.round(bd * 2)} m) · ${S.citiesVisited.size}/${CITIES.length} kota`;
  }

  function toggleMount() {
    if (!S.active || S.over) return;
    if (S.riding) {
      S.riding = false;
      S.player.x = S.bike.x + 26; S.player.y = S.bike.y + 10;
      showPopup('🚶 TURUN MOTOR');
      audio.beep(520, 0.08, 'triangle', 0.06);
    } else if (dist(S.player, S.bike) < 78) {
      if (S.battery <= 1) { toast('🪫 Baterai motor habis! Cari SPKLU ⚡ terdekat buat ngecas.'); return; }
      S.riding = true;
      showPopup('🏍️⚡ NAIK MOTOR LISTRIK');
      audio.horn();
    } else {
      toast('🏍️ Motor listrikmu jauh. Dekati motornya lalu tekan E / tombol MOTOR.');
    }
    buzz(18);
  }

  function warn(key, text) {
    if (S.elapsed - (S.warnAt[key] || -99) < 25) return;
    S.warnAt[key] = S.elapsed;
    showPopup(text);
  }

  function damage(amount, why) {
    if (S.invuln > 0 || S.over) return;
    S.health = clamp(S.health - amount, 0, 100);
    S.invuln = 1.1;
    showPopup(why);
    audio.crash(); buzz([60, 40, 60]);
    if (S.health <= 0) finish('💀 Tidak bertahan…');
  }

  function finish(title) {
    if (S.over) return;
    S.over = true;
    S.score = computeScore();
    const isHigh = S.score > S.high;
    if (isHigh) { S.high = S.score; localStorage.setItem(HIGH_KEY, String(S.score)); }
    audio.setSpeed(0, false);
    onGameOver({
      title,
      text: `Kamu bertahan ${S.day} hari di open map Indonesia, menjelajahi ${S.citiesVisited.size} dari ${CITIES.length} kota pakai ${S.vehicle.name}.`
        + (isHigh ? ' Skor survival tertinggi baru! 🎉' : ''),
      score: S.score,
      distance: Math.round(S.distance),
      checkpoint: `Survival Hari ${S.day} · ${S.citiesVisited.size} kota`,
      motor: S.vehicle.name,
      stats: [
        [S.score.toLocaleString('id-ID'), 'SKOR SURVIVAL'],
        [`Hari ${S.day}`, 'BERTAHAN'],
        [`${S.citiesVisited.size}/${CITIES.length}`, 'KOTA DIJELAJAHI'],
        [`${(S.distance / 1000).toFixed(1).replace('.', ',')} km`, 'JARAK JELAJAH'],
        [S.pickupsTaken, 'PICKUP DIAMBIL'],
        [`${Math.round(S.battery)}%`, 'SISA BATERAI'],
      ],
    });
  }

  function computeScore() {
    return Math.floor((S.day - 1) * 1500 + S.distance / 8 + S.pickupsTaken * 75 + (S.citiesVisited.size - 1) * 500);
  }

  function update(dt, input) {
    if (!S.active || S.over) return;
    S.elapsed += dt;
    // Waktu: 1 hari penuh = 180 detik
    const prevHour = S.hour;
    S.hour += dt * (24 / 180);
    if (S.hour >= 24) { S.hour -= 24; S.day += 1; showBanner(`🌅 Hari ${S.day} — masih bertahan!`); audio.bells([1319, 1760, 2093]); }
    const night = S.hour >= 18.5 || S.hour < 5.5;
    if (prevHour < 18.5 && S.hour >= 18.5) showBanner('🌙 Malam tiba — hati-hati hewan liar!');
    if (prevHour < 5.5 && S.hour >= 5.5 && S.day > 1) showBanner('☀️ Pagi! Hewan liar pergi.');

    // --- Gerak ---
    const k = input.keys, t = S.touch;
    let mx = ((k.ArrowRight || k.KeyD || t.right) ? 1 : 0) - ((k.ArrowLeft || k.KeyA || t.left) ? 1 : 0);
    let my = ((k.ArrowDown || k.KeyS || t.down) ? 1 : 0) - ((k.ArrowUp || k.KeyW || t.up) ? 1 : 0);
    const mag = Math.hypot(mx, my);
    if (mag > 0) { mx /= mag; my /= mag; }
    const inWater = !isLand(S.player.x, S.player.y);
    const sprintKey = k.ShiftLeft || k.ShiftRight || t.sprint;
    let speed = 0;
    if (S.riding) {
      speed = (205 + S.vehicle.stats.top * 16) * (S.battery > 0 ? 1 : 0.25);
    } else if (inWater) speed = 58;
    else speed = sprintKey && S.stamina > 1 ? 198 : 132;

    S.player.moving = mag > 0;
    if (mag > 0) {
      const nx = clamp(S.player.x + mx * speed * dt, 30, WORLD.w - 30);
      const ny = clamp(S.player.y + my * speed * dt, 30, WORLD.h - 30);
      if (S.riding && !isLand(nx, ny)) {
        warn('water', '🌊 Motor nggak bisa nyeberang laut — turun dulu (E) lalu berenang!');
      } else {
        S.distance += Math.hypot(nx - S.player.x, ny - S.player.y) * 2;
        S.player.x = nx; S.player.y = ny;
        S.player.angle = Math.atan2(my, mx);
        S.player.walkPhase += dt * (S.riding ? 2 : speed / 14);
        if (S.riding) { S.bike.x = nx; S.bike.y = ny; S.bike.angle = S.player.angle; }
      }
    }
    audio.setSpeed(S.riding && mag > 0 ? 42 + S.vehicle.stats.top * 6 : 0, S.riding && mag > 0);

    // --- Kebutuhan survival ---
    const moving = mag > 0;
    S.hunger = clamp(S.hunger - dt * (moving ? (S.riding ? 0.32 : sprintKey ? 0.62 : 0.45) : 0.22), 0, 100);
    if (!S.riding && sprintKey && moving && !inWater) S.stamina = clamp(S.stamina - dt * 17, 0, 100);
    else if (inWater && moving) S.stamina = clamp(S.stamina - dt * 9, 0, 100);
    else S.stamina = clamp(S.stamina + dt * (S.hunger > 25 ? 11 : 5), 0, 100);
    if (S.riding && moving) {
      S.battery = clamp(S.battery - dt * (2.6 - S.vehicle.stats.battery * 0.16), 0, 100);
      if (S.battery <= 0) { S.riding = false; showPopup('🪫 BATERAI HABIS — cari SPKLU ⚡'); }
      else if (S.battery < 20) warn('batt', '🪫 Baterai motor menipis!');
    }
    if (S.hunger <= 0) {
      S.health = clamp(S.health - dt * 2.4, 0, 100);
      warn('starve', '🍜 KELAPARAN! Cari warung 🍜');
      if (S.health <= 0) return finish('🍜 Tumbang kelaparan…');
    } else if (S.hunger < 25) warn('hungry', '🍜 Perut keroncongan… cari warung');
    else if (S.hunger > 70 && S.health < 100) S.health = clamp(S.health + dt * 0.7, 0, 100);
    if (inWater && S.stamina <= 0) {
      S.health = clamp(S.health - dt * 3, 0, 100);
      warn('drown', '🌊 Kelelahan berenang! Ke darat!');
      if (S.health <= 0) return finish('🌊 Tenggelam kelelahan…');
    }
    S.invuln = Math.max(0, S.invuln - dt);

    // --- Pickup ---
    for (const p of S.pickups) {
      if (p.taken) { p.respawn -= dt; if (p.respawn <= 0) p.taken = false; continue; }
      if (dist(S.player, p) < 46) {
        p.taken = true; p.respawn = 50; S.pickupsTaken += 1;
        if (p.type === 'food') { S.hunger = clamp(S.hunger + 48, 0, 100); S.health = clamp(S.health + 6, 0, 100); showPopup('🍜 MAKAN DI WARUNG +48'); }
        if (p.type === 'spklu') { S.battery = clamp(S.battery + 65, 0, 100); showPopup('⚡ NGECAS DI SPKLU +65%'); }
        if (p.type === 'health') { S.health = clamp(S.health + 38, 0, 100); showPopup('✚ P3K +38 NYAWA'); }
        audio.pickup(); buzz(20);
      }
    }

    // --- Kota ---
    for (const c of CITIES) {
      if (!S.citiesVisited.has(c.name) && dist(S.player, c) < 95) {
        S.citiesVisited.add(c.name);
        S.hunger = clamp(S.hunger + 15, 0, 100);
        S.health = clamp(S.health + 10, 0, 100);
        showBanner(`📍 Sampai di ${c.name}! +500 · ${S.citiesVisited.size}/${CITIES.length} kota`);
        audio.bells();
      }
    }

    // --- Hujan badai ---
    for (const z of S.rain) {
      z.x += z.vx * dt; z.y += z.vy * dt;
      if (z.x - z.r > WORLD.w) z.x = -z.r;
      if (z.y < 60 || z.y > WORLD.h - 60) z.vy *= -1;
      if (dist(S.player, z) < z.r) {
        S.stamina = clamp(S.stamina - dt * 6, 0, 100);
        S.health = clamp(S.health - dt * 0.9, 0, 100);
        warn('rain', '⛈️ Badai! Stamina & nyawa terkuras');
        if (S.health <= 0) return finish('⛈️ Tumbang diterjang badai…');
      }
    }

    // --- Lalu lintas di jalan antar-kota ---
    for (const car of S.cars) {
      car.t += car.dir * car.speed * dt;
      if (car.t > 1) { car.t = 1; car.dir = -1; }
      if (car.t < 0) { car.t = 0; car.dir = 1; }
      car.x = car.a.x + (car.b.x - car.a.x) * car.t;
      car.y = car.a.y + (car.b.y - car.a.y) * car.t;
      if (dist(S.player, car) < 30) {
        const push = Math.atan2(S.player.y - car.y, S.player.x - car.x);
        S.player.x += Math.cos(push) * 36; S.player.y += Math.sin(push) * 36;
        if (S.riding) { S.bike.x = S.player.x; S.bike.y = S.player.y; }
        damage(9, '🚗 KESENGGOL LALU LINTAS! -9');
      }
    }

    // --- Hewan liar malam hari ---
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

    S.score = computeScore();
    updateHud(night);
  }

  // ---------- HUD ----------
  const $ = (id) => document.getElementById(id);
  function bar(id, val) {
    const el = $(id); if (!el) return;
    el.style.width = `${clamp(val, 0, 100)}%`;
    el.classList.toggle('low', val < 25);
  }
  function updateHud(night = S.hour >= 18.5 || S.hour < 5.5) {
    if (!$('survivalHud')) return;
    bar('svHealthFill', S.health); bar('svHungerFill', S.hunger);
    bar('svStaminaFill', S.stamina); bar('svBatteryFill', S.battery);
    const hh = Math.floor(S.hour), mm = Math.floor((S.hour - hh) * 60);
    $('svDay').textContent = `${night ? '🌙' : '☀️'} Hari ${S.day} · ${String(hh).padStart(2, '0')}.${String(mm).padStart(2, '0')}`;
    $('svScore').textContent = S.score.toLocaleString('id-ID');
    const { city, d } = nearestCity();
    $('svPlace').textContent = isLand(S.player.x, S.player.y)
      ? `📍 Dekat ${city.name} (${Math.round(d * 2)} m)${S.riding ? ' · 🏍️ naik motor' : ' · 🚶 jalan kaki'}`
      : '🌊 Berenang di laut — stamina terkuras!';
    $('svObjective').textContent = objective();
    drawMinimap();
  }
  function drawMinimap() {
    const mm = $('svMinimap'); if (!mm) return;
    const c = mm.getContext('2d'), W = mm.width, H = mm.height;
    const sx = W / WORLD.w, sy = H / WORLD.h;
    c.fillStyle = '#0b3b66'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#35b06a';
    for (const isl of ISLANDS) {
      c.beginPath();
      isl.pts.forEach(([x, y], i) => i ? c.lineTo(x * sx, y * sy) : c.moveTo(x * sx, y * sy));
      c.closePath(); c.fill();
    }
    for (const [cx, cy, rx, ry] of ISLETS) { c.beginPath(); c.ellipse(cx * sx, cy * sy, Math.max(2, rx * sx), Math.max(2, ry * sy), 0, 0, 7); c.fill(); }
    for (const city of CITIES) {
      c.fillStyle = S.citiesVisited.has(city.name) ? '#ffd32a' : '#ffffff';
      c.beginPath(); c.arc(city.x * sx, city.y * sy, 2.4, 0, 7); c.fill();
    }
    if (!S.riding) { c.fillStyle = '#54a0ff'; c.fillRect(S.bike.x * sx - 2.5, S.bike.y * sy - 2.5, 5, 5); }
    c.fillStyle = '#ff4757'; c.strokeStyle = '#fff'; c.lineWidth = 1.6;
    c.beginPath(); c.arc(S.player.x * sx, S.player.y * sy, 4, 0, 7); c.fill(); c.stroke();
  }

  // ---------- Render dunia ----------
  function draw(ctx, canvas, time) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = canvas.width / dpr, vh = canvas.height / dpr;
    const zoom = clamp(Math.min(vw, vh) / 620, 0.62, 1.15);
    const camX = clamp(S.player.x - vw / zoom / 2, 0, Math.max(0, WORLD.w - vw / zoom));
    const camY = clamp(S.player.y - vh / zoom / 2, 0, Math.max(0, WORLD.h - vh / zoom));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Laut
    const sea = ctx.createLinearGradient(0, 0, 0, vh);
    sea.addColorStop(0, '#0e5a8a'); sea.addColorStop(1, '#083a63');
    ctx.fillStyle = sea; ctx.fillRect(0, 0, vw, vh);
    ctx.save();
    ctx.scale(zoom, zoom); ctx.translate(-camX, -camY);
    // Ombak
    ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 3;
    const wr = rng(777);
    for (let i = 0; i < 90; i++) {
      const x = wr() * WORLD.w, y = wr() * WORLD.h;
      if (x < camX - 80 || x > camX + vw / zoom + 80 || y < camY - 80 || y > camY + vh / zoom + 80) continue;
      if (isLand(x, y)) continue;
      ctx.beginPath(); ctx.arc(x, y, 16 + (i % 4) * 6, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    }
    // Pulau
    for (const isl of ISLANDS) {
      ctx.beginPath();
      isl.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath();
      ctx.fillStyle = isl.color; ctx.fill();
      ctx.lineWidth = 16; ctx.strokeStyle = '#e8d28a'; ctx.stroke();
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,58,99,.55)'; ctx.stroke();
    }
    for (const [cx, cy, rx, ry, name] of ISLETS) {
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7);
      ctx.fillStyle = '#35b06a'; ctx.fill();
      ctx.lineWidth = 10; ctx.strokeStyle = '#e8d28a'; ctx.stroke();
      if (name) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '700 21px system-ui'; ctx.textAlign = 'center'; ctx.fillText(name, cx, cy - ry - 10); }
    }
    // Nama pulau besar
    ctx.textAlign = 'center';
    const labels = [['SUMATRA', 620, 600, -0.7], ['KALIMANTAN', 1630, 610, 0], ['SULAWESI', 2330, 720, 0], ['JAWA', 1430, 1470, 0], ['PAPUA', 3120, 800, 0]];
    for (const [name, x, y, rot] of labels) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.font = '1000 44px system-ui'; ctx.fillStyle = 'rgba(255,255,255,.34)';
      ctx.fillText(name, 0, 0); ctx.restore();
    }
    // Jalan antar-kota
    ctx.lineCap = 'round';
    for (const [a, b] of ROADS) {
      const A = cityByName[a], B = cityByName[b];
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y);
      ctx.lineWidth = 17; ctx.strokeStyle = '#5b6472'; ctx.stroke();
      ctx.lineWidth = 3; ctx.setLineDash([22, 20]); ctx.strokeStyle = '#f8fafc'; ctx.stroke(); ctx.setLineDash([]);
    }
    // Pohon (+ pinus Natal sesekali 🎄)
    for (const tr of TREES) {
      if (tr.x < camX - 60 || tr.x > camX + vw / zoom + 60 || tr.y < camY - 60 || tr.y > camY + vh / zoom + 60) continue;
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
    // Kota
    for (const c of CITIES) {
      const visited = S.citiesVisited.has(c.name);
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(c.x, c.y + 16, 44, 13, 0, 0, 7); ctx.fill();
      // rumah-rumah kecil
      const hr = rng(c.x * 3 + c.y);
      for (let i = 0; i < 7; i++) {
        const hx = c.x + (hr() - 0.5) * 105, hy = c.y + (hr() - 0.5) * 62;
        ctx.fillStyle = '#fff7e6'; ctx.fillRect(hx - 10, hy - 7, 20, 15);
        ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(hx - 13, hy - 7); ctx.lineTo(hx, hy - 19); ctx.lineTo(hx + 13, hy - 7); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = visited ? '#ffd32a' : '#ffffff';
      ctx.strokeStyle = '#0b1f4a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(c.x, c.y, 11, 0, 7); ctx.fill(); ctx.stroke();
      ctx.font = '900 25px system-ui'; ctx.textAlign = 'center';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(8,22,54,.75)';
      ctx.strokeText(`${visited ? '✓ ' : ''}${c.name}`, c.x, c.y - 34);
      ctx.fillStyle = '#fff'; ctx.fillText(`${visited ? '✓ ' : ''}${c.name}`, c.x, c.y - 34);
    }
    // Pickup
    const icons = { food: '🍜', spklu: '⚡', health: '✚' };
    const ring = { food: '#f97316', spklu: '#b6ff3c', health: '#fb7185' };
    for (const p of S.pickups) {
      if (p.taken || p.x < camX - 70 || p.x > camX + vw / zoom + 70 || p.y < camY - 70 || p.y > camY + vh / zoom + 70) continue;
      const bob = Math.sin(time * 3 + p.x) * 4;
      ctx.fillStyle = 'rgba(11,31,74,.85)';
      ctx.strokeStyle = ring[p.type]; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(p.x, p.y + bob, 24, 0, 7); ctx.fill(); ctx.stroke();
      ctx.font = '27px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(icons[p.type], p.x, p.y + bob + 1);
      ctx.textBaseline = 'alphabetic';
    }
    // Mobil lalu lintas
    for (const car of S.cars) {
      if (car.x == null) continue;
      const ang = Math.atan2((car.b.y - car.a.y) * car.dir, (car.b.x - car.a.x) * car.dir);
      ctx.save(); ctx.translate(car.x, car.y); ctx.rotate(ang);
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-24, -11 + 5, 50, 24);
      ctx.fillStyle = car.color; ctx.beginPath(); ctx.roundRect(-25, -13, 50, 26, 8); ctx.fill();
      ctx.fillStyle = '#1e293b'; ctx.fillRect(-9, -10, 20, 20);
      ctx.fillStyle = '#fef9c3'; ctx.fillRect(21, -10, 4, 6); ctx.fillRect(21, 4, 4, 6);
      ctx.restore();
    }
    // Motor terparkir
    if (!S.riding) drawBike(ctx, S.bike.x, S.bike.y, S.bike.angle, S.vehicle, time);
    // Hewan liar
    for (const cr of S.creatures) {
      const bounce = Math.abs(Math.sin(cr.phase)) * 7;
      ctx.font = '40px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('🐗', cr.x, cr.y - bounce);
      ctx.fillStyle = '#ff4757'; ctx.beginPath(); ctx.arc(cr.x + 13, cr.y - 22 - bounce, 3.2, 0, 7); ctx.fill();
    }
    // Pemain
    const blink = S.invuln > 0 && Math.floor(time * 10) % 2 === 0;
    if (!blink) {
      if (S.riding) { drawBike(ctx, S.player.x, S.player.y, S.player.angle, S.vehicle, time); drawRider(ctx, S.player, time, true); }
      else drawWalker(ctx, S.player, time, isLand(S.player.x, S.player.y));
    }
    // Petunjuk naik motor
    if (!S.riding && dist(S.player, S.bike) < 110) {
      ctx.font = '900 22px system-ui'; ctx.textAlign = 'center';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(8,22,54,.8)';
      const label = 'E / MOTOR: naik motor listrik 🏍️⚡';
      ctx.strokeText(label, S.bike.x, S.bike.y - 52);
      ctx.fillStyle = '#b6ff3c'; ctx.fillText(label, S.bike.x, S.bike.y - 52);
    }
    // Zona badai
    for (const z of S.rain) {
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
    // Gelap malam + lingkaran cahaya pemain
    const darkness = S.hour >= 19 || S.hour < 5 ? 0.52
      : S.hour >= 17.5 ? (S.hour - 17.5) / 1.5 * 0.52
      : S.hour < 6.5 ? (6.5 - S.hour) / 1.5 * 0.52 : 0;
    if (darkness > 0.01) {
      ctx.fillStyle = `rgba(4,10,36,${darkness})`; ctx.fillRect(0, 0, vw, vh);
      const px = (S.player.x - camX) * zoom, py = (S.player.y - camY) * zoom;
      const glow = ctx.createRadialGradient(px, py, 30, px, py, 240);
      glow.addColorStop(0, 'rgba(255,214,120,.34)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, py, 240, 0, 7); ctx.fill();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function drawBike(ctx, x, y, angle, vehicle, time) {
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
    // garland Natal tipis di motor 🎄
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
    // topi Santa 🎅
    ctx.fillStyle = '#c81e2b'; ctx.beginPath(); ctx.moveTo(-12, -30); ctx.quadraticCurveTo(2, -48, 18, -36); ctx.quadraticCurveTo(4, -32, -12, -30); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-12, -33, 24, 6);
    ctx.beginPath(); ctx.arc(18, -35, 5, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawWalker(ctx, p, time, onLand) {
    const step = p.moving ? Math.sin(p.walkPhase) : 0;
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 24, 17, 6, 0, 0, 7); ctx.fill();
    if (!onLand) {
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 14, 26 + Math.sin(time * 5) * 4, 10, 0, 0, 7); ctx.stroke();
    }
    // kaki
    ctx.strokeStyle = '#1e3a5f'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(step * 11, 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(-step * 11, 24); ctx.stroke();
    // badan + ransel
    ctx.fillStyle = '#0e7a3d'; ctx.beginPath(); ctx.roundRect(-15, -12, 12, 24, 6); ctx.fill();
    ctx.fillStyle = '#0b6bff'; ctx.beginPath(); ctx.roundRect(-10, -16, 21, 30, 9); ctx.fill();
    // lengan
    ctx.strokeStyle = '#0b6bff'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(8, -8); ctx.lineTo(8 - step * 9, 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(-8 + step * 9, 10); ctx.stroke();
    // kepala + topi Santa
    ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(0, -27, 12.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#c81e2b'; ctx.beginPath(); ctx.moveTo(-12, -33); ctx.quadraticCurveTo(2, -52, 19, -39); ctx.quadraticCurveTo(4, -35, -12, -33); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-12, -36, 24, 6);
    ctx.beginPath(); ctx.arc(19, -38, 5, 0, 7); ctx.fill();
    ctx.restore();
  }

  return { state: S, reset, update, draw, toggleMount, updateHud, WORLD, CITIES };
}
