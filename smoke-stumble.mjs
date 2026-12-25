// Smoke test Santa Stumble Party v5.2.0
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const base = process.argv[2] || 'http://localhost:5178/';
const outDir = process.env.HOME + '/workspace/your_files/nyelip-listrik/';
const chrome = spawn(process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell',
  ['--headless', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=9351', '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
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
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/peerjs|unpkg|ERR_/i.test(m.params.entry.text)) errs.push('LOG: ' + m.params.entry.text);
};
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) errs.push('EVAL ['+expr.slice(0,80)+']: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300));
  return r.result?.result?.value;
};
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(outDir + name, Buffer.from(s.result.data, 'base64')); console.log('shot:', name); };
const check = (label, ok, extra = '') => { console.log(ok ? 'PASS' : 'FAIL', label, extra); ok ? pass++ : fail++; };

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
// Hub: 14 games incl stumble
await send('Page.navigate', { url: base });
await sleep(3500);
check('hub 14 games', await ev('document.querySelectorAll("[data-hub-card]").length') === 14, await ev('document.querySelectorAll("[data-hub-card]").length'));
check('stumble card', await ev('!!document.querySelector("[data-hub-card=stumble]")'));
check('version 6.3.0', await ev('window.__game && __game.appVersion') === '6.3.0', await ev('window.__game && __game.appVersion'));
// Stumble lobby
await send('Page.navigate', { url: base + 'stumble/' });
await sleep(1500);
check('lobby visible', await ev('!document.getElementById("lobby").hidden'));
check('quality select exists', await ev('!!document.getElementById("qualitySel")'));
await ev('(()=>{const q=document.getElementById("qualitySel");q.value="ringan";q.dispatchEvent(new Event("change"));})()');
check('quality ringan persists', await ev('localStorage.getItem("stumbleQuality")') === 'ringan');
check('quality ringan DPR 1', await ev('__stumble.quality().dpr') === 1, await ev('JSON.stringify(__stumble.quality())'));
await ev('__stumble.setQuality("auto")');
check('costumes 4', await ev('document.querySelectorAll("#costumes .chip").length') === 4);
await ev('document.querySelector("[data-costume=elf]").click()');
check('costume select persists', await ev('localStorage.getItem("stumbleCostume")') === 'elf');
check('map cards 5 (acak+4)', await ev('document.querySelectorAll("#maps .mapcard").length') === 5);
await ev('document.querySelector("[data-map=pabrik]").click()');
check('map pick persists', await ev('localStorage.getItem("stumbleMap")') === 'pabrik');
check('accessories 6', await ev('document.querySelectorAll("#accessories .chip").length') === 6);
await ev('document.querySelector("[data-acc=crown]").click()');
check('accessory persists', await ev('localStorage.getItem("stumbleAccessory")') === 'crown');
check('char preview visible', await ev('document.getElementById("previewFace").textContent.length>0 && document.getElementById("previewAcc").textContent.includes("👑")'));
check('howto visible', await ev('document.querySelectorAll(".howto span").length') >= 4);
await shot('stumble-lobby.png');
// Start bots match
await ev('document.getElementById("botsBtn").click()');
await sleep(400);
check('16 racers', await ev('__stumble.state.racers.length') === 16);
check('countdown', await ev('__stumble.state.screen') === 'countdown');
await sleep(3600);
check('playing', await ev('__stumble.state.screen') === 'playing', await ev('__stumble.state.screen'));
check('round1 map pabrik', await ev('__stumble.state.course.map.id') === 'pabrik', await ev('__stumble.state.course.map.id'));
check('conveyor/gear obstacles exist', await ev('__stumble.state.course.obstacles.some(o=>o.type==="gear") && __stumble.state.course.platforms.some(p=>p.type==="conveyor")'));
// Pause/resume
await ev('__stumble.pauseGame()');
check('pause works', await ev('__stumble.state.screen') === 'paused' && await ev('!document.getElementById("pausePanel").hidden'));
await ev('document.getElementById("resumeBtn").click()');
check('resume works', await ev('__stumble.state.screen') === 'playing');
// Move forward with W
await ev('dispatchEvent(new KeyboardEvent("keydown",{key:"w"}))');
await sleep(1800);
const z1 = await ev('__stumble.player.z');
check('player moves forward', z1 > 4, 'z=' + z1);
const botZ = await ev('Math.max(...__stumble.state.racers.filter(r=>!r.isPlayer).map(r=>r.z))');
check('bots race', botZ > 4, 'botZ=' + botZ);
// Jump
await ev('dispatchEvent(new KeyboardEvent("keydown",{key:" "}))');
await sleep(350);
check('jump airborne or vy', await ev('__stumble.player.y > 0.15 || __stumble.player.vy > 0'), await ev('__stumble.player.y'));
await ev('dispatchEvent(new KeyboardEvent("keyup",{key:" "}))');
// Dive
await sleep(900);
const vzBefore = await ev('__stumble.player.vz');
await ev('dispatchEvent(new KeyboardEvent("keydown",{key:"Shift"}))');
await sleep(300);
check('dive boosts', await ev('__stumble.player.vz') > vzBefore, vzBefore + '->' + await ev('__stumble.player.vz'));
await ev('dispatchEvent(new KeyboardEvent("keyup",{key:"Shift"}));dispatchEvent(new KeyboardEvent("keyup",{key:"w"}))');
await shot('stumble-play.png');
// Obstacle knockback: place player at hammer
await ev('(()=>{const o=__stumble.state.course.obstacles.find(o=>o.type==="gear");__stumble.player.z=o.z;__stumble.player.x=o.x;__stumble.player.y=0;__stumble.player.tumble=0;__stumble.player.invuln=0;__stumble.player.vy=0;__stumble.player.vx=0;__stumble.player.vz=0;})()');
await sleep(250);
check('obstacle knockback/tumble or moved', await ev('__stumble.player.tumble>0 || Math.abs(__stumble.player.vx)>1'), await ev('__stumble.player.tumble'));
// Respawn on fall
await ev('__stumble.player.y=-8;__stumble.player.checkpoint=20;');
await sleep(400);
check('fall respawn checkpoint', await ev('__stumble.player.z>=19 && __stumble.player.y>-1'), await ev('__stumble.player.z'));
// Qualify round 1: teleport player to finish, bots fill quota
await ev('__stumble.setPlayerZ(__stumble.state.course.L+1)');
await sleep(600);
check('player finished round1', await ev('__stumble.player.finished') === true);
await ev('__stumble.state.racers.filter(r=>!r.isPlayer).slice(0,7).forEach(r=>r.z=__stumble.state.course.L+1)');
await sleep(3200);
check('advanced to round 2', await ev('__stumble.state.round') === 2, await ev('__stumble.state.round + "/" + __stumble.state.screen'));
check('round2 racers 8', await ev('__stumble.state.racers.length') === 8, await ev('__stumble.state.racers.length'));
// Fast-forward to final: finish round2 then final win
await sleep(3600);
await ev('__stumble.setPlayerZ(__stumble.state.course.L+1);__stumble.state.racers.filter(r=>!r.isPlayer).slice(0,3).forEach(r=>r.z=__stumble.state.course.L+1)');
await sleep(3200);
check('advanced to final round 3', await ev('__stumble.state.round') === 3, await ev('__stumble.state.round'));
await sleep(3600);
await ev('__stumble.setPlayerZ(__stumble.state.course.L+1)');
await sleep(900);
check('result podium', await ev('__stumble.state.screen') === 'result' && await ev('!document.getElementById("resultPanel").hidden'));
check('winner crown', (await ev('document.getElementById("resultTitle").textContent')).includes('JUARA'));
check('high score saved', await ev('JSON.parse(localStorage.getItem("santaMiniScores")||"{}").stumble>0'));
await shot('stumble-podium.png');
check('final map pohon', await ev('__stumble.state.course.map.id') === 'pohon', await ev('__stumble.state.course.map.id'));
// Rematch langsung main lagi
await ev('document.getElementById("rematchBtn").click()');
await sleep(500);
check('rematch starts round1', await ev('__stumble.state.round') === 1 && await ev('__stumble.state.racers.length') === 16);
// Spectate tereliminasi: 8 bot finis duluan, player belum
await sleep(3600);
await ev('__stumble.state.racers.filter(r=>!r.isPlayer).slice(0,8).forEach(r=>r.z=__stumble.state.course.L+1)');
await sleep(800);
check('eliminated spectate', await ev('__stumble.state.spectate') === true && await ev('getComputedStyle(document.getElementById("spectateBar")).display') === 'flex', await ev('__stumble.state.spectate'));
await ev('document.getElementById("skipBtn").click()');
await sleep(600);
check('skip spectate to result', await ev('__stumble.state.screen') === 'result', await ev('__stumble.state.screen'));
// Online UI: join with bad code shows status (fallback, no crash)
await ev('document.getElementById("againBtn").click()');
await sleep(400);
await ev('document.getElementById("roomInput").value="ZZZZZ";document.getElementById("joinBtn").click()');
await sleep(2500);
const onlineMsg = await ev('document.getElementById("onlineStatus").textContent');
check('online join attempt status', /Menghubungi|Gagal|tidak tersedia|Gabung/.test(onlineMsg), onlineMsg.slice(0, 90));
// Mobile viewport
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send('Page.navigate', { url: base + 'stumble/' });
await sleep(1500);
await ev('document.getElementById("botsBtn").click()');
await sleep(4000);
check('mobile playing', await ev('__stumble.state.screen') === 'playing');
check('mobile joystick visible', await ev('getComputedStyle(document.getElementById("touchControls")).display') === 'flex');
check('mobile no overflow-x', await ev('document.documentElement.scrollWidth<=390'), await ev('document.documentElement.scrollWidth'));
// Joystick analog floating: sentuh diagonal kanan-atas di area kiri + lompat bersamaan
await ev(`(()=>{const z=document.getElementById('joyZone');
  z.dispatchEvent(new PointerEvent('pointerdown',{pointerId:7,clientX:90,clientY:640,bubbles:true}));
  z.dispatchEvent(new PointerEvent('pointermove',{pointerId:7,clientX:140,clientY:590,bubbles:true}));
  document.getElementById('jumpBtn').dispatchEvent(new PointerEvent('pointerdown',{pointerId:8,bubbles:true}));})()`);
await sleep(250);
const joy = await ev('JSON.stringify(__stumble.joy)');
check('joystick analog diagonal', await ev('__stumble.joy.x>0.25 && __stumble.joy.y<-0.25'), joy);
check('joystick+jump multitouch', await ev('__stumble.player.y>0.05 || __stumble.player.vy>0 || __stumble.player.jumpBuffer>0'), await ev('__stumble.player.y'));
await ev(`(()=>{const z=document.getElementById('joyZone');
  z.dispatchEvent(new PointerEvent('pointerup',{pointerId:7,clientX:140,clientY:590,bubbles:true}));})()`);
await sleep(200);
check('joystick resets on release', await ev('__stumble.joy.x===0 && __stumble.joy.y===0'));
await shot('stumble-mobile.png');
console.log('console errors:', errs.length, errs.slice(0, 5));
check('zero console errors', errs.length === 0);
console.log(`\n${pass} PASS / ${fail} FAIL`);
chrome.kill(); process.exit(fail ? 1 : 0);
