// Rendering canvas original: jalan pseudo-3D, kendaraan tampak belakang.
import { BILLBOARDS } from './data.js';

export function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function seeded(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }

// Proyeksi sadar-aspek: di landscape (layar lebar, pendek) jalan tidak boleh
// melebar mengikuti lebar penuh sementara mobil tetap kecil — itu bug lama
// "di landscape mobil gak keliatan". Lebar efektif jalan dibatasi dari tinggi,
// dan kedalaman (p) meluruh lebih pelan biar mobil di depan terbaca besar.
export function horizonFor(view) {
  return view.h * (view.w / view.h > 1.4 ? 0.3 : 0.36);
}
export function project(state, laneX, z) {
  const { w, h } = state.view;
  const aspect = w / h;
  const effW = Math.min(w, h * 2.2);
  const horizon = horizonFor(state.view);
  const k = 0.055 / Math.max(1, Math.sqrt(aspect / 1.2));
  const p = 1 / (1 + Math.max(z, -4) * k);
  const y = horizon + (h * 1.02 - horizon) * p;
  const curve = Math.sin((state.distance + z) / 420) * effW * 0.055 * (1 - p);
  const roadHalf = effW * (0.055 + 0.44 * p);
  const cx = w / 2 + curve;
  return { x: cx + laneX * roadHalf, y, p, roadHalf, cx, horizon, effW };
}

export function drawScene(ctx, state) {
  const { w, h } = state.view;
  const horizon = horizonFor(state.view);
  const weather = state.mode === 'menu' ? 'natal' : (state.weather || 'natal');
  const scene = state.mode === 'menu' ? 'natal' : (state.route?.scene || 'natal');
  // Palet langit per cuaca
  const SKY = {
    cerah: ['#2563eb', '#60a5fa', '#bae6fd', '#fef9c3'],
    natal: ['#1e3a6e', '#5b7fb8', '#e8907c', '#ffd9a0'],
    hujan: ['#334155', '#475569', '#64748b', '#94a3b8'],
    malam: ['#020617', '#0f172a', '#1e293b', '#334155'],
    kabut: ['#94a3b8', '#aebfd3', '#cbd5e1', '#e2e8f0'],
  }[weather] || ['#1e3a6e', '#5b7fb8', '#e8907c', '#ffd9a0'];
  const sky = ctx.createLinearGradient(0, 0, 0, horizon * 1.15);
  sky.addColorStop(0, SKY[0]); sky.addColorStop(0.55, SKY[1]); sky.addColorStop(0.85, SKY[2]); sky.addColorStop(1, SKY[3]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, horizon * 1.15);
  if (weather === 'cerah') { // matahari
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(w * 0.85, h * 0.1, Math.min(w, h) * 0.05, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 5; i++) {
      const cxp = ((seeded(i * 7.3) * w + state.distance * 0.4) % (w + 160)) - 80;
      ctx.beginPath(); ctx.ellipse(cxp, h * (0.06 + seeded(i) * 0.1), 46, 13, 0, 0, 7); ctx.fill();
    }
  }
  // bintang Natal + bulan (malam/natal)
  if (weather === 'malam' || weather === 'natal') {
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  for (let i = 0; i < 42; i++) {
    const sx = seeded(i * 3.7) * w, sy = seeded(i * 9.1) * h * 0.24;
    ctx.globalAlpha = 0.35 + seeded(i) * 0.65;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff7cc'; ctx.beginPath(); ctx.arc(w * 0.82, h * 0.11, Math.min(w, h) * 0.045, 0, 7); ctx.fill();
  if (weather === 'natal') drawStar(ctx, w * 0.16, h * 0.1, Math.min(w, h) * 0.035, '#ffd32a');
  }
  if (scene === 'puncak') { // bukit kebun teh berlapis
    for (let layer = 0; layer < 3; layer++) {
      ctx.fillStyle = ['#14532d', '#166534', '#22c55e'][layer];
      ctx.beginPath(); ctx.moveTo(0, horizon);
      for (let x = 0; x <= w; x += 40) {
        const yy = horizon - (26 + layer * -8) - Math.abs(Math.sin((x + state.distance * (0.3 + layer * 0.25) + layer * 90) / 130)) * (54 - layer * 12);
        ctx.lineTo(x, yy);
      }
      ctx.lineTo(w, horizon); ctx.closePath(); ctx.fill();
    }
  }
  if (scene === 'pantura') { // laut di sisi kanan horizon
    ctx.fillStyle = weather === 'malam' ? '#0c2d4d' : '#0ea5e9';
    ctx.fillRect(w * 0.55, horizon - h * 0.035, w * 0.45, h * 0.035);
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    for (let i = 0; i < 8; i++) ctx.fillRect(w * 0.58 + seeded(i * 3.1) * w * 0.38, horizon - h * 0.028 + seeded(i) * h * 0.018, 16, 2);
  }
  // Gedung jauh (parallax pelan); Sudirman gedungnya jauh lebih tinggi
  const off = (state.distance * 0.6) % 140;
  const bScale = scene === 'sudirman' ? 2.1 : scene === 'puncak' ? 0.25 : scene === 'pantura' ? 0.5 : 1;
  for (let i = -1; i < w / 70 + 2; i++) {
    const bx = i * 70 - off, bh = (46 + seeded(i + Math.floor(state.distance / 140)) * 95) * bScale;
    ctx.fillStyle = weather === 'malam' ? (i % 2 ? '#1e293b' : '#273449') : (i % 2 ? '#5b6b8c' : '#7186ab');
    ctx.fillRect(bx, horizon - bh, 54, bh);
    ctx.fillStyle = 'rgba(255,214,120,.85)';
    for (let wy = 8; wy < bh - 8; wy += 14) for (let wx = 7; wx < 46; wx += 13)
      if (seeded(i * 31 + wy + wx) > 0.45) ctx.fillRect(bx + wx, horizon - bh + wy, 6, 7);
  }
  // Tanah / trotoar per cuaca & rute
  const GROUND = {
    cerah: ['#bbf7d0', '#86efac'], natal: ['#e8f1fd', '#bcd6f5'], hujan: ['#64748b', '#475569'],
    malam: ['#1e293b', '#0f172a'], kabut: ['#cbd5e1', '#aebfd3'],
  }[weather] || ['#e8f1fd', '#bcd6f5'];
  const snowGround = ctx.createLinearGradient(0, horizon, 0, h);
  snowGround.addColorStop(0, scene === 'puncak' && weather !== 'malam' ? '#4ade80' : GROUND[0]);
  snowGround.addColorStop(1, scene === 'puncak' && weather !== 'malam' ? '#16a34a' : GROUND[1]);
  ctx.fillStyle = snowGround; ctx.fillRect(0, horizon, w, h - horizon);
  ctx.fillStyle = weather === 'natal' ? '#eff6ff' : 'rgba(255,255,255,.25)'; ctx.fillRect(0, horizon, w, h * 0.05);

  // Jalan: strip per segmen biar garis & trotoar bergerak
  const seg = 12, rows = 26;
  for (let i = rows - 1; i >= 0; i--) {
    const z1 = i * seg - (state.distance % seg), z2 = z1 + seg;
    const a = project(state, 0, z1), b = project(state, 0, z2);
    const alt = Math.floor((state.distance + z1) / seg) % 2 === 0;
    // trotoar (merah-putih hanya edisi natal; rute lain abu/hijau)
    ctx.fillStyle = scene === 'natal' ? (alt ? '#f8fafc' : '#b91c1c') : (alt ? '#94a3b8' : '#7d8ca3');
    quad(ctx, a.cx - a.roadHalf * 1.22, a.y, a.cx + a.roadHalf * 1.22, a.y, b.cx + b.roadHalf * 1.22, b.y, b.cx - b.roadHalf * 1.22, b.y);
    // aspal (basah & gelap saat hujan)
    ctx.fillStyle = weather === 'hujan' ? (alt ? '#2b3444' : '#313b4d') : (alt ? '#3f4756' : '#454e5e');
    quad(ctx, a.cx - a.roadHalf, a.y, a.cx + a.roadHalf, a.y, b.cx + b.roadHalf, b.y, b.cx - b.roadHalf, b.y);
    // garis lajur putus-putus
    if (alt) {
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      for (const lx of [-0.75, 0, 0.75]) {
        const p1 = project(state, lx, z1 + 2), p2 = project(state, lx, z1 + seg - 2);
        const lw = Math.max(1, p1.roadHalf * 0.016);
        quad(ctx, p1.x - lw / 2, p1.y, p1.x + lw / 2, p1.y, p2.x + lw / 2, p2.y, p2.x - lw / 2, p2.y);
      }
    }
    if (scene === 'sudirman') { // jalur busway oranye di tengah
      ctx.fillStyle = 'rgba(249,115,22,.85)';
      const b1 = project(state, -0.19, z1), b2 = project(state, 0.19, z2);
      quad(ctx, b1.x, b1.y, project(state, 0.19, z1).x, b1.y, b2.x, b2.y, project(state, -0.19, z2).x, b2.y);
    }
    // garis tepi kuning
    ctx.fillStyle = '#facc15';
    for (const lx of [-1.48, 1.48]) {
      const p1 = project(state, lx, z1), p2 = project(state, lx, z2), lw = Math.max(1, p1.roadHalf * 0.013);
      quad(ctx, p1.x - lw / 2, p1.y, p1.x + lw / 2, p1.y, p2.x + lw / 2, p2.y, p2.x - lw / 2, p2.y);
    }
  }

  drawRoadside(ctx, state);
}

function quad(ctx, x1, y1, x2, y2, x3, y3, x4, y4) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath(); ctx.fill();
}

function drawRoadside(ctx, state) {
  const { w, h } = state.view;
  // Pohon Natal, kado, tiang, billboard & pilar layang bergantian tiap 42 m
  const base = Math.floor(state.distance / 42);
  for (let i = 14; i >= 0; i--) {
    const idx = base + i;
    const z = idx * 42 - state.distance;
    if (z < -10 || z > 300) continue;
    for (const side of [-1, 1]) {
      const pr = project(state, side * 1.92, z);
      const s = pr.p;
      if (s < 0.04) continue;
      const kind = (idx + (side > 0 ? 2 : 0)) % 5;
      if (kind === 0) { // billboard
        const bw = 150 * s, bh = 62 * s;
        ctx.fillStyle = '#334155'; ctx.fillRect(pr.x - 3 * s, pr.y - 95 * s, 6 * s, 95 * s);
        ctx.fillStyle = side < 0 ? '#0b1f4a' : '#065f46'; rr(ctx, pr.x - bw / 2, pr.y - 95 * s - bh, bw, bh, 6 * s); ctx.fill();
        ctx.fillStyle = '#b6ff3c'; ctx.font = `800 ${Math.max(6, 17 * s)}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const bb = state.route?.billboards || BILLBOARDS; ctx.fillText(bb[Math.abs(idx) % bb.length], pr.x, pr.y - 95 * s - bh / 2, bw * 0.92);
      } else if (kind === 1) { // pohon Natal / pohon jalan biasa
        if ((state.route?.scene || 'natal') === 'natal') drawChristmasTree(ctx, pr.x, pr.y, s * 1.45, idx);
        else drawRoadTree(ctx, pr.x, pr.y, s * 1.3, idx, state.route?.scene);
      } else if (kind === 4) { // kado Natal / rambu rute lain
        if ((state.route?.scene || 'natal') === 'natal') {
          drawGift(ctx, pr.x - 16 * s, pr.y, 34 * s, '#c81e2b', '#f5b301');
          drawGift(ctx, pr.x + 14 * s, pr.y, 26 * s, '#0e7a3d', '#ffd32a');
          drawGift(ctx, pr.x, pr.y - 30 * s, 22 * s, '#0b6bff', '#ffffff');
        } else drawRouteSign(ctx, pr.x, pr.y, s, state.route?.scene);
      } else if (kind === 2) { // tiang lampu
        ctx.strokeStyle = '#475569'; ctx.lineWidth = Math.max(1, 5 * s);
        ctx.beginPath(); ctx.moveTo(pr.x, pr.y); ctx.lineTo(pr.x, pr.y - 120 * s);
        ctx.lineTo(pr.x - side * 42 * s, pr.y - 120 * s); ctx.stroke();
        ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(pr.x - side * 44 * s, pr.y - 118 * s, 6 * s, 0, 7); ctx.fill();
        // untaian lampu Natal di tiang
        const cols = ['#ff4757', '#ffd32a', '#2ed573', '#54a0ff'];
        for (let li = 0; li < 6; li++) {
          ctx.fillStyle = cols[(li + Math.abs(idx)) % 4];
          ctx.beginPath(); ctx.arc(pr.x + Math.sin(li * 1.4) * 7 * s, pr.y - (104 - li * 15) * s, Math.max(1.2, 3.4 * s), 0, 7); ctx.fill();
        }
      } else if ((kind === 3 || (state.route?.scene === 'antasari' && kind === 2)) && side < 0) { // pilar layang
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(pr.x - 16 * s, pr.y - 190 * s, 32 * s, 190 * s);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(pr.x - 16 * s, pr.y - 190 * s, 32 * s, 14 * s);
      }
    }
  }
  // Bayangan layang melintang sesekali
  const flyZ = 240 - (state.distance % 480);
  if (flyZ > 0 && flyZ < 240) {
    const pr = project(state, 0, flyZ);
    ctx.fillStyle = 'rgba(100,116,139,.92)';
    ctx.fillRect(0, pr.y - 150 * pr.p, w, 26 * pr.p);
    ctx.fillStyle = '#e2e8f0'; ctx.fillRect(0, pr.y - 150 * pr.p, w, 5 * pr.p);
    // garland lampu Natal di jembatan layang
    const cols = ['#ff4757', '#ffd32a', '#2ed573', '#54a0ff'];
    const step = Math.max(14, 46 * pr.p);
    for (let gx = step / 2, gi = 0; gx < w; gx += step, gi++) {
      ctx.fillStyle = cols[gi % 4];
      ctx.beginPath(); ctx.arc(gx, pr.y - 122 * pr.p + Math.sin(gi * 1.1) * 3 * pr.p, Math.max(1.4, 4.5 * pr.p), 0, 7); ctx.fill();
    }
  }
}

export function drawTrafficVehicle(ctx, state, v) {
  const pr = project(state, v.x, v.z);
  if (pr.p < 0.03 || v.z < -8) return;
  const vw = v.w * pr.roadHalf * 0.92;
  const tall = { car: 0.52, angkot: 0.72, box: 0.95, bus: 1.02, truck: 1.0 }[v.kind];
  const vh = vw * tall;
  const x = pr.x - vw / 2, y = pr.y - vh;
  // bayangan
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(pr.x, pr.y, vw * 0.52, vh * 0.09, 0, 0, 7); ctx.fill();
  // ban
  ctx.fillStyle = '#111827';
  for (const dx of [0.06, 0.82]) rr(ctx, x + vw * dx, pr.y - vh * 0.2, vw * 0.12, vh * 0.2, vw * 0.03), ctx.fill();
  // bodi
  ctx.fillStyle = v.color; rr(ctx, x, y, vw, vh * 0.92, vw * 0.07); ctx.fill();
  ctx.strokeStyle = 'rgba(15,23,42,.35)'; ctx.lineWidth = Math.max(1, vw * 0.012); ctx.stroke();
  // kaca belakang
  ctx.fillStyle = '#172554';
  if (v.kind === 'car') { rr(ctx, x + vw * 0.14, y + vh * 0.08, vw * 0.72, vh * 0.34, vw * 0.06); ctx.fill(); }
  else if (v.kind === 'box' || v.kind === 'truck') {
    ctx.strokeStyle = 'rgba(15,23,42,.4)'; ctx.lineWidth = Math.max(1, vw * 0.02);
    ctx.strokeRect(x + vw * 0.08, y + vh * 0.08, vw * 0.84, vh * 0.62);
    ctx.beginPath(); ctx.moveTo(pr.x, y + vh * 0.08); ctx.lineTo(pr.x, y + vh * 0.7); ctx.stroke();
  } else { rr(ctx, x + vw * 0.1, y + vh * 0.1, vw * 0.8, vh * 0.3, vw * 0.04); ctx.fill(); }
  // label
  if (v.label && vw > 34) {
    ctx.fillStyle = v.kind === 'angkot' ? '#fef08a' : '#0b1f4a';
    ctx.font = `900 ${vw * 0.13}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(v.label, pr.x, y + vh * (v.kind === 'bus' ? 0.58 : 0.52), vw * 0.9);
  }
  // lampu belakang + plat (glow ekstra malam/hujan)
  if ((state.weather === 'malam' || state.weather === 'hujan') && vw > 30) {
    ctx.fillStyle = 'rgba(239,68,68,.35)';
    ctx.beginPath(); ctx.ellipse(pr.x, y + vh * 0.76, vw * 0.55, vh * 0.16, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(239,68,68,.22)'; // pantulan aspal basah
    ctx.fillRect(x + vw * 0.05, pr.y, vw * 0.9, vh * 0.1);
  }
  ctx.fillStyle = '#ef4444';
  rr(ctx, x + vw * 0.05, y + vh * 0.72, vw * 0.16, vh * 0.09, 3); ctx.fill();
  rr(ctx, x + vw * 0.79, y + vh * 0.72, vw * 0.16, vh * 0.09, 3); ctx.fill();
  if (vw > 40) {
    ctx.fillStyle = '#f8fafc'; rr(ctx, pr.x - vw * 0.17, y + vh * 0.74, vw * 0.34, vh * 0.11, 2); ctx.fill();
    ctx.fillStyle = '#111827'; ctx.font = `700 ${vw * 0.075}px ui-monospace, monospace`;
    ctx.fillText(v.plate, pr.x, y + vh * 0.8);
  }
  // sentuhan Natal: karangan bunga (wreath) + lampu hias di bodi
  if (vw > 46 && (state.route?.scene || 'natal') === 'natal') {
    const wx = x + vw * 0.5, wy = y + vh * 0.62, wr = vw * 0.085;
    ctx.strokeStyle = '#0e7a3d'; ctx.lineWidth = Math.max(2, wr * 0.55);
    ctx.beginPath(); ctx.arc(wx, wy, wr, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ff4757';
    for (let bi = 0; bi < 6; bi++) {
      const ba = bi / 6 * Math.PI * 2;
      ctx.beginPath(); ctx.arc(wx + Math.cos(ba) * wr, wy + Math.sin(ba) * wr, Math.max(1, wr * 0.2), 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#c81e2b';
    ctx.beginPath(); ctx.moveTo(wx, wy - wr * 1.25);
    ctx.lineTo(wx - wr * 0.55, wy - wr * 1.75); ctx.lineTo(wx + wr * 0.55, wy - wr * 1.75); ctx.closePath(); ctx.fill();
    const cols = ['#ff4757', '#ffd32a', '#2ed573', '#54a0ff'];
    for (let li = 0; li < 7; li++) {
      ctx.fillStyle = cols[li % 4];
      ctx.beginPath(); ctx.arc(x + vw * (0.08 + li * 0.14), y + vh * 0.045 + Math.sin(li * 1.3) * vh * 0.012, Math.max(1, vw * 0.016), 0, 7); ctx.fill();
    }
    // salju di atap
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    rr(ctx, x + vw * 0.06, y - vh * 0.015, vw * 0.88, vh * 0.045, vw * 0.03); ctx.fill();
  }
  // knalpot: yang bensin berasap dikit, kita nggak
  if (v.kind !== 'bus' && vw > 60) {
    ctx.fillStyle = 'rgba(226,232,240,.5)';
    ctx.beginPath(); ctx.arc(x + vw * 0.16, pr.y - 2, vw * 0.035, 0, 7); ctx.fill();
  }
}

export function drawPickup(ctx, state, pk) {
  const pr = project(state, pk.x, pk.z);
  if (pr.p < 0.04 || pk.z < -5) return;
  const s = pr.roadHalf * 0.3;
  const bob = Math.sin(state.time * 5 + pk.z) * s * 0.12;
  const cy = pr.y - s * 0.72 + bob;
  // glow emas
  ctx.fillStyle = 'rgba(255,211,42,.35)'; ctx.beginPath(); ctx.arc(pr.x, cy, s * 0.66, 0, 7); ctx.fill();
  // kotak kado SPKLU
  drawGift(ctx, pr.x, cy + s * 0.34, s * 0.78, '#c81e2b', '#f5b301');
  // bintang + petir tetap jelas: ini kado ngecas
  drawStar(ctx, pr.x, cy - s * 0.52, s * 0.2, '#ffd32a');
  ctx.fillStyle = '#ffffff'; ctx.font = `900 ${s * 0.44}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('⚡', pr.x, cy + s * 0.02);
}

export function drawPlayer(ctx, state) {
  if (state.vehicle.cat && state.vehicle.cat !== 'motor') return drawPlayerAlt(ctx, state);
  const { w, h } = state.view;
  const pr = project(state, state.playerX, 0);
  const bw = Math.min(pr.roadHalf * 0.3, h * 0.17);
  const bh = Math.min(bw * 1.55, h * 0.27);
  const x = pr.x;
  // Portrait: angkat pemain biar tidak tenggelam di belakang controller layar.
  const y = h * 0.985 - (w < h ? h * 0.085 : 0);
  const lean = state.lean;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(lean * 0.16);
  // bayangan + glow listrik
  ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.beginPath(); ctx.ellipse(0, -bh * 0.02, bw * 0.55, bh * 0.055, 0, 0, 7); ctx.fill();
  if (state.speed > 8) {
    ctx.strokeStyle = 'rgba(182,255,60,.55)'; ctx.lineWidth = 3;
    for (const dx of [-0.34, 0.34]) { ctx.beginPath(); ctx.moveTo(bw * dx, -bh * 0.1); ctx.lineTo(bw * dx * 1.25, bh * 0.04); ctx.stroke(); }
  }
  const vehBase = state.vehicle;
  const cust = state.custom || {};
  const veh = { ...vehBase, color: cust.bike || vehBase.color, helmet: cust.helmet || vehBase.helmet, jacket: cust.jacket || vehBase.jacket };
  // roda belakang
  ctx.fillStyle = '#0f172a'; rr(ctx, -bw * 0.13, -bh * 0.34, bw * 0.26, bh * 0.34, bw * 0.12); ctx.fill();
  ctx.fillStyle = '#334155'; rr(ctx, -bw * 0.06, -bh * 0.3, bw * 0.12, bh * 0.26, bw * 0.05); ctx.fill();
  // bodi motor listrik (tanpa knalpot!)
  ctx.fillStyle = veh.color;
  ctx.beginPath();
  ctx.moveTo(-bw * 0.42, -bh * 0.18); ctx.quadraticCurveTo(-bw * 0.46, -bh * 0.52, -bw * 0.2, -bh * 0.58);
  ctx.lineTo(bw * 0.2, -bh * 0.58); ctx.quadraticCurveTo(bw * 0.46, -bh * 0.52, bw * 0.42, -bh * 0.18);
  ctx.quadraticCurveTo(0, -bh * 0.06, -bw * 0.42, -bh * 0.18); ctx.fill();
  // strip baterai menyala
  ctx.fillStyle = veh.accent; rr(ctx, -bw * 0.3, -bh * 0.42, bw * 0.6, bh * 0.07, bh * 0.03); ctx.fill();
  // lampu belakang LED
  ctx.fillStyle = '#ff2d55'; rr(ctx, -bw * 0.2, -bh * 0.56, bw * 0.4, bh * 0.045, bh * 0.02); ctx.fill();
  // kaki pengendara
  ctx.strokeStyle = '#1e293b'; ctx.lineWidth = bw * 0.17; ctx.lineCap = 'round';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * bw * 0.18, -bh * 0.62); ctx.lineTo(s * bw * 0.44, -bh * 0.3); ctx.stroke(); }
  // jaket / punggung
  ctx.fillStyle = veh.jacket;
  ctx.beginPath();
  ctx.moveTo(-bw * 0.4, -bh * 0.6); ctx.quadraticCurveTo(-bw * 0.44, -bh * 1.02, -bw * 0.24, -bh * 1.08);
  ctx.lineTo(bw * 0.24, -bh * 1.08); ctx.quadraticCurveTo(bw * 0.44, -bh * 1.02, bw * 0.4, -bh * 0.6);
  ctx.quadraticCurveTo(0, -bh * 0.52, -bw * 0.4, -bh * 0.6); ctx.fill();
  // reflektif punggung + logo petir
  ctx.fillStyle = veh.accent; rr(ctx, -bw * 0.3, -bh * 0.78, bw * 0.6, bh * 0.045, bh * 0.02); ctx.fill();
  ctx.font = `${bh * 0.17}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const DECAL_EMOJI = { petir: '⚡', bintang: '⭐', garland: '🎄', api: '🔥', hati: '💙' };
  ctx.fillText(DECAL_EMOJI[cust.decal] || '⚡', 0, -bh * 0.94);
  // lengan ke setang + spion
  ctx.strokeStyle = veh.jacket; ctx.lineWidth = bw * 0.15;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * bw * 0.36, -bh * 1.0); ctx.lineTo(s * bw * 0.58, -bh * 0.72); ctx.stroke(); }
  ctx.fillStyle = '#0f172a';
  for (const s of [-1, 1]) { rr(ctx, s * bw * 0.62 - bw * 0.09, -bh * 0.86, bw * 0.18, bh * 0.09, bw * 0.04); ctx.fill(); }
  // helm
  ctx.fillStyle = veh.helmet; ctx.beginPath(); ctx.arc(0, -bh * 1.24, bw * 0.31, Math.PI, 0); ctx.fill();
  rr(ctx, -bw * 0.31, -bh * 1.25, bw * 0.62, bh * 0.16, bw * 0.08); ctx.fill();
  ctx.fillStyle = veh.color; rr(ctx, -bw * 0.31, -bh * 1.18, bw * 0.62, bh * 0.05, bh * 0.02); ctx.fill();
  // topi Santa di atas helm (cuaca Natal)
  if ((state.weather || 'natal') === 'natal') {
  ctx.fillStyle = '#c81e2b';
  ctx.beginPath();
  ctx.moveTo(-bw * 0.3, -bh * 1.42);
  ctx.quadraticCurveTo(-bw * 0.05, -bh * 1.78, bw * 0.34, -bh * 1.66);
  ctx.quadraticCurveTo(bw * 0.52, -bh * 1.6, bw * 0.46, -bh * 1.44);
  ctx.quadraticCurveTo(bw * 0.1, -bh * 1.36, -bw * 0.3, -bh * 1.42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  rr(ctx, -bw * 0.34, -bh * 1.47, bw * 0.7, bh * 0.075, bh * 0.035); ctx.fill();
  ctx.beginPath(); ctx.arc(bw * 0.47, -bh * 1.42, bw * 0.1, 0, 7); ctx.fill();
  }
  // syal merah berkibar
  ctx.strokeStyle = '#c81e2b'; ctx.lineWidth = bw * 0.13; ctx.lineCap = 'round';
  const wave = Math.sin(state.time * 9) * bw * 0.05;
  ctx.beginPath(); ctx.moveTo(-bw * 0.12, -bh * 1.1);
  ctx.quadraticCurveTo(-bw * 0.5, -bh * 1.02 + wave, -bw * 0.72, -bh * 0.88 + wave); ctx.stroke();
  ctx.fillStyle = '#ffffff'; rr(ctx, -bw * 0.24, -bh * 1.14, bw * 0.48, bh * 0.055, bh * 0.025); ctx.fill();
  // garland lampu di bodi motor
  const cols = ['#ff4757', '#ffd32a', '#2ed573', '#54a0ff'];
  for (let li = 0; li < 5; li++) {
    ctx.fillStyle = cols[li % 4];
    ctx.beginPath(); ctx.arc(-bw * 0.32 + li * bw * 0.16, -bh * 0.5 + Math.sin(li * 1.4 + state.time * 3) * bh * 0.012, bw * 0.035, 0, 7); ctx.fill();
  }
  ctx.restore();
}

// ---------- Edisi Natal: helper gambar ----------
export function drawStar(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

export function drawGift(ctx, cx, baseY, size, boxColor, ribbonColor) {
  const x = cx - size / 2, y = baseY - size * 0.82;
  ctx.fillStyle = boxColor; rr(ctx, x, y, size, size * 0.82, size * 0.06); ctx.fill();
  ctx.fillStyle = ribbonColor;
  ctx.fillRect(cx - size * 0.09, y, size * 0.18, size * 0.82);
  rr(ctx, x - size * 0.05, y - size * 0.14, size * 1.1, size * 0.18, size * 0.05); ctx.fill();
  // pita
  ctx.strokeStyle = ribbonColor; ctx.lineWidth = Math.max(1.5, size * 0.07);
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(cx + dir * size * 0.17, y - size * 0.22, size * 0.16, size * 0.09, dir * 0.6, 0, 7); ctx.stroke();
  }
}

function drawChristmasTree(ctx, x, baseY, s, idx) {
  ctx.fillStyle = '#78350f'; ctx.fillRect(x - 5 * s, baseY - 26 * s, 10 * s, 26 * s);
  const tiers = [[64, 26], [50, 62], [36, 98]];
  for (const [halfW, lift] of tiers) {
    ctx.fillStyle = '#0e7a3d';
    ctx.beginPath();
    ctx.moveTo(x - halfW * s, baseY - lift * s);
    ctx.lineTo(x + halfW * s, baseY - lift * s);
    ctx.lineTo(x, baseY - (lift + 52) * s);
    ctx.closePath(); ctx.fill();
    // salju di tepi daun
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath();
    ctx.moveTo(x - halfW * s, baseY - lift * s);
    ctx.lineTo(x + halfW * s, baseY - lift * s);
    ctx.lineTo(x + halfW * 0.7 * s, baseY - (lift + 9) * s);
    ctx.lineTo(x - halfW * 0.7 * s, baseY - (lift + 9) * s);
    ctx.closePath(); ctx.fill();
  }
  // ornamen + lampu kelap-kelip
  const cols = ['#ff4757', '#ffd32a', '#54a0ff', '#ff9ff3'];
  for (let i = 0; i < 9; i++) {
    const oy = baseY - (38 + i * 12) * s;
    const spread = (56 - i * 5) * s;
    const ox = x + (seeded(idx * 13 + i * 7) - 0.5) * 2 * spread * 0.8;
    ctx.fillStyle = cols[(i + Math.abs(idx)) % 4];
    ctx.beginPath(); ctx.arc(ox, oy, Math.max(1.2, 4 * s), 0, 7); ctx.fill();
  }
  drawStar(ctx, x, baseY - 158 * s, Math.max(3, 13 * s), '#ffd32a');
  drawGift(ctx, x - 30 * s, baseY, 24 * s, '#c81e2b', '#ffd32a');
  drawGift(ctx, x + 30 * s, baseY, 20 * s, '#0b6bff', '#ffffff');
}

// Salju jatuh: jumlah dibatasi biar HP tetap ringan.
export function drawSnow(ctx, state) {
  if (state.reducedMotion) return;
  const { w, h } = state.view;
  const scale = [0.35, 0.65, 1][state.qLevel ?? 1];
  const count = Math.max(14, Math.floor(Math.min(90, Math.max(36, w / 14)) * scale));
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  for (let i = 0; i < count; i++) {
    const speed = 26 + seeded(i * 1.3) * 46;
    const drift = Math.sin(state.time * (0.7 + seeded(i * 2.1)) + i) * 14;
    const x = ((seeded(i * 5.7) * w + drift + state.time * 8) % (w + 20) + w + 20) % (w + 20) - 10;
    const y = ((seeded(i * 8.3) * h + state.time * speed) % (h + 12) + h + 12) % (h + 12) - 6;
    const r = 1.1 + seeded(i * 4.9) * 2.4;
    ctx.globalAlpha = 0.45 + seeded(i * 6.1) * 0.55;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------- Update balap v1.5: pohon jalan, rambu, rival, polisi, ghost, cuaca ----------
function drawRoadTree(ctx, x, baseY, s, idx, scene) {
  ctx.fillStyle = '#5b3a1e'; ctx.fillRect(x - 4 * s, baseY - 42 * s, 8 * s, 42 * s);
  const greens = scene === 'puncak' ? ['#14532d', '#16a34a'] : ['#166534', '#22c55e'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = greens[i % 2];
    ctx.beginPath();
    ctx.arc(x + (seeded(idx * 7 + i) - 0.5) * 26 * s, baseY - (58 + i * 22) * s, (30 - i * 6) * s, 0, 7);
    ctx.fill();
  }
  if (scene === 'puncak') { // barisan teh pendek di kaki pohon
    ctx.fillStyle = '#15803d';
    ctx.beginPath(); ctx.ellipse(x, baseY - 4 * s, 44 * s, 12 * s, 0, 0, 7); ctx.fill();
  }
}

function drawRouteSign(ctx, x, baseY, s, scene) {
  const LABEL = { sudirman: 'BUSWAY', antasari: 'FLYOVER', jagorawi: 'TOL →', pantura: 'AWAS TRUK', puncak: 'PUNCAK' };
  ctx.fillStyle = '#334155'; ctx.fillRect(x - 3 * s, baseY - 78 * s, 6 * s, 78 * s);
  ctx.fillStyle = scene === 'jagorawi' ? '#065f46' : '#0b1f4a';
  rr(ctx, x - 52 * s, baseY - 118 * s, 104 * s, 42 * s, 6 * s); ctx.fill();
  ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = Math.max(1, 2.5 * s); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = `900 ${Math.max(6, 17 * s)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(LABEL[scene] || 'NYELIP', x, baseY - 97 * s, 96 * s);
  if (scene === 'jagorawi') { // gerbang tol mini
    ctx.fillStyle = 'rgba(100,116,139,.9)';
    ctx.fillRect(x - 70 * s, baseY - 8 * s, 140 * s, 8 * s);
  }
}

// Pembalap AI / ghost: motor + rider tampak belakang, versi ringkas drawPlayer.
export function drawRider(ctx, state, r, opts = {}) {
  const z = opts.z;
  if (z < -8 || z > 280) return;
  const pr = project(state, r.x, Math.max(z, 0));
  if (pr.p < 0.03) return;
  const bw = Math.min(pr.roadHalf * 0.3, state.view.h * 0.17) * (opts.scale || 1);
  const bh = bw * 1.55;
  const x = pr.x, y = pr.y;
  ctx.save();
  if (opts.alpha) ctx.globalAlpha = opts.alpha;
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  ctx.beginPath(); ctx.ellipse(x, y, bw * 0.55, bh * 0.055, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#0f172a'; rr(ctx, x - bw * 0.13, y - bh * 0.34, bw * 0.26, bh * 0.34, bw * 0.12); ctx.fill();
  if (r.cat === 'mobil') { // rival mobil: bodi lebar
    ctx.fillStyle = r.color; rr(ctx, x - bw * 0.95, y - bh * 0.78, bw * 1.9, bh * 0.72, bw * 0.18); ctx.fill();
    ctx.fillStyle = '#172554'; rr(ctx, x - bw * 0.7, y - bh * 0.72, bw * 1.4, bh * 0.3, bw * 0.12); ctx.fill();
    ctx.fillStyle = '#ef4444';
    rr(ctx, x - bw * 0.88, y - bh * 0.28, bw * 0.3, bh * 0.09, 3); ctx.fill();
    rr(ctx, x + bw * 0.58, y - bh * 0.28, bw * 0.3, bh * 0.09, 3); ctx.fill();
    ctx.restore(); return;
  }
  if (r.cat === 'santa' || r.cat === 'rusa' || r.cat === 'sepeda') {
    ctx.font = `${bh * 0.95}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(r.cat === 'santa' ? '🛷' : r.cat === 'rusa' ? '🦌' : '🚲', x, y - bh * 0.55);
    if (opts.label && bw > 26) {
      ctx.font = `900 ${Math.max(9, bw * 0.3)}px system-ui, sans-serif`;
      const tw = ctx.measureText(opts.label).width + 14;
      ctx.fillStyle = 'rgba(11,31,74,.85)'; rr(ctx, x - tw / 2, y - bh * 1.62, tw, bw * 0.42, 8); ctx.fill();
      ctx.fillStyle = '#ffd32a'; ctx.fillText(opts.label, x, y - bh * 1.62 + bw * 0.22);
    }
    ctx.restore(); return;
  }
  ctx.fillStyle = r.color;
  ctx.beginPath();
  ctx.moveTo(x - bw * 0.42, y - bh * 0.18); ctx.quadraticCurveTo(x - bw * 0.46, y - bh * 0.52, x - bw * 0.2, y - bh * 0.58);
  ctx.lineTo(x + bw * 0.2, y - bh * 0.58); ctx.quadraticCurveTo(x + bw * 0.46, y - bh * 0.52, x + bw * 0.42, y - bh * 0.18);
  ctx.quadraticCurveTo(x, y - bh * 0.06, x - bw * 0.42, y - bh * 0.18); ctx.fill();
  ctx.fillStyle = '#ff2d55'; rr(ctx, x - bw * 0.2, y - bh * 0.56, bw * 0.4, bh * 0.045, bh * 0.02); ctx.fill();
  ctx.strokeStyle = '#1e293b'; ctx.lineWidth = Math.max(1, bw * 0.17); ctx.lineCap = 'round';
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + sd * bw * 0.18, y - bh * 0.62); ctx.lineTo(x + sd * bw * 0.44, y - bh * 0.3); ctx.stroke(); }
  ctx.fillStyle = r.jacket || '#334155';
  ctx.beginPath();
  ctx.moveTo(x - bw * 0.4, y - bh * 0.6); ctx.quadraticCurveTo(x - bw * 0.44, y - bh * 1.02, x - bw * 0.24, y - bh * 1.08);
  ctx.lineTo(x + bw * 0.24, y - bh * 1.08); ctx.quadraticCurveTo(x + bw * 0.44, y - bh * 1.02, x + bw * 0.4, y - bh * 0.6);
  ctx.quadraticCurveTo(x, y - bh * 0.52, x - bw * 0.4, y - bh * 0.6); ctx.fill();
  ctx.strokeStyle = r.jacket || '#334155'; ctx.lineWidth = Math.max(1, bw * 0.15);
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + sd * bw * 0.36, y - bh * 1.0); ctx.lineTo(x + sd * bw * 0.58, y - bh * 0.72); ctx.stroke(); }
  ctx.fillStyle = r.helmet || '#f8fafc';
  ctx.beginPath(); ctx.arc(x, y - bh * 1.24, bw * 0.31, Math.PI, 0); ctx.fill();
  rr(ctx, x - bw * 0.31, y - bh * 1.25, bw * 0.62, bh * 0.16, bw * 0.08); ctx.fill();
  ctx.fillStyle = r.color; rr(ctx, x - bw * 0.31, y - bh * 1.18, bw * 0.62, bh * 0.05, bh * 0.02); ctx.fill();
  if (opts.label && bw > 26) {
    ctx.font = `900 ${Math.max(9, bw * 0.3)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(opts.label).width + 14;
    ctx.fillStyle = 'rgba(11,31,74,.85)'; rr(ctx, x - tw / 2, y - bh * 1.62, tw, bw * 0.42, 8); ctx.fill();
    ctx.fillStyle = '#ffd32a'; ctx.fillText(opts.label, x, y - bh * 1.62 + bw * 0.22);
  }
  ctx.restore();
}

// Polisi balap: motor patroli putih-biru, lampu merah-biru berkedip.
export function drawPolice(ctx, state, pol) {
  const z = pol.z;
  if (z < -14 || z > 280) return;
  drawRider(ctx, state, { x: pol.x, color: '#f8fafc', helmet: '#1d4ed8', jacket: '#1e3a8a' },
    { z: Math.max(z, 0), label: '🚔 POLISI', scale: 1.08 });
  const pr = project(state, pol.x, Math.max(z, 0));
  const bw = Math.min(pr.roadHalf * 0.3, state.view.h * 0.17);
  const flash = Math.floor(state.time * 6) % 2 === 0;
  ctx.fillStyle = flash ? 'rgba(239,68,68,.95)' : 'rgba(239,68,68,.25)';
  ctx.beginPath(); ctx.arc(pr.x - bw * 0.34, pr.y - bw * 1.05, Math.max(2, bw * 0.13), 0, 7); ctx.fill();
  ctx.fillStyle = flash ? 'rgba(59,130,246,.25)' : 'rgba(59,130,246,.95)';
  ctx.beginPath(); ctx.arc(pr.x + bw * 0.34, pr.y - bw * 1.05, Math.max(2, bw * 0.13), 0, 7); ctx.fill();
  if (flash) {
    ctx.fillStyle = 'rgba(239,68,68,.14)';
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y, bw * 1.5, bw * 0.4, 0, 0, 7); ctx.fill();
  }
}

// Overlay cuaca + turbo: hujan, kabut, gelap malam + lampu depan, speed lines.
export function drawWeatherFx(ctx, state) {
  const { w, h } = state.view;
  const weather = state.weather || 'natal';
  if (weather === 'hujan' && !state.reducedMotion) {
    ctx.strokeStyle = 'rgba(191,219,254,.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    const count = Math.max(24, Math.floor(Math.min(130, w / 9) * [0.35, 0.65, 1][state.qLevel ?? 1]));
    for (let i = 0; i < count; i++) {
      const rx = ((seeded(i * 3.3) * w + state.time * 130) % (w + 60)) - 30;
      const ry = ((seeded(i * 7.9) * h + state.time * 620) % (h + 40)) - 20;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 17);
    }
    ctx.stroke();
  }
  if (weather === 'kabut') {
    const fog = ctx.createLinearGradient(0, h * 0.08, 0, h * 0.72);
    fog.addColorStop(0, 'rgba(226,232,240,.92)');
    fog.addColorStop(0.55, 'rgba(226,232,240,.55)');
    fog.addColorStop(1, 'rgba(226,232,240,0)');
    ctx.fillStyle = fog; ctx.fillRect(0, 0, w, h * 0.72);
  }
  if (weather === 'malam') {
    ctx.fillStyle = 'rgba(2,6,23,.34)'; ctx.fillRect(0, 0, w, h);
    // kerucut lampu depan pemain
    const pr = project(state, state.playerX, 0);
    const y = h * 0.985 - (w < h ? h * 0.085 : 0);
    const grad = ctx.createRadialGradient(pr.x, y - h * 0.2, 10, pr.x, y - h * 0.2, h * 0.55);
    grad.addColorStop(0, 'rgba(253,224,71,.30)'); grad.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(pr.x, y - h * 0.22, w * 0.3, h * 0.34, 0, 0, 7); ctx.fill();
  }
  if (state.boosting && !state.reducedMotion) { // speed lines turbo
    ctx.strokeStyle = 'rgba(255,211,42,.65)'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i < [10, 18, 26][state.qLevel ?? 1]; i++) {
      const a = seeded(i * 5.1) * Math.PI * 2;
      const r0 = Math.min(w, h) * (0.34 + seeded(i * 2.7) * 0.2);
      const r1 = r0 + 34 + seeded(i) * 46;
      const cxp = w / 2, cyp = h * 0.55;
      ctx.moveTo(cxp + Math.cos(a) * r0, cyp + Math.sin(a) * r0 * 0.72);
      ctx.lineTo(cxp + Math.cos(a) * r1, cyp + Math.sin(a) * r1 * 0.72);
    }
    ctx.stroke();
    const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(124,45,18,.4)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  }
  if (state.drafting && state.mode === 'playing') { // garis slipstream
    const pr = project(state, state.playerX, 0);
    ctx.strokeStyle = 'rgba(56,189,248,.75)'; ctx.lineWidth = 2.5;
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(pr.x + sd * pr.roadHalf * 0.16, h * 0.94);
      ctx.quadraticCurveTo(pr.x + sd * pr.roadHalf * 0.24, h * 0.66, pr.x + sd * pr.roadHalf * 0.1, h * 0.46);
      ctx.stroke();
    }
  }
}

// Kendaraan pemain non-motor: mobil / sepeda / sleigh Santa / rusa.
export function drawPlayerAlt(ctx, state) {
  const { w, h } = state.view;
  const pr = project(state, state.playerX, 0);
  const cat = state.vehicle.cat;
  const cust = state.custom || {};
  const color = cust.bike || state.vehicle.color;
  const jacket = cust.jacket || state.vehicle.jacket;
  const helmet = cust.helmet || state.vehicle.helmet;
  const bw = Math.min(pr.roadHalf * 0.3, h * 0.17) * (cat === 'mobil' ? 1.9 : 1.15);
  const bh = bw * (cat === 'mobil' ? 0.85 : 1.35);
  const x = pr.x;
  const baseY = h * 0.985 - (w < h ? h * 0.085 : 0);
  const hover = (cat === 'santa' && state.boosting) ? bh * 0.34
    : (cat === 'rusa' && state.boosting) ? Math.abs(Math.sin(state.time * 7)) * bh * 0.3 : 0;
  const y = baseY - hover;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(state.lean * 0.1);
  // bayangan di aspal (tetap di tanah saat melayang/lompat)
  ctx.fillStyle = 'rgba(0,0,0,.32)';
  ctx.beginPath(); ctx.ellipse(0, hover - bh * 0.02, bw * 0.6, bh * 0.055, 0, 0, 7); ctx.fill();
  if (cat === 'mobil') {
    ctx.fillStyle = '#111827';
    for (const dx of [-0.46, 0.34]) { rr(ctx, bw * dx, -bh * 0.22, bw * 0.14, bh * 0.22, bw * 0.04); ctx.fill(); }
    ctx.fillStyle = color; rr(ctx, -bw * 0.52, -bh * 0.92, bw * 1.04, bh * 0.86, bw * 0.14); ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,.35)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#172554'; rr(ctx, -bw * 0.38, -bh * 0.84, bw * 0.76, bh * 0.34, bw * 0.08); ctx.fill();
    // karangan Natal di kaca belakang
    ctx.strokeStyle = '#0e7a3d'; ctx.lineWidth = bw * 0.05;
    ctx.beginPath(); ctx.arc(0, -bh * 0.62, bw * 0.13, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ef4444';
    for (const dx of [-0.46, 0.3]) { rr(ctx, bw * dx, -bh * 0.3, bw * 0.16, bh * 0.1, 3); ctx.fill(); }
    ctx.fillStyle = '#f8fafc'; rr(ctx, -bw * 0.17, -bh * 0.3, bw * 0.34, bh * 0.12, 2); ctx.fill();
    ctx.fillStyle = '#111827'; ctx.font = `700 ${bw * 0.09}px ui-monospace, monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('B 25 EV', 0, -bh * 0.24);
    ctx.font = `${bh * 0.2}px system-ui, sans-serif`; ctx.fillText('🎄', 0, -bh * 0.98);
  } else if (cat === 'sepeda') {
    const pedal = Math.sin(state.time * (2 + state.speed * 0.22));
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = bw * 0.09;
    ctx.beginPath(); ctx.arc(0, -bh * 0.16, bw * 0.3, 0, 7); ctx.stroke(); // roda belakang
    ctx.strokeStyle = color; ctx.lineWidth = bw * 0.11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -bh * 0.16); ctx.lineTo(-bw * 0.06, -bh * 0.62); ctx.lineTo(bw * 0.3, -bh * 0.78); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-bw * 0.34, -bh * 0.8); ctx.lineTo(bw * 0.34, -bh * 0.8); ctx.stroke(); // setang
    // kaki mengayuh
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = bw * 0.16;
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sd * bw * 0.16, -bh * 0.78);
      ctx.lineTo(sd * bw * 0.3, -bh * (0.42 + pedal * sd * 0.12)); ctx.stroke();
    }
    // jaket + helm + topi Santa
    ctx.fillStyle = jacket;
    ctx.beginPath();
    ctx.moveTo(-bw * 0.38, -bh * 0.74); ctx.quadraticCurveTo(-bw * 0.42, -bh * 1.14, -bw * 0.22, -bh * 1.2);
    ctx.lineTo(bw * 0.22, -bh * 1.2); ctx.quadraticCurveTo(bw * 0.42, -bh * 1.14, bw * 0.38, -bh * 0.74);
    ctx.quadraticCurveTo(0, -bh * 0.66, -bw * 0.38, -bh * 0.74); ctx.fill();
    ctx.strokeStyle = jacket; ctx.lineWidth = bw * 0.14;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * bw * 0.34, -bh * 1.12); ctx.lineTo(sd * bw * 0.4, -bh * 0.82); ctx.stroke(); }
    ctx.fillStyle = helmet; ctx.beginPath(); ctx.arc(0, -bh * 1.36, bw * 0.3, Math.PI, 0); ctx.fill();
    rr(ctx, -bw * 0.3, -bh * 1.37, bw * 0.6, bh * 0.15, bw * 0.08); ctx.fill();
    drawSantaHat(ctx, bw, bh, 1.36);
    ctx.font = `${bh * 0.16}px system-ui, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText({ petir: '⚡', bintang: '⭐', garland: '🎄', api: '🔥', hati: '💙' }[cust.decal] || '⚡', 0, -bh * 1.02);
  } else if (cat === 'santa') {
    // kereta luncur: runner emas, bodi merah, karung hadiah, Santa melambai
    ctx.strokeStyle = '#f5b301'; ctx.lineWidth = bw * 0.07; ctx.lineCap = 'round';
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sd * bw * 0.42, -bh * 0.04);
      ctx.quadraticCurveTo(sd * bw * 0.5, -bh * 0.2, sd * bw * 0.34, -bh * 0.26); ctx.stroke();
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-bw * 0.55, -bh * 0.24); ctx.quadraticCurveTo(-bw * 0.6, -bh * 0.62, -bw * 0.34, -bh * 0.68);
    ctx.lineTo(bw * 0.34, -bh * 0.68); ctx.quadraticCurveTo(bw * 0.6, -bh * 0.62, bw * 0.55, -bh * 0.24);
    ctx.quadraticCurveTo(0, -bh * 0.12, -bw * 0.55, -bh * 0.24); ctx.fill();
    ctx.fillStyle = '#f5b301'; rr(ctx, -bw * 0.55, -bh * 0.7, bw * 1.1, bh * 0.07, bh * 0.03); ctx.fill();
    drawGift(ctx, -bw * 0.34, -bh * 0.62, bw * 0.34, '#0e7a3d', '#ffd32a');
    drawGift(ctx, bw * 0.36, -bh * 0.62, bw * 0.3, '#0b6bff', '#ffffff');
    // Santa
    ctx.fillStyle = '#c81e2b';
    ctx.beginPath(); ctx.ellipse(0, -bh * 0.92, bw * 0.34, bh * 0.3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; rr(ctx, -bw * 0.06, -bh * 1.18, bw * 0.12, bh * 0.5, bw * 0.05); ctx.fill();
    ctx.fillStyle = '#fcd7b0'; ctx.beginPath(); ctx.arc(0, -bh * 1.3, bw * 0.24, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, -bh * 1.16, bw * 0.22, bh * 0.14, 0, 0, 7); ctx.fill(); // jenggot
    drawSantaHat(ctx, bw * 0.85, bh, 1.42);
    const wave = Math.sin(state.time * 6) * 0.35;
    ctx.strokeStyle = '#c81e2b'; ctx.lineWidth = bw * 0.15;
    ctx.beginPath(); ctx.moveTo(bw * 0.3, -bh * 1.05);
    ctx.lineTo(bw * (0.62 + wave * 0.2), -bh * (1.42 + wave * 0.1)); ctx.stroke(); // tangan melambai
    ctx.beginPath(); ctx.moveTo(-bw * 0.3, -bh * 1.05); ctx.lineTo(-bw * 0.52, -bh * 0.78); ctx.stroke();
    if (state.boosting) { // kilau sihir saat melayang
      ctx.font = `${bh * 0.2}px system-ui, sans-serif`; ctx.textAlign = 'center';
      ctx.fillText('✨', -bw * 0.62, -bh * 0.3); ctx.fillText('✨', bw * 0.62, -bh * 0.42);
    }
  } else if (cat === 'rusa') {
    const gallop = Math.sin(state.time * (4 + state.speed * 0.16));
    // kaki
    ctx.strokeStyle = color === '#e2e8f0' ? '#94a3b8' : '#6b3410'; ctx.lineWidth = bw * 0.13; ctx.lineCap = 'round';
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sd * bw * 0.2, -bh * 0.42);
      ctx.lineTo(sd * bw * 0.3, -bh * (0.08 + Math.max(0, gallop * sd) * 0.14)); ctx.stroke();
    }
    // badan
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(0, -bh * 0.62, bw * 0.46, bh * 0.34, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, -bh * 0.5, bw * 0.3, bh * 0.18, 0, 0, 7); ctx.fill();
    // pelana merah + lonceng
    ctx.fillStyle = '#c81e2b'; rr(ctx, -bw * 0.3, -bh * 0.94, bw * 0.6, bh * 0.16, bw * 0.07); ctx.fill();
    ctx.font = `${bh * 0.16}px system-ui, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('🔔', -bw * 0.42, -bh * 0.78); ctx.fillText('🔔', bw * 0.42, -bh * 0.78);
    // kepala + tanduk + hidung
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, -bh * 1.08, bw * 0.27, 0, 7); ctx.fill();
    ctx.strokeStyle = '#a16207'; ctx.lineWidth = bw * 0.07;
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sd * bw * 0.14, -bh * 1.28);
      ctx.quadraticCurveTo(sd * bw * 0.42, -bh * 1.52, sd * bw * 0.5, -bh * 1.74);
      ctx.moveTo(sd * bw * 0.3, -bh * 1.44); ctx.lineTo(sd * bw * 0.52, -bh * 1.5);
      ctx.moveTo(sd * bw * 0.42, -bh * 1.58); ctx.lineTo(sd * bw * 0.62, -bh * 1.62);
      ctx.stroke();
    }
    ctx.fillStyle = state.vehicle.id === 'rusa-rudolph' ? '#ef4444' : '#334155';
    ctx.beginPath(); ctx.arc(0, -bh * 1.02, bw * 0.09, 0, 7); ctx.fill();
    ctx.fillStyle = '#111827';
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(sd * bw * 0.13, -bh * 1.14, bw * 0.035, 0, 7); ctx.fill(); }
    // rider Santa kecil di pelana
    ctx.fillStyle = '#c81e2b';
    ctx.beginPath(); ctx.ellipse(0, -bh * 1.06, bw * 0.24, bh * 0.22, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fcd7b0'; ctx.beginPath(); ctx.arc(0, -bh * 1.34, bw * 0.17, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, -bh * 1.24, bw * 0.16, bh * 0.1, 0, 0, 7); ctx.fill();
    drawSantaHat(ctx, bw * 0.62, bh, 1.44);
  }
  ctx.restore();
}

function drawSantaHat(ctx, bw, bh, top) {
  ctx.fillStyle = '#c81e2b';
  ctx.beginPath();
  ctx.moveTo(-bw * 0.3, -bh * top);
  ctx.quadraticCurveTo(-bw * 0.05, -bh * (top + 0.34), bw * 0.34, -bh * (top + 0.22));
  ctx.quadraticCurveTo(bw * 0.52, -bh * (top + 0.16), bw * 0.46, -bh * top);
  ctx.quadraticCurveTo(bw * 0.1, -bh * (top - 0.06), -bw * 0.3, -bh * top);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  rr(ctx, -bw * 0.34, -bh * (top + 0.05), bw * 0.7, bh * 0.07, bh * 0.03); ctx.fill();
  ctx.beginPath(); ctx.arc(bw * 0.47, -bh * top, bw * 0.1, 0, 7); ctx.fill();
}
