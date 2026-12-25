// Smoke test Chainly Games super-app hub v6.0.0.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const base = process.argv[2] || 'http://localhost:5178/';
const outDir = process.env.HOME + '/workspace/your_files/nyelip-listrik/';
const chrome = spawn(process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell',
  ['--headless', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=9346', '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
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
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(outDir + name, Buffer.from(s.result.data, 'base64')); console.log('shot:', name); };
const check = (label, ok, extra = '') => { console.log(ok ? 'PASS' : 'FAIL', label, extra); ok ? pass++ : fail++; };
const waitReady = async () => { for (let i = 0; i < 24; i++) { if (await ev('window.__nyelipReady===true')) break; await sleep(400); } await sleep(900); };

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Page.navigate', { url: base });
await waitReady();
await ev('localStorage.clear()');
await send('Page.reload'); await waitReady();
check('hub visible after loading', await ev('!document.getElementById("hub").hidden && document.getElementById("menu").hidden'));
check('title Chainly Games', (await ev('document.title')).includes('Chainly Games'), await ev('document.title'));
check('brand Chainly Games', (await ev('document.querySelector(".brand").textContent')).includes('Games'));
check('list 14 games', await ev('document.querySelectorAll("[data-hub-card]").length') === 14);
check('featured racing card', await ev('!!document.querySelector("[data-hub-card=racing].featured")'));
check('app greeting+wallet', await ev('document.getElementById("hubGreet").textContent.includes("Halo") && document.getElementById("hubWalletVal").textContent.includes("Rp")'));
check('carousel slide+dots', await ev('document.querySelectorAll(".carousel-slide").length===3 && document.querySelectorAll("#hubDots .dot").length===3'));
await ev('document.querySelectorAll("#hubDots .dot")[1].click()'); await sleep(250);
check('carousel dot switches', await ev('document.querySelector(".carousel-slide.active").dataset.slide==="1"'));
check('quick menu 8', await ev('document.querySelectorAll("[data-quick]").length')===8);
check('daily card+claim btn', await ev('!!document.getElementById("dailyClaimBtn") && document.querySelectorAll(".mission-list li").length===4'));
const walletBefore = await ev('__game.wallet');
await ev('document.getElementById("dailyClaimBtn").click()'); await sleep(300);
check('daily claim +Rp25rb', await ev('__game.wallet') === walletBefore + 25000, String(walletBefore));
check('daily claimed persists', await ev('JSON.parse(localStorage.getItem("chainlyGamesDailyV6")).claimed===true'));
check('home rows >=4', await ev('document.querySelectorAll(".app-row").length')>=4);
check('row cards present', await ev('document.querySelectorAll("[data-row-card]").length')>=20);
await ev('document.querySelector("[data-quick=puzzle]").click()'); await sleep(350);
check('quick puzzle filters', await ev('document.querySelectorAll("[data-hub-card]").length')===2);
await ev('document.querySelector("[data-quick=semua]").click()'); await sleep(250);
await ev('(()=>{const s=document.getElementById("hubSort");s.value="nama";s.dispatchEvent(new Event("change",{bubbles:true}))})()'); await sleep(250);
check('sort nama first', (await ev('document.querySelector("[data-hub-card] h3").textContent')).startsWith('Catur'));
await ev('(()=>{const s=document.getElementById("hubSort");s.value="populer";s.dispatchEvent(new Event("change",{bubbles:true}))})()'); await sleep(250);
check('version 6.0.0', await ev('__game.appVersion') === '6.0.0', await ev('__game.appVersion'));
check('FPS pill present', /FPS/.test(await ev('document.getElementById("fpsVal").textContent')));
check('auth url ok', (await ev('window.__nyelipAuthUrl("login")')).includes('authorize=nyelip-listrik'));
await shot('hub-desktop.png');
// search + filter
await ev('(()=>{const i=document.getElementById("hubSearch");i.value="pinball";i.dispatchEvent(new Event("input",{bubbles:true}))})()');
await sleep(200);
check('search pinball -> 1 card', await ev('document.querySelectorAll("[data-hub-card]").length') === 1);
await ev('(()=>{const i=document.getElementById("hubSearch");i.value="";i.dispatchEvent(new Event("input",{bubbles:true}))})()');
await ev('document.querySelector("[data-hub-cat=kata]").click()'); await sleep(200);
check('filter kata -> 1 card', await ev('document.querySelectorAll("[data-hub-card]").length') === 1);
await ev('document.querySelector("[data-hub-cat=semua]").click()'); await sleep(200);
// favorite persists
await ev('document.querySelector("[data-hub-fav=maze]").click()'); await sleep(200);
check('favorite saved', await ev('JSON.parse(localStorage.getItem("chainlyGamesFavs")||"[]").includes("maze")'));
await ev('document.querySelector("[data-hub-cat=favorit]").click()'); await sleep(200);
check('filter favorit -> 1', await ev('document.querySelectorAll("[data-hub-card]").length') === 1);
await ev('document.querySelector("[data-hub-cat=semua]").click()'); await sleep(200);
// music toggle
await ev('document.getElementById("musicBtn").click()'); await sleep(300);
check('music panel opens', await ev('!document.getElementById("musicPanel").hidden'));
await ev('document.getElementById("musicBtn").click()');
// racing flow
await ev('document.querySelector("[data-hub-play=racing]").click()'); await sleep(400);
check('hub -> racing menu + hash', await ev('!document.getElementById("menu").hidden && location.hash==="#racing"'));
check('last played racing', await ev('JSON.parse(localStorage.getItem("chainlyGamesLast")).id==="racing"'));
await ev('document.getElementById("startBtn").click()'); await sleep(600);
check('race playing', await ev('__game.mode==="playing" && !document.getElementById("hud").hidden'));
await send('Input.dispatchKeyEvent',{type:'keyDown',code:'ArrowUp',key:'ArrowUp'}); await sleep(2200);
const spd = await ev('__game.speed');
check('race speed rises', spd > 20, String(Math.round(spd)));
await send('Input.dispatchKeyEvent',{type:'keyUp',code:'ArrowUp',key:'ArrowUp'});
await shot('hub-racing-play.png');
// pause -> back to hub
await ev('document.getElementById("pauseBtn").click()'); await sleep(300);
check('paused', await ev('__game.mode==="paused"'));
await ev('document.getElementById("pauseHubBtn").click()'); await sleep(300);
check('pause -> hub', await ev('!document.getElementById("hub").hidden && __game.screen==="hub"'));
check('last played strip', await ev('!document.getElementById("hubLastPlayed").hidden'));
// deep link #racing
await send('Page.navigate', { url: base + '#racing' }); await waitReady();
check('deep link #racing', await ev('!document.getElementById("menu").hidden && __game.screen==="racing"'));
// auth return goes to racing
await ev('localStorage.setItem("chainlyGamesReturn","racing")');
await send('Page.navigate', { url: base + '?chainlyid=denied' }); await sleep(2500);
check('auth return -> racing', await ev('__game.screen==="racing"'), await ev('__game.screen'));
// back to hub, mobile viewport
await ev('document.getElementById("backHubBtn").click()'); await sleep(300);
check('back button -> hub', await ev('!document.getElementById("hub").hidden'));
await ev('document.getElementById("hubAvatar").click()'); await sleep(400);
check('avatar opens profile panel', await ev('!!document.querySelector(".profile-panel, #profilePanel, [class*=profile]") && document.body.textContent.includes("ChainlySSO")'));
await ev('document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))'); await sleep(300);
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await sleep(600);
check('mobile tabbar visible', await ev('getComputedStyle(document.getElementById("tabbar")).display==="flex"'));
check('mobile no overflow-x', await ev('document.documentElement.scrollWidth <= innerWidth + 1'), await ev('innerWidth + "/" + document.documentElement.scrollWidth + " widest:" + [...document.querySelectorAll("*")].map(e=>[e.tagName+"#"+(e.id||"")+"."+(e.className||""),Math.round(e.getBoundingClientRect().right)]).filter(x=>x[1]>innerWidth+1).slice(0,5).join(",")'));
await shot('hub-mobile.png');
await ev('document.querySelector("[data-tab=leaderboard]").click()'); await sleep(300);
check('tab leaderboard opens', await ev('!document.getElementById("leaderboardOverlay").hidden'));
await ev('document.getElementById("lbCloseBtn").click()');
await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
await sleep(500);
await shot('hub-landscape.png');
// mini game deep links
for (const [hash, gid] of [['maze','maze'],['terbang','flap'],['pinball','pinball'],['kata','word']]) {
  await send('Page.navigate', { url: base + 'minigames/#' + hash });
  await sleep(1400);
  check('minigame #' + hash + ' opens', await ev('window.__santaMini && __santaMini.current==="' + gid + '"'), await ev('window.__santaMini && __santaMini.current'));
  check('minigame back label Chainly Games', (await ev('document.getElementById("backRacing").textContent')).includes('Chainly Games'));
}
check('no console errors', errs.length === 0, errs.slice(0, 3).join(' | '));
console.log(`\n=== HUB SMOKE: ${pass} PASS / ${fail} FAIL ===`);
chrome.kill();
process.exit(fail ? 1 : 0);
