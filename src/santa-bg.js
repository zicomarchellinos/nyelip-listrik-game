// 🎅 Background animasi Chainly Games: Santa Claus jalan-jalan membagikan hadiah.
// Seni vektor original di canvas, tanpa aset eksternal. Ringan di HP:
// satu canvas, DPR dibatasi, partikel sesuai kualitas, berhenti saat tab
// tersembunyi / saat gameplay aktif, dan statis bila prefers-reduced-motion.

export const SANTA_BG_KEY = 'chainlyGamesSantaBg';
export function santaBgEnabled() {
  try { return localStorage.getItem(SANTA_BG_KEY) !== 'off'; } catch { return true; }
}
export function setSantaBgEnabled(on) {
  try { localStorage.setItem(SANTA_BG_KEY, on ? 'on' : 'off'); } catch { /* abaikan */ }
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const GIFT_COLORS = [['#c81e2b', '#f5b301'], ['#0e7a3d', '#ffd32a'], ['#0b6bff', '#ffffff'], ['#7c3aed', '#f5b301'], ['#e11d48', '#ffffff']];
const HOUSE_COLORS = ['#7f2d3a', '#28536b', '#5b4a68', '#31572c', '#8a5a2b', '#274156'];

export function createSantaBackground(canvas, opts = {}) {
  const ctx = canvas.getContext('2d');
  const reduced = opts.reducedMotion ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = {
    enabled: santaBgEnabled(),
    visible: true,
    quality: opts.quality ?? 1, // 0 ringan, 1 sedang, 2 tinggi
    w: 0, h: 0, dpr: 1, time: 0,
    santa: { x: 0.16, dir: 1, phase: 0, mode: 'walk', timer: 0, target: 0, bend: 0 },
    gifts: [],        // hadiah melayang {x,y,vx,vy,rot,house,color}
    piles: {},        // houseIdx -> [{dx,color,born}]
    sparkles: [],
    footprints: [],
    snow: [],
    smoke: [],
    giftsDelivered: 0,
    houses: [0.10, 0.34, 0.58, 0.84],
    trees: [0.22, 0.46, 0.71, 0.95],
    stars: Array.from({ length: 90 }, (_, i) => ({
      x: ((i * 37.7) % 100) / 100, y: ((i * 23.3) % 55) / 100,
      r: 0.7 + ((i * 13) % 10) / 7, tw: (i % 7) * 0.9,
    })),
  };
  let raf = 0, last = performance.now(), running = false;

  function groundY() { return state.h - clamp(state.h * 0.17, 76, 148); }
  function santaSize() { return clamp(Math.min(state.w, state.h) * 0.155, 56, 98); }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    const cap = [1, 1.25, 1.5][state.quality] ?? 1.25;
    state.dpr = Math.min(window.devicePixelRatio || 1, cap);
    state.w = w; state.h = h;
    canvas.width = Math.max(1, Math.round(w * state.dpr));
    canvas.height = Math.max(1, Math.round(h * state.dpr));
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    const n = reduced ? 0 : [34, 70, 110][state.quality] ?? 70;
    state.snow = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: 0.9 + Math.random() * 2.3, s: 14 + Math.random() * 34, wob: Math.random() * 6.28,
    }));
    if (reduced || !state.enabled) draw(0);
  }

  function nextTarget() {
    const s = state.santa;
    // Rumah berikutnya searah jalan; di ujung, Santa berbalik arah.
    const sorted = state.houses.map((hx, i) => ({ hx, i }))
      .filter(({ hx }) => (hx - s.x) * s.dir > 0.03)
      .sort((a, b) => Math.abs(a.hx - s.x) - Math.abs(b.hx - s.x));
    if (!sorted.length) { s.dir *= -1; return nextTarget(); }
    s.target = sorted[0].i;
  }

  function tossGift() {
    const s = state.santa, size = santaSize();
    const hx = state.houses[s.target] * state.w;
    const fromX = s.x * state.w + s.dir * size * 0.34;
    const fromY = groundY() - size * 0.78;
    const toX = hx + (s.dir > 0 ? -size * 0.55 : size * 0.55);
    const toY = groundY() - 4;
    const T = 0.85, g = 900;
    state.gifts.push({
      x: fromX, y: fromY, t: 0, T, house: s.target, toX, toY,
      vx: (toX - fromX) / T, vy: (toY - fromY) / T - 0.5 * g * T, g,
      rot: 0, color: GIFT_COLORS[state.giftsDelivered % GIFT_COLORS.length],
    });
  }

  function landGift(gift) {
    state.giftsDelivered += 1;
    const pile = state.piles[gift.house] || (state.piles[gift.house] = []);
    pile.push({ dx: (pile.length % 3) * 15 - 15, dy: Math.floor(pile.length / 3) * 13, color: gift.color, born: state.time });
    if (pile.length > 6) pile.shift();
    for (let i = 0; i < 14; i++) {
      state.sparkles.push({
        x: gift.toX, y: gift.toY - 8, vx: (Math.random() - 0.5) * 90,
        vy: -30 - Math.random() * 80, life: 0.7 + Math.random() * 0.5, t: 0,
        color: ['#ffd32a', '#ffffff', '#7fe6bd', '#ff8f99'][i % 4],
      });
    }
  }

  function update(dt) {
    state.time += dt;
    const s = state.santa, size = santaSize();
    for (const f of state.snow) {
      f.y += f.s * dt; f.x += Math.sin(state.time * 1.4 + f.wob) * 12 * dt;
      if (f.y > state.h + 4) { f.y = -4; f.x = Math.random() * state.w; }
      if (f.x > state.w + 4) f.x = -4; if (f.x < -4) f.x = state.w + 4;
    }
    // asap cerobong
    if (state.quality > 0 && Math.random() < dt * 2.2) {
      const hx = state.houses[Math.floor(Math.random() * state.houses.length)] * state.w;
      state.smoke.push({ x: hx + size * 0.42, y: groundY() - size * 1.62, r: 4, t: 0 });
    }
    state.smoke = state.smoke.filter((p) => (p.t += dt) < 3.2);
    for (const p of state.smoke) { p.y -= 16 * dt; p.x += 7 * dt; p.r += 5 * dt; }
    state.footprints = state.footprints.filter((f) => (f.t += dt) < 6);
    state.sparkles = state.sparkles.filter((p) => (p.t += dt) < p.life);
    for (const p of state.sparkles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; }
    for (const g of state.gifts) {
      g.t += dt; g.x += g.vx * dt; g.vy += g.g * dt; g.y += g.vy * dt; g.rot += dt * 5;
      if (g.t >= g.T) { g.done = true; landGift(g); }
    }
    state.gifts = state.gifts.filter((g) => !g.done);
    for (const k of Object.keys(state.piles)) {
      state.piles[k] = state.piles[k].filter((p) => state.time - p.born < 26);
    }

    if (s.mode === 'walk') {
      const speed = clamp(state.w * 0.045, 34, 64); // px/detik
      s.x += s.dir * speed * dt / Math.max(1, state.w);
      s.phase += dt * 7.2;
      s.bend = lerp(s.bend, 0, dt * 6);
      if (Math.random() < dt * 3.4) {
        state.footprints.push({ x: s.x * state.w - s.dir * 4, y: groundY() + 5 + (state.footprints.length % 2) * 5, t: 0, dir: s.dir });
      }
      const hx = state.houses[s.target];
      const stopAt = hx - s.dir * clamp(size * 0.95 / state.w, 0.05, 0.16);
      if ((s.dir > 0 && s.x >= stopAt) || (s.dir < 0 && s.x <= stopAt)) {
        s.x = stopAt; s.mode = 'deliver'; s.timer = 0; s.tossed = false;
      }
      if (s.x > 0.97) { s.dir = -1; nextTarget(); }
      if (s.x < 0.03) { s.dir = 1; nextTarget(); }
    } else if (s.mode === 'deliver') {
      s.timer += dt;
      s.phase = lerp(s.phase, Math.round(s.phase / Math.PI) * Math.PI, dt * 8);
      s.bend = Math.sin(clamp(s.timer / 1.9, 0, 1) * Math.PI);
      if (!s.tossed && s.timer >= 0.55) { s.tossed = true; tossGift(); }
      if (s.timer >= 2.0) { s.mode = 'walk'; s.bend = 0; nextTarget(); }
    }
  }

  // ---------- gambar ----------
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function giftBox(x, y, s, color, rot = 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = color[0]; rr(-s / 2, -s / 2, s, s, s * 0.14); ctx.fill();
    ctx.fillStyle = color[1];
    ctx.fillRect(-s * 0.09, -s / 2, s * 0.18, s);
    ctx.fillRect(-s / 2, -s * 0.09, s, s * 0.18);
    ctx.strokeStyle = color[1]; ctx.lineWidth = Math.max(1.6, s * 0.09);
    ctx.beginPath(); ctx.arc(-s * 0.17, -s * 0.58, s * 0.16, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.arc(s * 0.17, -s * 0.58, s * 0.16, 0, 6.29); ctx.stroke();
    ctx.restore();
  }
  function drawHouse(hx, i, size, t) {
    const gy = groundY(), w = size * 1.34, h = size * 1.02, x = hx - w / 2, y = gy - h;
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    ctx.beginPath(); ctx.ellipse(hx, gy + 7, w * 0.62, 9, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = HOUSE_COLORS[i % HOUSE_COLORS.length]; rr(x, y, w, h, 7); ctx.fill();
    // atap + salju
    ctx.fillStyle = '#3d2430';
    ctx.beginPath(); ctx.moveTo(x - w * 0.09, y + 4); ctx.lineTo(hx, y - h * 0.52); ctx.lineTo(x + w * 1.09, y + 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(4, size * 0.07); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - w * 0.06, y); ctx.lineTo(hx, y - h * 0.52); ctx.lineTo(x + w * 1.06, y); ctx.stroke();
    // cerobong
    ctx.fillStyle = '#6b4a3a'; ctx.fillRect(hx + w * 0.22, y - h * 0.52, w * 0.13, h * 0.34);
    ctx.fillStyle = '#fff'; ctx.fillRect(hx + w * 0.20, y - h * 0.56, w * 0.17, 6);
    // jendela hangat berkedip halus
    const glow = 0.82 + Math.sin(t * 2.1 + i * 1.7) * 0.14;
    for (const dx of [-0.30, 0.30]) {
      ctx.fillStyle = `rgba(255,201,77,${glow})`;
      rr(hx + dx * w - w * 0.11, y + h * 0.20, w * 0.22, h * 0.30, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(61,36,48,.85)'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(hx + dx * w, y + h * 0.20); ctx.lineTo(hx + dx * w, y + h * 0.50);
      ctx.moveTo(hx + dx * w - w * 0.11, y + h * 0.35); ctx.lineTo(hx + dx * w + w * 0.11, y + h * 0.35);
      ctx.stroke();
    }
    // pintu + karangan bunga
    ctx.fillStyle = '#4a2c20'; rr(hx - w * 0.13, gy - h * 0.52, w * 0.26, h * 0.52, 6); ctx.fill();
    ctx.strokeStyle = '#12805c'; ctx.lineWidth = Math.max(3, size * 0.05);
    ctx.beginPath(); ctx.arc(hx, gy - h * 0.38, w * 0.085, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#d92b3a';
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * 6.28 + t * 0.4;
      ctx.beginPath(); ctx.arc(hx + Math.cos(a) * w * 0.085, gy - h * 0.38 + Math.sin(a) * w * 0.085, 2.4, 0, 6.29); ctx.fill();
    }
    // lampu garland di tepi atap
    const cols = ['#ff5566', '#ffc94d', '#3fe0a0', '#5db9ff'];
    for (let k = 0; k <= 6; k++) {
      const lx = x + (w / 6) * k, ly = y + 7 + Math.sin(k / 6 * Math.PI) * 5;
      ctx.fillStyle = cols[(k + i) % 4];
      ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(t * 2.6 + k * 1.3 + i));
      ctx.beginPath(); ctx.arc(lx, ly, 3, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // tumpukan hadiah di depan pintu
    const pile = state.piles[i] || [];
    pile.forEach((p, k) => {
      const age = state.time - p.born;
      ctx.globalAlpha = age > 24 ? clamp(26 - age, 0, 1) : 1;
      giftBox(hx + p.dx, gy - 9 - p.dy, 17 - (k % 2) * 3, p.color);
      ctx.globalAlpha = 1;
    });
  }
  function drawTree(tx, i, size, t) {
    const gy = groundY(), h = size * (1.08 + (i % 3) * 0.14), w = h * 0.52;
    ctx.fillStyle = '#5b3a24'; ctx.fillRect(tx - 4, gy - 12, 8, 12);
    for (let k = 0; k < 3; k++) {
      const ty = gy - 10 - k * h * 0.27, tw = w * (1 - k * 0.24);
      ctx.fillStyle = ['#0e6b3a', '#12805c', '#0e7a3d'][k];
      ctx.beginPath(); ctx.moveTo(tx - tw / 2, ty); ctx.lineTo(tx, ty - h * 0.42); ctx.lineTo(tx + tw / 2, ty); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath(); ctx.moveTo(tx - tw * 0.30, ty - h * 0.17); ctx.lineTo(tx, ty - h * 0.42); ctx.lineTo(tx + tw * 0.30, ty - h * 0.17);
      ctx.quadraticCurveTo(tx, ty - h * 0.10, tx - tw * 0.30, ty - h * 0.17); ctx.fill();
    }
    const cols = ['#ff5566', '#ffc94d', '#5db9ff', '#ff9ff3', '#3fe0a0'];
    for (let k = 0; k < 9; k++) {
      const ly = gy - 16 - (k / 9) * h * 0.72;
      const lx = tx + Math.sin(k * 2.4 + i) * w * 0.30 * (1 - k / 14);
      ctx.fillStyle = cols[(k + i) % 5];
      ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(t * 3 + k * 1.7 + i * 2));
      ctx.beginPath(); ctx.arc(lx, ly, 3.1, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = `${Math.max(14, size * 0.24)}px serif`; ctx.textAlign = 'center';
    ctx.fillText('⭐', tx, gy - h - 4);
  }
  function drawSanta(x, gy, size, s, t) {
    const walking = s.mode === 'walk' && !reduced;
    const swing = walking ? Math.sin(s.phase) : 0;
    const bob = walking ? Math.abs(Math.cos(s.phase)) * size * 0.035 : Math.sin(t * 1.8) * size * 0.012;
    ctx.save();
    ctx.translate(x, gy - bob);
    ctx.scale(s.dir, 1);
    ctx.rotate(s.bend * 0.16);
    const u = size / 100;
    // bayangan
    ctx.fillStyle = 'rgba(10,30,60,.30)';
    ctx.beginPath(); ctx.ellipse(0, bob + 4, 30 * u, 7 * u, 0, 0, 6.29); ctx.fill();
    // karung hadiah di punggung
    ctx.save(); ctx.translate(-24 * u, -66 * u); ctx.rotate(-0.22 + swing * 0.05);
    ctx.fillStyle = '#12805c';
    ctx.beginPath(); ctx.ellipse(0, 0, 22 * u, 27 * u, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#0b5c40'; ctx.fillRect(-8 * u, -30 * u, 16 * u, 9 * u);
    giftBox(-7 * u, -30 * u, 15 * u, GIFT_COLORS[0], -0.3);
    giftBox(9 * u, -28 * u, 12 * u, GIFT_COLORS[2], 0.35);
    ctx.restore();
    // kaki
    for (const side of [-1, 1]) {
      const legSwing = swing * side;
      const hipX = side * 8 * u, hipY = -38 * u;
      const footX = hipX + legSwing * 20 * u;
      const footY = walking ? -Math.max(0, Math.cos(s.phase * (side > 0 ? 1 : 1) + (side > 0 ? 0 : Math.PI))) * 11 * u : 0;
      ctx.strokeStyle = '#a31621'; ctx.lineWidth = 13 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hipX, hipY);
      ctx.quadraticCurveTo(hipX + legSwing * 12 * u, -19 * u, footX, footY - 5 * u); ctx.stroke();
      // sepatu bot
      ctx.fillStyle = '#2b2118';
      rr(footX - 4 * u, footY - 9 * u, 20 * u, 9 * u, 4 * u); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(footX - 4 * u, footY - 13 * u, 15 * u, 5 * u);
    }
    // badan mantel merah
    ctx.fillStyle = '#c81e2b';
    ctx.beginPath();
    ctx.moveTo(-21 * u, -82 * u);
    ctx.quadraticCurveTo(0, -92 * u, 21 * u, -82 * u);
    ctx.quadraticCurveTo(27 * u, -52 * u, 23 * u, -32 * u);
    ctx.quadraticCurveTo(0, -25 * u, -23 * u, -32 * u);
    ctx.quadraticCurveTo(-27 * u, -52 * u, -21 * u, -82 * u);
    ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-3.5 * u, -86 * u, 7 * u, 54 * u); // bulu tengah
    ctx.fillRect(-23 * u, -36 * u, 46 * u, 7 * u); // bulu bawah
    // sabuk
    ctx.fillStyle = '#2b2118'; ctx.fillRect(-24 * u, -52 * u, 48 * u, 10 * u);
    ctx.strokeStyle = '#f5b301'; ctx.lineWidth = 3.4 * u;
    ctx.strokeRect(-7 * u, -51 * u, 14 * u, 8 * u);
    // lengan belakang
    const armBack = -swing * 0.7;
    ctx.strokeStyle = '#a31621'; ctx.lineWidth = 12 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-16 * u, -78 * u);
    ctx.quadraticCurveTo(-28 * u, -62 * u, -24 * u + armBack * 14 * u, -46 * u); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-24 * u + armBack * 14 * u, -46 * u, 6.5 * u, 0, 6.29); ctx.fill();
    // kepala + janggut
    ctx.fillStyle = '#ffcf9f';
    ctx.beginPath(); ctx.arc(4 * u, -96 * u, 17 * u, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-11 * u, -92 * u);
    ctx.quadraticCurveTo(-8 * u, -66 * u, 7 * u, -60 * u);
    ctx.quadraticCurveTo(24 * u, -66 * u, 20 * u, -92 * u);
    ctx.quadraticCurveTo(12 * u, -84 * u, 5 * u, -85 * u);
    ctx.quadraticCurveTo(-4 * u, -84 * u, -11 * u, -92 * u);
    ctx.fill();
    // hidung, mata, pipi
    ctx.fillStyle = '#f2a65a'; ctx.beginPath(); ctx.arc(17 * u, -94 * u, 4.4 * u, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#263238'; ctx.beginPath(); ctx.arc(11 * u, -100 * u, 2.4 * u, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,120,130,.55)'; ctx.beginPath(); ctx.arc(14 * u, -89 * u, 4.6 * u, 0, 6.29); ctx.fill();
    // topi Santa membal
    const hatBob = walking ? Math.sin(s.phase * 2) * 2.4 * u : Math.sin(t * 2) * 1.4 * u;
    ctx.fillStyle = '#c81e2b';
    ctx.beginPath();
    ctx.moveTo(-13 * u, -108 * u);
    ctx.quadraticCurveTo(2 * u, -132 * u, 22 * u, -124 * u + hatBob);
    ctx.quadraticCurveTo(30 * u, -118 * u + hatBob, 24 * u, -110 * u + hatBob);
    ctx.quadraticCurveTo(8 * u, -104 * u, -13 * u, -108 * u);
    ctx.fill();
    ctx.fillStyle = '#fff'; rr(-15 * u, -112 * u, 38 * u, 9 * u, 4.5 * u); ctx.fill();
    ctx.beginPath(); ctx.arc(26 * u, -108 * u + hatBob, 7 * u, 0, 6.29); ctx.fill();
    // lengan depan: mengayun saat jalan, melempar hadiah saat deliver
    let handX, handY;
    if (s.mode === 'deliver') {
      const k = clamp(s.timer / 0.55, 0, 1);
      const toss = s.timer < 0.55 ? k : 1 - clamp((s.timer - 0.55) / 0.8, 0, 1);
      handX = 18 * u + toss * 30 * u;
      handY = -72 * u - toss * 30 * u + s.bend * 10 * u;
      if (s.timer < 0.55) giftBox(handX, handY - 8 * u, 17 * u, GIFT_COLORS[state.giftsDelivered % GIFT_COLORS.length], toss * 0.5);
    } else {
      handX = 24 * u + swing * 15 * u; handY = -48 * u;
    }
    ctx.strokeStyle = '#c81e2b'; ctx.lineWidth = 12.5 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(16 * u, -78 * u);
    ctx.quadraticCurveTo(28 * u, -64 * u, handX, handY); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(handX, handY, 7 * u, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  function drawReindeer(x, gy, size, dir, phase, t) {
    const u = size / 100, walking = !reduced;
    const swing = walking ? Math.sin(phase - 1.1) : 0;
    ctx.save(); ctx.translate(x, gy); ctx.scale(dir, 1);
    ctx.fillStyle = 'rgba(10,30,60,.26)';
    ctx.beginPath(); ctx.ellipse(0, 4, 30 * u, 6 * u, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 7 * u; ctx.lineCap = 'round';
    for (const [lx, ph] of [[-17, 0], [-9, Math.PI], [13, Math.PI], [21, 0]]) {
      const lift = walking ? Math.max(0, Math.cos(phase + ph)) * 8 * u : 0;
      ctx.beginPath(); ctx.moveTo(lx * u, -30 * u);
      ctx.lineTo((lx + Math.sin(phase + ph) * 9) * u, -lift); ctx.stroke();
    }
    ctx.fillStyle = '#9a6238';
    ctx.beginPath(); ctx.ellipse(0, -42 * u, 30 * u, 17 * u, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c81e2b'; rr(-16 * u, -60 * u, 30 * u, 12 * u, 5 * u); ctx.fill(); // pelana
    ctx.fillStyle = '#f5b301'; ctx.beginPath(); ctx.arc(-1 * u, -54 * u, 4 * u, 0, 6.29); ctx.fill();
    // leher + kepala
    ctx.strokeStyle = '#9a6238'; ctx.lineWidth = 13 * u;
    ctx.beginPath(); ctx.moveTo(24 * u, -50 * u); ctx.lineTo(38 * u, -68 * u); ctx.stroke();
    ctx.fillStyle = '#a96f40';
    ctx.beginPath(); ctx.ellipse(45 * u, -70 * u, 14 * u, 10 * u, 0.25, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(58 * u, -66 * u, 5 * u, 0, 6.29); ctx.fill(); // hidung merah
    ctx.fillStyle = '#263238'; ctx.beginPath(); ctx.arc(42 * u, -74 * u, 2.4 * u, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 3.4 * u;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo((36 + sgn * 3) * u, -79 * u);
      ctx.quadraticCurveTo((30 + sgn * 6) * u, -96 * u, (22 + sgn * 8) * u, -104 * u);
      ctx.moveTo((31 + sgn * 5) * u, -92 * u); ctx.lineTo((24 + sgn * 7) * u, -92 * u);
      ctx.moveTo((27 + sgn * 7) * u, -99 * u); ctx.lineTo((29 + sgn * 7) * u, -108 * u);
      ctx.stroke();
    }
    // lonceng kalung
    ctx.fillStyle = '#f5b301';
    ctx.beginPath(); ctx.arc(31 * u, -54 * u, 4.6 * u, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  function drawElf(x, gy, size, dir, phase, t) {
    const u = size / 100;
    const hop = reduced ? 0 : Math.abs(Math.sin(phase * 1.6)) * 7 * u;
    ctx.save(); ctx.translate(x, gy - hop); ctx.scale(dir, 1);
    ctx.fillStyle = 'rgba(10,30,60,.25)';
    ctx.beginPath(); ctx.ellipse(0, hop + 3, 15 * u, 4.5 * u, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#0b5c40'; ctx.lineWidth = 8 * u; ctx.lineCap = 'round';
    const sw = reduced ? 0 : Math.sin(phase * 1.6);
    ctx.beginPath(); ctx.moveTo(-4 * u, -26 * u); ctx.lineTo((-4 + sw * 10) * u, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5 * u, -26 * u); ctx.lineTo((5 - sw * 10) * u, 0); ctx.stroke();
    ctx.fillStyle = '#12805c'; rr(-13 * u, -58 * u, 26 * u, 34 * u, 9 * u); ctx.fill();
    ctx.fillStyle = '#f5b301'; ctx.fillRect(-13 * u, -36 * u, 26 * u, 6 * u);
    ctx.fillStyle = '#ffcf9f'; ctx.beginPath(); ctx.arc(2 * u, -68 * u, 12 * u, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#12805c';
    ctx.beginPath(); ctx.moveTo(-11 * u, -76 * u); ctx.lineTo(16 * u, -96 * u); ctx.lineTo(14 * u, -74 * u); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(17 * u, -96 * u, 4.6 * u, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#263238'; ctx.beginPath(); ctx.arc(7 * u, -69 * u, 1.9 * u, 0, 6.29); ctx.fill();
    giftBox(17 * u, -44 * u, 17 * u, GIFT_COLORS[1], sw * 0.12); // elf membawa hadiah
    ctx.restore();
  }

  function draw(dt) {
    const { w, h } = state;
    if (!w || !h) return;
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    const t = state.time, gy = groundY(), size = santaSize();
    // langit malam
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#071a33'); sky.addColorStop(0.55, '#0b2a52'); sky.addColorStop(1, '#274b73');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    // bintang
    for (const st of state.stars) {
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 1.3 + st.tw));
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(st.x * w, st.y * h, st.r, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // bulan
    const mx = w * 0.88, my = h * 0.14, mr = clamp(size * 0.42, 22, 44);
    ctx.fillStyle = 'rgba(255,243,198,.22)';
    ctx.beginPath(); ctx.arc(mx, my, mr * 1.7, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff3c6'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(214,190,130,.5)';
    ctx.beginPath(); ctx.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.16, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + mr * 0.25, my + mr * 0.35, mr * 0.12, 0, 6.29); ctx.fill();
    // bukit jauh (parallax lambat)
    const par = Math.sin(t * 0.05) * 8;
    ctx.fillStyle = '#16365e';
    ctx.beginPath(); ctx.moveTo(0, gy);
    for (let x = 0; x <= w; x += 40) {
      ctx.lineTo(x, gy - size * 0.85 - Math.sin((x + par * 2) / w * 9.4) * size * 0.34);
    }
    ctx.lineTo(w, gy); ctx.closePath(); ctx.fill();
    // pohon pinus jauh
    ctx.fillStyle = '#0d2c33';
    for (let i = 0; i < 14; i++) {
      const tx = ((i / 14) * w + par + (i % 3) * 17) % (w + 60) - 30;
      const th = size * (0.75 + (i % 4) * 0.17);
      ctx.beginPath();
      ctx.moveTo(tx - th * 0.26, gy - size * 0.28); ctx.lineTo(tx, gy - size * 0.28 - th);
      ctx.lineTo(tx + th * 0.26, gy - size * 0.28); ctx.closePath(); ctx.fill();
    }
    // tanah salju
    const snowGrad = ctx.createLinearGradient(0, gy - size * 0.4, 0, h);
    snowGrad.addColorStop(0, '#f4faff'); snowGrad.addColorStop(1, '#c9dff2');
    ctx.fillStyle = snowGrad;
    ctx.beginPath(); ctx.moveTo(0, h);
    ctx.lineTo(0, gy + 6);
    for (let x = 0; x <= w; x += 36) ctx.lineTo(x, gy + Math.sin(x / w * 12.6) * 5);
    ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
    // jejak kaki
    for (const f of state.footprints) {
      ctx.globalAlpha = clamp(0.34 * (1 - f.t / 6), 0, 0.34);
      ctx.fillStyle = '#8fb6d9';
      ctx.beginPath(); ctx.ellipse(f.x, f.y, 6, 3, f.dir * 0.25, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // asap
    for (const p of state.smoke) {
      ctx.globalAlpha = 0.20 * (1 - p.t / 3.2);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // rumah & pohon
    state.houses.forEach((hx, i) => drawHouse(hx * w, i, size, t));
    state.trees.forEach((tx, i) => drawTree(tx * w, i, size, t));
    // rombongan: elf (kadang) -> rusa -> Santa
    const s = state.santa, sx = s.x * w;
    const elfCycle = (t % 26);
    if (elfCycle < 17 || reduced) {
      drawElf(sx - s.dir * size * 2.05, gy, size * 0.82, s.dir, s.phase, t);
    }
    drawReindeer(sx - s.dir * size * 1.18, gy, size * 0.92, s.dir, s.phase, t);
    drawSanta(sx, gy, size, s, t);
    // hadiah melayang + kilau
    for (const g of state.gifts) giftBox(g.x, g.y, 19, g.color, g.rot);
    for (const p of state.sparkles) {
      ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1);
      ctx.fillStyle = p.color;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.t * 4);
      ctx.fillRect(-1.4, -5, 2.8, 10); ctx.fillRect(-5, -1.4, 10, 2.8);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    // salju jatuh
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    for (const f of state.snow) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.29); ctx.fill(); }
    // vignette lembut biar konten di atasnya terbaca
    const vg = ctx.createLinearGradient(0, 0, 0, h);
    vg.addColorStop(0, 'rgba(4,16,38,.34)'); vg.addColorStop(0.45, 'rgba(4,16,38,.10)');
    vg.addColorStop(1, 'rgba(4,16,38,.20)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  }

  let acc = 0;
  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    if (!state.enabled || !state.visible || document.hidden) { acc = 0; return; }
    acc += dt;
    if (acc < 1 / 30) return; // background cukup 30 FPS, hemat baterai/CPU
    const step = Math.min(acc, 0.05); acc = 0;
    update(step);
    draw(step);
  }
  function start() {
    if (running || reduced) { if (reduced && state.enabled) draw(0); return; }
    running = true; last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }
  function applyVisibility() {
    canvas.style.display = state.enabled && state.visible ? '' : 'none';
    if (state.enabled && state.visible) { resize(); start(); if (reduced) draw(0); }
    else stop();
  }

  nextTarget();
  if (reduced) { // pose statis: Santa berdiri di depan rumah dengan hadiah
    state.santa.x = state.houses[1] - 0.09; state.santa.mode = 'deliver'; state.santa.timer = 0.3;
    state.piles[1] = [{ dx: -14, dy: 0, color: GIFT_COLORS[0], born: -99 }, { dx: 4, dy: 0, color: GIFT_COLORS[1], born: -99 }];
    state.time = 12;
  }
  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { last = performance.now(); });
  applyVisibility();

  const controller = {
    state,
    setEnabled(on) { state.enabled = !!on; setSantaBgEnabled(state.enabled); applyVisibility(); },
    toggle() { controller.setEnabled(!state.enabled); return state.enabled; },
    setVisible(v) { if (state.visible !== !!v) { state.visible = !!v; applyVisibility(); } },
    setQuality(q) { if (state.quality !== q) { state.quality = q; resize(); } },
    dropGiftNow() { // hook tes: paksa Santa mengantar hadiah sekarang
      if (state.santa.mode !== 'deliver') { state.santa.mode = 'deliver'; state.santa.timer = 0.5; state.santa.tossed = false; }
    },
    destroy() { stop(); window.removeEventListener('resize', resize); },
  };
  return controller;
}
