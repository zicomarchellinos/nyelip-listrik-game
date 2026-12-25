// Rendering canvas original: jalan pseudo-3D, kendaraan tampak belakang.
import { BILLBOARDS } from './data.js';

export function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function seeded(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }

export function project(state, laneX, z) {
  const { w, h } = state.view;
  const horizon = h * 0.36;
  const p = 1 / (1 + Math.max(z, -4) * 0.055);
  const y = horizon + (h * 1.02 - horizon) * p;
  const curve = Math.sin((state.distance + z) / 420) * w * 0.055 * (1 - p);
  const roadHalf = w * (0.055 + 0.44 * p);
  const cx = w / 2 + curve;
  return { x: cx + laneX * roadHalf, y, p, roadHalf, cx, horizon };
}

export function drawScene(ctx, state) {
  const { w, h } = state.view;
  // Langit sore Jakarta
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.42);
  sky.addColorStop(0, '#7dd3fc'); sky.addColorStop(0.65, '#bae6fd'); sky.addColorStop(1, '#fef3c7');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h * 0.42);
  ctx.fillStyle = '#fff7cc'; ctx.beginPath(); ctx.arc(w * 0.82, h * 0.11, Math.min(w, h) * 0.045, 0, 7); ctx.fill();
  // Gedung jauh (parallax pelan)
  const off = (state.distance * 0.6) % 140;
  for (let i = -1; i < w / 70 + 2; i++) {
    const bx = i * 70 - off, bh = 46 + seeded(i + Math.floor(state.distance / 140)) * 95;
    ctx.fillStyle = i % 2 ? '#94a3b8' : '#a8bdd3';
    ctx.fillRect(bx, h * 0.36 - bh, 54, bh);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (let wy = 8; wy < bh - 8; wy += 14) for (let wx = 7; wx < 46; wx += 13)
      if (seeded(i * 31 + wy + wx) > 0.45) ctx.fillRect(bx + wx, h * 0.36 - bh + wy, 6, 7);
  }
  // Tanah / trotoar
  ctx.fillStyle = '#65a30d'; ctx.fillRect(0, h * 0.36, w, h * 0.64);
  ctx.fillStyle = '#84cc16'; ctx.fillRect(0, h * 0.36, w, h * 0.05);

  // Jalan: strip per segmen biar garis & trotoar bergerak
  const seg = 12, rows = 26;
  for (let i = rows - 1; i >= 0; i--) {
    const z1 = i * seg - (state.distance % seg), z2 = z1 + seg;
    const a = project(state, 0, z1), b = project(state, 0, z2);
    const alt = Math.floor((state.distance + z1) / seg) % 2 === 0;
    // trotoar
    ctx.fillStyle = alt ? '#d6d3d1' : '#b91c1c';
    quad(ctx, a.cx - a.roadHalf * 1.22, a.y, a.cx + a.roadHalf * 1.22, a.y, b.cx + b.roadHalf * 1.22, b.y, b.cx - b.roadHalf * 1.22, b.y);
    // aspal
    ctx.fillStyle = alt ? '#3f4756' : '#454e5e';
    quad(ctx, a.cx - a.roadHalf, a.y, a.cx + a.roadHalf, a.y, b.cx + b.roadHalf, b.y, b.cx - b.roadHalf, b.y);
    // garis lajur putus-putus
    if (alt) {
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      for (const lx of [-0.75, 0, 0.75]) {
        const p1 = project(state, lx, z1 + 2), p2 = project(state, lx, z1 + seg - 2);
        const lw = Math.max(1, 5 * p1.p);
        quad(ctx, p1.x - lw / 2, p1.y, p1.x + lw / 2, p1.y, p2.x + lw / 2, p2.y, p2.x - lw / 2, p2.y);
      }
    }
    // garis tepi kuning
    ctx.fillStyle = '#facc15';
    for (const lx of [-1.48, 1.48]) {
      const p1 = project(state, lx, z1), p2 = project(state, lx, z2), lw = Math.max(1, 4 * p1.p);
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
  // Pohon, tiang, billboard & pilar layang bergantian tiap 60 m
  const base = Math.floor(state.distance / 60);
  for (let i = 14; i >= 0; i--) {
    const idx = base + i;
    const z = idx * 60 - state.distance;
    if (z < -10 || z > 300) continue;
    for (const side of [-1, 1]) {
      const pr = project(state, side * 2.05, z);
      const s = pr.p;
      if (s < 0.04) continue;
      const kind = (idx + (side > 0 ? 2 : 0)) % 5;
      if (kind === 0) { // billboard
        const bw = 150 * s, bh = 62 * s;
        ctx.fillStyle = '#334155'; ctx.fillRect(pr.x - 3 * s, pr.y - 95 * s, 6 * s, 95 * s);
        ctx.fillStyle = side < 0 ? '#0b1f4a' : '#065f46'; rr(ctx, pr.x - bw / 2, pr.y - 95 * s - bh, bw, bh, 6 * s); ctx.fill();
        ctx.fillStyle = '#b6ff3c'; ctx.font = `800 ${Math.max(6, 17 * s)}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(BILLBOARDS[Math.abs(idx) % BILLBOARDS.length], pr.x, pr.y - 95 * s - bh / 2, bw * 0.92);
      } else if (kind === 1) { // pohon
        ctx.fillStyle = '#78350f'; ctx.fillRect(pr.x - 4 * s, pr.y - 55 * s, 8 * s, 55 * s);
        ctx.fillStyle = '#15803d';
        for (const [dx, dy, r] of [[0, -78, 34], [-24, -58, 24], [24, -58, 24]]) {
          ctx.beginPath(); ctx.arc(pr.x + dx * s, pr.y + dy * s, r * s, 0, 7); ctx.fill();
        }
      } else if (kind === 2) { // tiang lampu
        ctx.strokeStyle = '#475569'; ctx.lineWidth = Math.max(1, 5 * s);
        ctx.beginPath(); ctx.moveTo(pr.x, pr.y); ctx.lineTo(pr.x, pr.y - 120 * s);
        ctx.lineTo(pr.x - side * 42 * s, pr.y - 120 * s); ctx.stroke();
        ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(pr.x - side * 44 * s, pr.y - 118 * s, 6 * s, 0, 7); ctx.fill();
      } else if (kind === 3 && side < 0) { // pilar layang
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
  }
}

export function drawTrafficVehicle(ctx, state, v) {
  const pr = project(state, v.x, v.z);
  if (pr.p < 0.03 || v.z < -8) return;
  const unit = Math.min(state.view.w, 760);
  const vw = v.w * unit * 0.46 * pr.p;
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
  // lampu belakang + plat
  ctx.fillStyle = '#ef4444';
  rr(ctx, x + vw * 0.05, y + vh * 0.72, vw * 0.16, vh * 0.09, 3); ctx.fill();
  rr(ctx, x + vw * 0.79, y + vh * 0.72, vw * 0.16, vh * 0.09, 3); ctx.fill();
  if (vw > 40) {
    ctx.fillStyle = '#f8fafc'; rr(ctx, pr.x - vw * 0.17, y + vh * 0.74, vw * 0.34, vh * 0.11, 2); ctx.fill();
    ctx.fillStyle = '#111827'; ctx.font = `700 ${vw * 0.075}px ui-monospace, monospace`;
    ctx.fillText(v.plate, pr.x, y + vh * 0.8);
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
  const s = Math.min(state.view.w, 760) * 0.16 * pr.p;
  const bob = Math.sin(state.time * 5 + pk.z) * s * 0.12;
  ctx.fillStyle = 'rgba(182,255,60,.28)'; ctx.beginPath(); ctx.arc(pr.x, pr.y - s * 0.7 + bob, s * 0.62, 0, 7); ctx.fill();
  ctx.fillStyle = '#0b1f4a'; rr(ctx, pr.x - s * 0.42, pr.y - s * 1.05 + bob, s * 0.84, s * 0.62, s * 0.14); ctx.fill();
  ctx.fillStyle = '#b6ff3c'; rr(ctx, pr.x - s * 0.34, pr.y - s * 0.97 + bob, s * 0.68, s * 0.46, s * 0.1); ctx.fill();
  ctx.fillStyle = '#0b1f4a'; ctx.font = `900 ${s * 0.52}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('⚡', pr.x, pr.y - s * 0.72 + bob);
}

export function drawPlayer(ctx, state) {
  const { w, h } = state.view;
  const pr = project(state, state.playerX, 0);
  const unit = Math.min(w, 760);
  const bw = unit * 0.155, bh = bw * 1.55;
  const x = pr.x, y = h * 0.985;
  const lean = state.lean;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(lean * 0.16);
  // bayangan + glow listrik
  ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.beginPath(); ctx.ellipse(0, -bh * 0.02, bw * 0.55, bh * 0.055, 0, 0, 7); ctx.fill();
  if (state.speed > 8) {
    ctx.strokeStyle = 'rgba(182,255,60,.55)'; ctx.lineWidth = 3;
    for (const dx of [-0.34, 0.34]) { ctx.beginPath(); ctx.moveTo(bw * dx, -bh * 0.1); ctx.lineTo(bw * dx * 1.25, bh * 0.04); ctx.stroke(); }
  }
  const veh = state.vehicle;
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
  ctx.fillText('⚡', 0, -bh * 0.94);
  // lengan ke setang + spion
  ctx.strokeStyle = veh.jacket; ctx.lineWidth = bw * 0.15;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * bw * 0.36, -bh * 1.0); ctx.lineTo(s * bw * 0.58, -bh * 0.72); ctx.stroke(); }
  ctx.fillStyle = '#0f172a';
  for (const s of [-1, 1]) { rr(ctx, s * bw * 0.62 - bw * 0.09, -bh * 0.86, bw * 0.18, bh * 0.09, bw * 0.04); ctx.fill(); }
  // helm
  ctx.fillStyle = veh.helmet; ctx.beginPath(); ctx.arc(0, -bh * 1.24, bw * 0.31, Math.PI, 0); ctx.fill();
  rr(ctx, -bw * 0.31, -bh * 1.25, bw * 0.62, bh * 0.16, bw * 0.08); ctx.fill();
  ctx.fillStyle = veh.color; rr(ctx, -bw * 0.31, -bh * 1.18, bw * 0.62, bh * 0.05, bh * 0.02); ctx.fill();
  ctx.restore();
}
