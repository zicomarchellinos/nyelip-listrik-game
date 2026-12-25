// Smoke test v4.1.0: background Santa jalan-jalan kasih hadiah + profil klik + sinkron ChainlySSO.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const base = process.argv[2] || 'http://localhost:5178/';
const outDir = process.env.HOME + '/workspace/your_files/nyelip-listrik/';
const chrome = spawn(process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell',
  ['--headless', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=9347', '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 40; i++) { try { targets = await (await fetch('http://localhost:9347/json')).json(); break; } catch { await sleep(250); } }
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
const waitReady = async () => { for (let i = 0; i < 24; i++) { if (await ev('window.__nyelipReady===true')) break; await sleep(400); } await sleep(1100); };

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('Network.enable');
await send('Page.navigate', { url: base });
await waitReady();
await ev('localStorage.clear()');
await send('Page.reload'); await waitReady();
check('version 4.1.0', await ev('__game.appVersion') === '4.1.0', await ev('__game.appVersion'));
check('santa bg canvas visible', await ev('(()=>{const c=document.getElementById("santaBg");return !!c && c.style.display!=="none" && c.width>300})()'));
check('hub list 13 games readable over bg', await ev('document.querySelectorAll("[data-hub-card]").length') === 13);
const x1 = await ev('__santaBg.state.santa.x');
await sleep(1600);
const x2 = await ev('__santaBg.state.santa.x');
check('santa walks (x changes)', Math.abs(x2 - x1) > 0.01, `${x1.toFixed(3)} -> ${x2.toFixed(3)} mode=${await ev('__santaBg.state.santa.mode')}`);
await ev('__santaBg.dropGiftNow()');
await sleep(2200);
check('gift delivered', await ev('__santaBg.state.giftsDelivered') >= 1, 'delivered=' + await ev('__santaBg.state.giftsDelivered'));
await ev('__santaBg.state.santa.x=0.055;__santaBg.state.santa.dir=1;__santaBg.state.santa.mode="walk"'); await sleep(500); await shot('santa-bg-hub-desktop.png');
// FPS while bg animates
await sleep(1200);
const fps = await ev('__game.fps || 0');
check('fps healthy with bg', fps >= 25, 'fps=' + fps);
// toggle off/on persists
await ev('document.getElementById("bgBtn").click()'); await sleep(250);
check('bg toggle off + persisted', await ev('__santaBg.state.enabled===false && localStorage.getItem("chainlyGamesSantaBg")==="off" && document.getElementById("santaBg").style.display==="none"'));
await ev('document.getElementById("hubBgBtn").click()'); await sleep(250);
check('bg toggle on via hub button', await ev('__santaBg.state.enabled===true && localStorage.getItem("chainlyGamesSantaBg")==="on"'));
// profile guest
await ev('document.getElementById("profileBtn").click()'); await sleep(300);
check('profile panel opens (guest)', await ev('!document.getElementById("profilePanel").hidden && document.getElementById("profilePanel").textContent.includes("Tamu")'));
check('guest sync label', await ev('document.getElementById("ssoVal").textContent.includes("belum terhubung")'), await ev('document.getElementById("ssoVal").textContent'));
check('portal link href', (await ev('document.querySelector("#profilePanel a")?.getAttribute("href")') || '').endsWith('/chainlyid/'), await ev('document.querySelector("#profilePanel a")?.getAttribute("href")'));
await shot('profile-guest-desktop.png');
await ev('document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))'); await sleep(200);
check('esc closes profile', await ev('document.getElementById("profilePanel").hidden'));
// mock login via storage (same-browser SSO) -> sync status green, no reload
await ev(`localStorage.setItem('chainlyid_session', JSON.stringify({email:'zico@example.com',name:'Zico Tester',loginAt:Date.now(),via:'ChainlyID'}));
  localStorage.setItem('chainlyid_profile', JSON.stringify({photoDataUrl:null,appliedApps:['nyelip-listrik'],updatedAt:Date.now()}));
  localStorage.setItem('chainlyid_consents', JSON.stringify({'ChainlyBank':true,'ChainlyMusic':true}));
  window.dispatchEvent(new StorageEvent('storage',{key:'chainlyid_session'}));`);
await sleep(1100);
check('sync status green after storage login', await ev('document.getElementById("ssoVal").textContent.includes("tersinkron")'), await ev('document.getElementById("ssoVal").textContent'));
check('account chip shows name', await ev('document.getElementById("hubAccountBar").textContent.includes("Zico Tester")'));
await ev('document.querySelector("#hubAccountBar [data-acct=profile]").click()'); await sleep(300);
check('chip click opens profile with email+apps', await ev(`(()=>{const t=document.getElementById("profilePanel").textContent;return t.includes("Zico Tester")&&t.includes("zico@example.com")&&t.includes("ChainlyBank")&&t.includes("tersinkron")})()`));
await shot('profile-login-desktop.png');
// manual sync button
await ev('document.getElementById("profileSyncBtn").click()'); await sleep(250);
check('syncing state shows', await ev('document.getElementById("ssoVal").textContent.includes("menyinkronkan")'), await ev('document.getElementById("ssoVal").textContent'));
await sleep(900);
check('sync settles green', await ev('document.getElementById("ssoVal").textContent.includes("tersinkron")'));
// offline indicator
await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
await ev('window.dispatchEvent(new Event("offline"))'); await sleep(400);
check('offline sync indicator', await ev('document.getElementById("ssoVal").textContent.includes("offline")'), await ev('document.getElementById("ssoVal").textContent'));
await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
await ev('window.dispatchEvent(new Event("online"))'); await sleep(1100);
check('back online resyncs green', await ev('document.getElementById("ssoVal").textContent.includes("tersinkron")'));
// logout via storage event from "another app"
await ev(`localStorage.removeItem('chainlyid_session');window.dispatchEvent(new StorageEvent('storage',{key:'chainlyid_session'}))`);
await sleep(1100);
check('storage logout updates status', await ev('document.getElementById("ssoVal").textContent.includes("belum terhubung")'), await ev('document.getElementById("ssoVal").textContent'));
await ev('document.getElementById("profileBackdrop").click()'); await sleep(200);
// racing menu bg + profile, bg hidden while playing
await ev('document.querySelector("[data-hub-play=racing]").click()'); await sleep(500);
check('racing menu bg visible', await ev('document.getElementById("santaBg").style.display!=="none" && !document.getElementById("menu").hidden'));
await shot('santa-bg-racing-menu.png');
await ev('document.getElementById("startBtn").click()'); await sleep(900);
check('bg hidden during gameplay', await ev('__game.mode==="playing" && document.getElementById("santaBg").style.display==="none"'));
await ev('document.getElementById("pauseBtn").click()'); await sleep(300);
await ev('document.getElementById("pauseHubBtn").click()'); await sleep(400);
check('bg back on hub', await ev('document.getElementById("santaBg").style.display!=="none"'));
// mobile viewport + profile sheet + tab profile
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await sleep(700);
check('mobile no overflow-x', await ev('document.documentElement.scrollWidth <= 391'), 'sw=' + await ev('document.documentElement.scrollWidth') + ' ' + await ev(`(()=>[...document.querySelectorAll('*')].map(e=>{const r=e.getBoundingClientRect();return r.right>391?e.tagName+'#'+e.id+'.'+e.className+' r='+Math.round(r.right)+' w='+Math.round(r.width):null}).filter(Boolean).slice(0,8).join(' | '))()`));
await shot('santa-bg-hub-mobile.png');
await ev('document.querySelector("[data-tab=profile]").click()'); await sleep(400);
check('tab Profil opens panel mobile', await ev('!document.getElementById("profilePanel").hidden'));
await shot('profile-mobile.png');
await ev('document.getElementById("profileBackdrop").click()');
await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
await sleep(700);
await shot('santa-bg-hub-landscape.png');
check('landscape hub ok', await ev('!document.getElementById("hub").hidden && document.documentElement.scrollWidth <= 845'));
// reduced motion: static scene
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await send('Page.navigate', { url: base }); await waitReady();
const rx1 = await ev('__santaBg.state.santa.x'); await sleep(1400);
check('reduced-motion static santa', await ev('__santaBg.state.santa.x') === rx1 && await ev('document.getElementById("santaBg").style.display!=="none"'));
await shot('santa-bg-reduced-motion.png');
await send('Emulation.setEmulatedMedia', { features: [] });
// mini games hub bg + profile + sync
await send('Emulation.clearDeviceMetricsOverride');
await send('Page.navigate', { url: base + 'minigames/' });
await sleep(1800);
check('minigames santa bg visible', await ev('(()=>{const c=document.getElementById("santaBg");return !!c&&c.style.display!=="none"&&window.__santaBg.state.enabled})()'));
check('minigames cards 12', await ev('document.querySelectorAll("#cards .card").length') === 12);
const mx1 = await ev('__santaBg.state.santa.x'); await sleep(1300);
check('minigames santa walks', Math.abs(await ev('__santaBg.state.santa.x') - mx1) > 0.008);
await ev('document.getElementById("profileBtn").click()'); await sleep(350);
check('minigames profile opens', await ev('!document.getElementById("profilePanel").hidden'));
await shot('santa-bg-minigames.png');
await ev('document.getElementById("profileBackdrop").click()');
await ev('document.querySelector("[data-open=maze]").click()'); await sleep(700);
check('bg hidden in mini gameplay', await ev('document.getElementById("santaBg").style.display==="none"'));
await ev('document.getElementById("backHub").click()'); await sleep(400);
check('bg back in mini hub', await ev('document.getElementById("santaBg").style.display!=="none"'));

console.log(`\n${pass} PASS / ${fail} FAIL`);
if (errs.length) console.log('ERRORS:\n' + errs.slice(0, 12).join('\n'));
else console.log('no console errors');
chrome.kill();
process.exit(fail || errs.length ? 1 : 0);
