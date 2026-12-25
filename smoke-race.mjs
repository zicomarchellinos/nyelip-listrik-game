// Smoke test mode balap v1.5: turnamen, rute, turbo, cuaca, upgrade,
// tantangan harian, ghost, polisi, kustomisasi, FPS+koneksi, kualitas,
// controller responsive, dan memastikan Mode Survival sudah hilang.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const base = process.argv[2] || 'http://localhost:5178/';
const outDir = process.env.HOME + '/workspace/your_files/nyelip-listrik/';
const chrome = spawn(process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell',
  ['--headless', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=9345', '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 40; i++) { try { targets = await (await fetch('http://localhost:9345/json')).json(); break; } catch { await sleep(250); } }
const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const errs = []; let pass = 0, fail = 0;
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errs.push('EXCEPTION: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errs.push('LOG: ' + m.params.entry.text);
};
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) errs.push('EVAL: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300));
  return r.result?.result?.value;
};
const key = async (code, down = true) => send('Input.dispatchKeyEvent', { type: down ? 'keyDown' : 'keyUp', code, key: code });
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(outDir + name, Buffer.from(s.result.data, 'base64')); console.log('shot:', name); };
const check = (label, ok, extra = '') => { console.log(ok ? 'PASS' : 'FAIL', label, extra); ok ? pass++ : fail++; };

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('Network.enable');
await send('Page.navigate', { url: base });
for (let i = 0; i < 24; i++) { if (await ev('window.__nyelipReady===true')) break; await sleep(400); }
await ev('localStorage.clear()');
await send('Page.reload');
for (let i = 0; i < 24; i++) { if (await ev('window.__nyelipReady===true')) break; await sleep(400); }
await sleep(900);
check('ready', await ev('window.__nyelipReady===true'));
check('title Chainly Games', (await ev('document.title')).includes('Chainly Games'), await ev('document.title'));
check('menu brand ChainlyRacing', (await ev('document.querySelector(".brand").textContent')).includes('Chainly'));
await sleep(1000);
check('loading dismissed to hub', await ev('!document.getElementById("loading") && !document.getElementById("hub").hidden'));
check('hub list 13 games', await ev('document.querySelectorAll("[data-hub-card]").length') === 13);
await ev('document.querySelector("[data-hub-play=racing]").click()'); await sleep(400);
check('hub -> racing menu', await ev('!document.getElementById("menu").hidden && document.getElementById("hub").hidden'));
check('no survival UI', await ev('!document.getElementById("modeSurvivalBtn") && !document.getElementById("survivalHud") && !document.getElementById("survivalPad") && !document.body.textContent.includes("Mode Survival")'));
check('race modes 4', await ev('document.querySelectorAll("#raceModeGrid .mode-card").length') === 4);
check('routes 6', await ev('document.querySelectorAll("#routeGrid .route-card").length') === 6);
check('weather chips 6', await ev('document.querySelectorAll("#weatherRow .weather-chip").length') === 6);
check('quality chips 4', await ev('document.querySelectorAll("#qualityRow .weather-chip").length') === 4);
check('vehicle cards motor 6', await ev('document.querySelectorAll("#vehicleGrid .card").length') === 6, await ev('__game.vehicle.cat+"/"+document.querySelectorAll("#vehicleGrid .card").length'));
check('mini games button', await ev('document.getElementById("miniGamesBtn")?.getAttribute("href")==="minigames/"'));
check('vehicle categories 5', await ev('document.querySelectorAll("[data-vehicle-cat]").length') === 5);
await sleep(1200);
const fpsText = await ev('document.getElementById("fpsVal").textContent');
check('FPS indicator >0', /\d+ FPS/.test(fpsText) && parseInt(fpsText) > 0, fpsText);
const netText = await ev('document.getElementById("netVal").textContent');
check('net indicator online', netText.includes('Online'), netText);
await ev('window.dispatchEvent(new Event("offline")); Object.defineProperty(navigator,"onLine",{get:()=>false,configurable:true}); window.__nyelipPerf.renderNet()');
check('offline indicator', (await ev('document.getElementById("netVal").textContent')).includes('Offline'));
await ev('Object.defineProperty(navigator,"onLine",{get:()=>true,configurable:true}); window.dispatchEvent(new Event("online"))');
await ev('document.getElementById("perfBtn").click()');
check('perf toggle hides', await ev('document.getElementById("perfHud").style.display==="none"'));
await ev('document.getElementById("perfBtn").click()');
check('perf toggle shows', await ev('document.getElementById("perfHud").style.display!=="none"'));
await shot('race-menu.png');

// Garasi: upgrade + kustomisasi persistence
await ev('__game.wallet=2000000');
await ev('document.getElementById("garageBtn").click()'); await sleep(300);
check('garage open + wallet', await ev('!document.getElementById("garageOverlay").hidden && document.getElementById("garageWallet").textContent.includes("2.000.000")'));
await ev('document.querySelector("[data-upgrade=motor]").click()'); await sleep(200);
check('upgrade motor Lv2 + wallet deducted', await ev('__game.upgrades.motor===2 && __game.wallet===1925000'),
  await ev('JSON.stringify({lv:__game.upgrades.motor,w:__game.wallet})'));
await ev('document.querySelector("[data-custom-key=bike][data-custom-val=\'#c81e2b\']").click()');
await ev('document.querySelector("[data-decal=api]").click()');
await ev('document.querySelector("[data-horn=lonceng]").click()');
check('customization applied', await ev('__game.custom.bike==="#c81e2b" && __game.custom.decal==="api" && __game.custom.horn==="lonceng"'));
await ev('document.getElementById("garageCloseBtn").click()');
await send('Page.reload');
for (let i = 0; i < 24; i++) { if (await ev('window.__nyelipReady===true')) break; await sleep(400); }
check('upgrade+custom persist after reload', await ev('__game.upgrades.motor===2 && __game.custom.bike==="#c81e2b" && __game.wallet===1925000'));

// Turnamen di rute Sudirman cuaca hujan
await ev('document.querySelector("[data-race-mode=turnamen]").click()');
await ev('document.querySelector("[data-route=sudirman]").click()');
await ev('document.querySelector("[data-weather=hujan]").click()');
await ev('document.getElementById("startBtn").click()'); await sleep(400);
check('tournament playing rain sudirman', await ev('__game.mode==="playing" && __game.raceMode==="turnamen" && __game.route.id==="sudirman" && __game.weather==="hujan" && __game.rivals.length===7'));
check('pos HUD + rival bar', await ev('!document.getElementById("posBox").hidden && !document.getElementById("rivalBar").hidden'));
await key('ArrowUp'); await sleep(2200);
const st1 = await ev('({speed:Math.round(__game.speed),dist:Math.round(__game.distance),pos:__game.racePos,rivalDist:Math.round(Math.max(...__game.rivals.map(r=>r.dist)))})');
check('driving + rivals move', st1.speed > 40 && st1.dist > 30 && st1.rivalDist > 0, JSON.stringify(st1));
// slipstream + turbo
await ev('(()=>{__game.speed=90; __game.playerX=0.375; __game.turbo=20; __game.traffic=[{kind:"car",label:"",w:0.62,x:0.375,z:15,color:"#fff",speed:88,plate:"B 1 EV",counted:true}];})()');
await sleep(900);
check('slipstream charges turbo', await ev('__game.turbo>24'), 'turbo=' + await ev('Math.round(__game.turbo)'));
await ev('__game.traffic=[]; __game.turbo=80');
const spdBefore = await ev('__game.speed');
await key('ShiftLeft'); await sleep(900);
check('turbo boost drains + speed up', await ev('__game.boosting===true && __game.turbo<80') && await ev('__game.speed') >= spdBefore,
  'speed ' + Math.round(spdBefore) + '->' + Math.round(await ev('__game.speed')));
await key('ShiftLeft', false); await key('ArrowUp', false);
await shot('race-tournament-rain.png');
// polisi wanted + chase
await ev('__game.speed=120; __game.distance=__game.route.meters*0.3-30');
await key('ArrowUp'); await sleep(700); await key('ArrowUp', false);
check('razia speeding wanted + police', await ev('__game.wanted>=1 && !!__game.police'),
  await ev('JSON.stringify({w:__game.wanted,pol:!!__game.police})'));
check('wanted stars HUD', (await ev('document.getElementById("raceWanted").textContent')).includes('★'));
// finis turnamen -> podium + reward
const walletBefore = await ev('__game.wallet');
await ev('__game.wanted=0; __game.police=null; __game.battery=90; __game.health=3; __game.distance=__game.route.meters-25; __game.speed=110; __game.traffic=[]');
await key('ArrowUp');
for (let i = 0; i < 20; i++) { if (await ev('__game.mode==="over"')) break; await sleep(300); }
await key('ArrowUp', false);
check('tournament finish podium', await ev('__game.mode==="over"') && (await ev('document.getElementById("overText").textContent')).includes('Hasil turnamen'));
check('reward paid', await ev('__game.wallet') > walletBefore, walletBefore + '->' + await ev('__game.wallet'));
check('best time + ghost saved', await ev('!!__game.bestTimes.sudirman && (__game.ghostStore.sudirman||[]).length>3'));
await shot('race-podium.png');

// Time trial ghost + delta
await ev('document.getElementById("changeBtn").click()'); await sleep(300);
await ev('document.querySelector("[data-race-mode=timetrial]").click()');
await ev('document.querySelector("[data-weather=malam]").click()');
await ev('document.getElementById("startBtn").click()'); await sleep(400);
check('timetrial ghost loaded night', await ev('__game.raceMode==="timetrial" && !!__game.ghost && __game.weather==="malam"'));
await key('ArrowUp'); await sleep(1600); await key('ArrowUp', false);
check('ghost delta computed', await ev('__game.ghostDelta!==null'), 'delta=' + await ev('__game.ghostDelta'));

// Tantangan harian
await key('KeyP'); await sleep(200); await key('KeyP', false);
check('pause works', await ev('__game.mode==="paused"'));
await ev('document.getElementById("quitBtn").click()'); await sleep(300);
await ev('document.querySelector("[data-race-mode=harian]").click()'); await sleep(200);
check('daily card shown + route forced', await ev('!document.getElementById("dailyCard").hidden && __game.route.id===__game.daily.routeId'),
  await ev('__game.daily.label'));
await ev('document.querySelector("[data-weather=kabut]").click()');
await ev('document.getElementById("startBtn").click()'); await sleep(400);
check('daily race fog playing', await ev('__game.mode==="playing" && __game.weather==="kabut"'));

// Controller multi-touch: gas+kanan+turbo, lepas satu
await ev('__game.controllerOn=true; document.getElementById("padBtn").click(); document.getElementById("padBtn").click()');
const padTest = await ev(`(() => {
  const fire=(id,type,pid)=>{const el=document.getElementById(id);const r=el.getBoundingClientRect();
    el.dispatchEvent(new PointerEvent(type,{pointerId:pid,pointerType:'touch',bubbles:true,buttons:type==='pointerup'?0:1,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));};
  fire('btnGas','pointerdown',11); fire('btnRight','pointerdown',12); fire('btnTurbo','pointerdown',13);
  const all = __game.touch.gas && __game.touch.right && __game.touch.turbo;
  fire('btnGas','pointerup',11);
  const after = !__game.touch.gas && __game.touch.right && __game.touch.turbo;
  // geser jempol kanan -> kiri (slide antar tombol)
  fire('btnLeft','pointerenter',12);
  const slid = __game.touch.left && !__game.touch.right;
  window.dispatchEvent(new PointerEvent('pointerup',{pointerId:12,bubbles:true}));
  window.dispatchEvent(new PointerEvent('pointerup',{pointerId:13,bubbles:true}));
  const cleared = !__game.touch.left && !__game.touch.turbo;
  return {all, after, slid, cleared};
})()`);
check('controller multitouch gas+steer+turbo', padTest.all && padTest.after, JSON.stringify(padTest));
check('controller slide + release no stuck', padTest.slid && padTest.cleared, JSON.stringify(padTest));
// analog steering ramp
await ev('__game.speed=80; __game.steerVal=0');
await key('ArrowRight'); await sleep(130);
const steerMid = await ev('__game.steerVal');
await sleep(500);
const steerFull = await ev('__game.steerVal');
await key('ArrowRight', false);
check('analog steering progressive', steerMid > 0.1 && steerMid < 1 && steerFull > 0.9, steerMid.toFixed(2) + '->' + steerFull.toFixed(2));

// Mobile viewport + landscape + CPU throttle FPS jujur
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send('Page.reload');
for (let i = 0; i < 24; i++) { if (await ev('window.__nyelipReady===true')) break; await sleep(400); }
check('mobile ready no overflow', await ev('window.__nyelipReady===true && document.documentElement.scrollWidth<=window.innerWidth+2'), await ev('document.documentElement.scrollWidth+"/"+window.innerWidth'));
await ev('document.querySelector("[data-race-mode=turnamen]").click(); document.querySelector("[data-weather=natal]").click(); document.getElementById("startBtn").click()');
await sleep(600);
check('mobile controller visible', await ev('!document.getElementById("controller").hidden && !!document.getElementById("btnTurbo")'));
await shot('race-mobile.png');
await send('Emulation.setCPUThrottlingRate', { rate: 4 });
await key('ArrowUp'); await sleep(3000); await key('ArrowUp', false);
const fpsThrottled = await ev('__game.fps');
console.log('FPS headless mobile 4x CPU throttle:', fpsThrottled, '| qLevel:', await ev('__game.qLevel'), '| dpr cap canvas:', await ev('__game.view.w'), 'x', await ev('__game.view.h'));
check('fps measured under throttle', typeof fpsThrottled === 'number' && fpsThrottled > 0, String(fpsThrottled));
await send('Emulation.setCPUThrottlingRate', { rate: 1 });
await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
await sleep(700);
check('landscape playing no stuck input', await ev('__game.mode==="playing" && !__game.touch.gas && !__game.touch.turbo'));
await shot('race-landscape.png');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await sleep(500);
check('rotate back portrait ok', await ev('__game.mode==="playing"'));

// Kategori kendaraan: mobil/sepeda/santa/rusa
await key('KeyP'); await sleep(200); await key('KeyP', false);
await ev('document.getElementById("quitBtn").click()'); await sleep(300);
for (const cat of ['mobil', 'sepeda', 'santa', 'rusa']) {
  await ev(`document.querySelector("[data-vehicle-cat=${'$'}{cat}]").click()`.replace('${cat}', cat));
  await sleep(150);
  const cards = await ev('document.querySelectorAll("#vehicleGrid .card").length');
  await ev('document.querySelector("[data-race-mode=bebas]").click()');
  await ev('document.getElementById("startBtn").click()'); await sleep(350);
  await key('ArrowUp'); await sleep(1400);
  const st = await ev('({cat:__game.vehicle.cat,speed:Math.round(__game.speed),dist:Math.round(__game.distance),mode:__game.mode})');
  check(`category ${cat} drives`, st.cat === cat && st.mode === 'playing' && st.speed > 8 && cards >= 2, JSON.stringify(st) + ' cards=' + cards);
  if (cat === 'santa' || cat === 'rusa') {
    await ev('__game.turbo=90; __game.speed=Math.max(__game.speed,60)');
    await key('ShiftLeft'); await sleep(500);
    check(`${cat} turbo airborne`, await ev('__game.boosting===true'));
    await shot(`race-${cat}.png`);
    await key('ShiftLeft', false);
  }
  await key('ArrowUp', false);
  await key('KeyP'); await sleep(200); await key('KeyP', false);
  await ev('document.getElementById("quitBtn").click()'); await sleep(300);
}
check('vehicle choice persists', await ev('JSON.parse(localStorage.getItem("nyelipRaceProfile")).vehicleId===__game.vehicle.id'));

// Cek versi: sama -> terbaru tanpa reload; baru -> clear cache + reload; gagal -> pesan
await ev('document.getElementById("versionMenuBtn").click()'); await sleep(700);
check('version same latest toast', (await ev('document.getElementById("toast").textContent')).includes('Sudah versi terbaru'));
const verTest = await ev(`(async () => {
  const realFetch = window.fetch; let reloaded = null;
  window.__nyelipReload = (u) => { reloaded = u; };
  window.fetch = async () => ({ ok: true, json: async () => ({ version: '9.9.9', buildId: 'test-new-build' }) });
  const r1 = await window.__checkVersion(true);
  const badge = document.getElementById('versionBtn').classList.contains('has-update');
  window.fetch = async () => { throw new Error('offline'); };
  const r2 = await window.__checkVersion(true);
  const failToast = document.getElementById('toast').textContent;
  window.fetch = realFetch; delete window.__nyelipReload;
  return { update: r1.update, reloaded, badge, failToast, err: !!r2.error };
})()`);
check('version newer clears+reloads', verTest.update && verTest.badge && String(verTest.reloaded).includes('test-new-build'), JSON.stringify(verTest));
check('version fetch fail message', verTest.err && verTest.failToast.includes('Gagal cek versi'), verTest.failToast);
check('app version 4.1.0', await ev('__game.appVersion==="4.1.0"'));

console.log(`\nTOTAL ${pass} PASS / ${fail} FAIL`);
console.log('ERRORS:', errs.length ? errs.join('\n') : '(tidak ada)');
ws.close(); chrome.kill();
process.exit(fail || errs.length ? 1 : 0);
