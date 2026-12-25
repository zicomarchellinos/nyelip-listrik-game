// Smoke test musik Natal public domain v4.0.0 (racing + mini games).
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const base = process.argv[2] || 'http://localhost:5180/';
const outDir = process.env.HOME + '/workspace/your_files/nyelip-listrik/';
const chrome = spawn(process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell',
  ['--headless', '--disable-gpu', '--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=9346', '--window-size=390,844', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 40; i++) { try { targets = await (await fetch('http://localhost:9346/json')).json(); break; } catch { await sleep(250); } }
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
const realClick = async (id) => {
  const r = await ev(`(()=>{const e=document.getElementById("${id}");const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 });
};
const check = (label, ok, extra = '') => { console.log(ok ? 'PASS' : 'FAIL', label, extra); ok ? pass++ : fail++; };
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(outDir + name, Buffer.from(s.result.data, 'base64')); console.log('shot:', name); };

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send('Page.navigate', { url: base });
for (let i = 0; i < 24; i++) { if (await ev('window.__nyelipReady===true')) break; await sleep(400); }
await ev('localStorage.clear()');
await send('Page.reload');
for (let i = 0; i < 24; i++) { if (await ev('window.__nyelipReady===true')) break; await sleep(400); }
await sleep(1100);
check('racing ready + music module', await ev('!!window.__chainlyMusic'));
check('version 4.0.0', await ev('__game.appVersion') === '4.0.0', await ev('__game.appVersion'));
check('credit public domain', (await ev('document.getElementById("musicPanel").textContent')).includes('public domain'));
await realClick('musicBtn');
for (let i = 0; i < 12 && (await ev('__chainlyMusic.stats.notesScheduled')) <= 10; i++) await sleep(500);
check('panel open', await ev('!document.getElementById("musicPanel").hidden'));
check('music playing after interaction', await ev('__chainlyMusic.playing===true'));
check('notes scheduled >10', await ev('__chainlyMusic.stats.notesScheduled') > 10, String(await ev('__chainlyMusic.stats.notesScheduled')));
check('song 1 title', (await ev('document.getElementById("musicSongTitle").textContent')).includes('Merry Christmas'));
await shot('music-mobile.png');
await ev('document.getElementById("musicNextBtn").click()');
await sleep(700);
check('next song Jingle Bells', (await ev('document.getElementById("musicSongTitle").textContent')).includes('Jingle Bells'));
check('prefs persisted song', await ev('JSON.parse(localStorage.getItem("chainlyMusic")).song') === 1);
await ev('(()=>{const v=document.getElementById("musicVolume");v.value=30;v.dispatchEvent(new Event("input",{bubbles:true}))})()');
check('volume persisted 0.3', Math.abs(await ev('JSON.parse(localStorage.getItem("chainlyMusic")).volume') - 0.3) < 0.01);
await ev('document.getElementById("musicPlayBtn").click()');
check('pause works + prefs off', await ev('__chainlyMusic.playing===false && JSON.parse(localStorage.getItem("chainlyMusic")).on===false'));
await ev('document.getElementById("musicPlayBtn").click()');
await sleep(500);
check('resume works', await ev('__chainlyMusic.playing===true'));
// Ducking saat balapan + master mute
await realClick('musicBtn');
await ev('document.querySelector("[data-hub-play=racing]").click()'); await sleep(300); await ev('document.getElementById("startBtn").click()');
await sleep(800);
check('race playing', await ev('__game.mode') === 'playing');
check('ducking race 0.55', await ev('__chainlyMusic.duck') === 0.55, String(await ev('__chainlyMusic.duck')));
await ev('document.getElementById("soundBtn").click()');
await sleep(300);
check('sound toggle mutes music', await ev('__chainlyMusic.playing===false && __chainlyMusic.masterMuted===true'));
await ev('document.getElementById("soundBtn").click()');
await sleep(600);
check('sound toggle resumes music', await ev('__chainlyMusic.playing===true'));
// Mini games hub
await send('Page.navigate', { url: base + 'minigames/' });
await sleep(1600);
check('minigames music module', await ev('!!window.__chainlyMusic'));
check('minigames credit', (await ev('document.body.textContent')).includes('public domain'));
check('minigames prefs shared (Jingle Bells)', (await ev('document.getElementById("musicSongTitle").textContent')).includes('Jingle Bells'));
await realClick('musicBtn');
for (let i = 0; i < 12 && (await ev('__chainlyMusic.stats.notesScheduled')) <= 5; i++) await sleep(500);
check('minigames music playing', await ev('__chainlyMusic.playing===true'));
check('minigames notes scheduled', await ev('__chainlyMusic.stats.notesScheduled') > 5, String(await ev('__chainlyMusic.stats.notesScheduled')));
await shot('music-minigames-mobile.png');
check('no overflow-x mobile', await ev('document.documentElement.scrollWidth <= 391'), String(await ev('document.documentElement.scrollWidth')));
const realErrs = errs.filter((e) => !/AudioContext|autoplay/i.test(e));
check('zero console errors', realErrs.length === 0, realErrs.join(' | ').slice(0, 400));
console.log(`\n${pass} PASS / ${fail} FAIL`);
chrome.kill();
process.exit(fail ? 1 : 0);
