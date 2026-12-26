// Smoke ChainlySpin+Slots & 4 game baru (Draw/Color/Horror/FPS) v6.5.0
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const base = process.argv[2] || 'http://localhost:5217/nyelip-listrik/';
const outDir = process.env.HOME + '/workspace/your_files/nyelip-listrik/';
const chrome = spawn(process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell',
  ['--headless', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=9351', '--window-size=390,844', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 40; i++) { try { targets = await (await fetch('http://localhost:9351/json')).json(); break; } catch { await sleep(250); } }
const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const errs = []; let pass = 0, fail = 0;
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errs.push('EXCEPTION: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon|chainlysso|mqtt|ERR_/.test(m.params.entry.text)) errs.push('LOG: ' + m.params.entry.text);
};
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) errs.push('EVAL: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  return r.result?.result?.value;
};
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(outDir + name, Buffer.from(s.result.data, 'base64')); console.log('shot:', name); };
const check = (label, ok, extra = '') => { console.log(ok ? 'PASS' : 'FAIL', label, extra); ok ? pass++ : fail++; };
const nav = async (url, readyExpr) => { await send('Page.navigate', { url }); for (let i=0;i<30;i++){ if (await ev(readyExpr)) break; await sleep(300);} await sleep(500); };

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

// HUB
await nav(base, 'window.__nyelipReady===true');
await ev('localStorage.clear()'); await send('Page.reload'); await sleep(1800);
check('hub 19 kartu', await ev('document.querySelectorAll("#hubGames .hub-card").length') === 19, String(await ev('document.querySelectorAll("#hubGames .hub-card").length')));
check('kartu spin/draw/color/horror/fps ada', await ev(`['spin','draw','color','horror','fps'].every(i=>!!document.querySelector('[data-hub-card="'+i+'"]'))`));
check('kategori kreatif/horror/keberuntungan', await ev(`['kreatif','horror','keberuntungan'].every(c=>!!document.querySelector('[data-hub-cat="'+c+'"]'))`));
check('reward estimate spin', await ev(`document.querySelector('[data-hub-card="spin"]').textContent.includes('jackpot')`));
await shot('hub-19games-mobile.png');
// klik kartu spin -> navigasi
await ev(`document.querySelector('[data-hub-play="spin"]').click()`);
await sleep(1200);
check('klik kartu spin membuka spin/', (await ev('location.pathname')).endsWith('/spin/'), await ev('location.href'));

// SPIN WHEEL
await ev('localStorage.clear()'); await send('Page.reload'); await sleep(900);
check('spin gratis awal 3', await ev('window.__chainlySpin.state().freeLeft') === 3);
const bal0 = await ev('ChainlyWallet.balance()');
const wheelRes = await ev('window.__chainlySpin.spinWheel(8)'); // Rp10.000
check('roda Rp10.000 exact', wheelRes && wheelRes.amount === 10000 && wheelRes.balance === bal0 + 10000, JSON.stringify(wheelRes));
check('free spin berkurang', await ev('window.__chainlySpin.state().freeLeft') === 2);
check('modal hasil tampil', await ev('!document.getElementById("resultModal").hidden && document.getElementById("resultPrize").textContent.includes("10.000")'));
await shot('spin-wheel-mobile.png');
await ev('document.getElementById("resultClose").click()');
await ev('window.__chainlySpin.spinWheel(1)'); await ev('document.getElementById("resultClose").click()');
await ev('window.__chainlySpin.spinWheel(7)'); await ev('document.getElementById("resultClose").click()');
check('spin habis -> tombol disabled', await ev('document.getElementById("spinBtn").disabled') === true);
check('spin habis -> spinWheel null', await ev('window.__chainlySpin.spinWheel(8)') === null);
// tukar poin
await ev(`ChainlyWallet.credit(0,150,'test poin','spin')`);
await ev('document.getElementById("buySpinBtn").click()'); await sleep(300);
check('tukar 100 poin = 1 extra spin', await ev('window.__chainlySpin.state().extraSpins') === 1 && await ev('ChainlyWallet.points()') >= 50);

// SLOTS
await ev('window.__chainlySpin.setMode("slots")'); await sleep(400);
await shot('spin-slots-mobile.png');
const bal1 = await ev('ChainlyWallet.balance()');
const slotWin = await ev(`(()=>{const S=window.__chainlySpin.SYMBOLS;window.__chainlySpin.setBet(1000);return window.__chainlySpin.spinSlots([S[6],S[6],S[6]])})()`);
check('slots jackpot 777 = 50x exact', slotWin && slotWin.payout === 50000 && slotWin.balance === bal1 - 1000 + 50000, JSON.stringify(slotWin));
const bal2 = await ev('ChainlyWallet.balance()');
const slotLose = await ev(`(()=>{const S=window.__chainlySpin.SYMBOLS;return window.__chainlySpin.spinSlots([S[0],S[1],S[2]])})()`);
check('slots kalah debit exact', slotLose && slotLose.payout === 0 && slotLose.balance === bal2 - 1000, JSON.stringify(slotLose));
const slotPair = await ev(`(()=>{const S=window.__chainlySpin.SYMBOLS;return window.__chainlySpin.spinSlots([S[2],S[2],S[0]])})()`);
check('slots sepasang x1 balik modal', slotPair && slotPair.payout === 1000, JSON.stringify(slotPair));
await ev(`(()=>{const p=JSON.parse(localStorage.getItem('nyelipRaceProfile')||'{}');p.wallet=100;localStorage.setItem('nyelipRaceProfile',JSON.stringify(p));window.__chainlySpin.setBet(10000)})()`);
check('slots saldo kurang diblokir', await ev('window.__chainlySpin.spinSlots()') === null);
check('riwayat spin tercatat', await ev('window.__chainlySpin.state().history.length') >= 5);

// DRAW
await nav(base + 'draw/', '!!window.__chainlyDraw');
await ev('localStorage.clear()'); await send('Page.reload'); await sleep(800);
await ev(`window.__chainlyDraw.stroke(100,100,500,300);window.__chainlyDraw.stroke(500,300,800,150);window.__chainlyDraw.stroke(200,500,700,520)`);
await shot('draw-mobile.png');
console.log('...menunggu durasi minimum reward draw 8.5 dtk');
await sleep(8600);
const drawRes = await ev('window.__chainlyDraw.save()');
check('draw simpan + galeri + reward', drawRes && drawRes.gallery === 1 && drawRes.reward && drawRes.reward.ok && drawRes.reward.amount > 0, JSON.stringify(drawRes));

// COLOR
await nav(base + 'color/', '!!window.__chainlyColor');
const balC = await ev('ChainlyWallet.balance()');
await ev('window.__chainlyColor.fillAll()'); await sleep(400);
check('color 100% + reward masuk', await ev('window.__chainlyColor.progress()') === 100 && await ev('ChainlyWallet.balance()') > balC);
await shot('color-mobile.png');
await ev(`window.__chainlyColor.loadScene('motor')`);
check('color ganti scene motor 0%', await ev('window.__chainlyColor.progress()') === 0);

// HORROR
await nav(base + 'horror/', '!!window.__chainlyHorror');
await ev('window.__chainlyHorror.start()'); await sleep(600);
await shot('horror-mobile.png');
const balH = await ev('ChainlyWallet.balance()');
await ev('window.__chainlyHorror.win()'); await sleep(500);
check('horror kabur + overlay + reward', await ev('!document.getElementById("endOverlay").hidden') && await ev('ChainlyWallet.balance()') > balH);
await ev('document.getElementById("nextBtn").click()'); await sleep(400);
check('horror level 2', await ev('window.__chainlyHorror.state().level') === 2);
const livesBefore = await ev('window.__chainlyHorror.state().lives');
await ev('window.__chainlyHorror.catchMe()'); await sleep(900);
check('horror tertangkap nyawa -1', await ev('window.__chainlyHorror.state().lives') === livesBefore - 1);

// FPS
await nav(base + 'fps/', '!!window.__chainlyFps');
await ev('window.__chainlyFps.start()'); await sleep(600);
await ev(`(()=>{const s=window.__chainlyFps.state();s.player.dir=-Math.PI/2;s.enemies[0].x=s.player.x;s.enemies[0].y=s.player.y-2;})()`);
await sleep(300); await shot('fps-mobile.png');
const fpsHit = await ev('window.__chainlyFps.shoot()');
check('fps tembak kena', fpsHit && fpsHit.hit === true, JSON.stringify(fpsHit));
await sleep(350); await ev('window.__chainlyFps.shoot()'); await sleep(350);
const fpsKill = await ev('window.__chainlyFps.shoot()');
check('fps robot kalah + skor', await ev('window.__chainlyFps.state().kills') >= 1, JSON.stringify(fpsKill));
const balF = await ev('ChainlyWallet.balance()');
await ev('window.__chainlyFps.hurt(999)'); await sleep(500);
check('fps game over + reward', await ev('!document.getElementById("endOverlay").hidden') && await ev('ChainlyWallet.balance()') > balF);

// regresi hub + wallet
await nav(base, 'window.__nyelipReady===true'); await sleep(600);
check('regresi hub render + wallet', await ev('!!window.ChainlyWallet && document.querySelectorAll("#hubGames .hub-card").length===19'));
check('versi 6.5.0 di hub', await ev('document.getElementById("hubVersionBtn").textContent.includes("6.5.0")'));

console.log('\n=== ' + pass + ' PASS / ' + fail + ' FAIL ===');
console.log('console errors:', errs.length ? errs.slice(0, 8) : 'none');
chrome.kill();
process.exit(fail || errs.length ? 1 : 0);
