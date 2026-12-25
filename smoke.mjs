import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const base = process.argv[2];
const chrome = spawn(process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell',
  ['--headless','--disable-gpu','--no-sandbox','--remote-debugging-port=9334','--window-size=1280,800','about:blank'], {stdio:'ignore'});
const sleep = ms => new Promise(r=>setTimeout(r,ms));
let targets;
for (let i=0;i<40;i++){ try{ targets = await (await fetch('http://localhost:9334/json')).json(); break;}catch{ await sleep(250);} }
const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
await new Promise(r=>ws.onopen=r);
let id=0; const pending=new Map(); const errs=[];
ws.onmessage = e=>{ const m=JSON.parse(e.data);
  if(m.id && pending.has(m.id)){ pending.get(m.id)(m); pending.delete(m.id); }
  if(m.method==='Runtime.exceptionThrown') errs.push('EXCEPTION: '+(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text));
  if(m.method==='Log.entryAdded' && m.params.entry.level==='error') errs.push('LOG error: '+m.params.entry.text);
};
const send=(method,params={})=>new Promise(res=>{ const i=++id; pending.set(i,res); ws.send(JSON.stringify({id:i,method,params})); });
const ev=async expr=>{ const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true}); return r.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Page.navigate',{url:base});
for(let i=0;i<24;i++){ if(await ev('window.__nyelipReady===true')) break; await sleep(500);} console.log('url:', await ev('location.href'), '| title:', await ev('document.title'));
console.log('ready:', await ev('window.__nyelipReady===true'), '| cards:', await ev('document.querySelectorAll(".card").length'));
await ev('document.getElementById("startBtn").click()');
await sleep(400);
console.log('mode:', await ev('window.__game.mode'));
const key=(type,code)=>send('Input.dispatchKeyEvent',{type,code,key:code});
await key('keyDown','ArrowUp'); await sleep(2500);
await key('keyDown','ArrowRight'); await sleep(600); await key('keyUp','ArrowRight');
console.log('state:', JSON.stringify(await ev('({mode:__game.mode,speed:Math.round(__game.speed),dist:Math.round(__game.distance),batt:Math.round(__game.battery),traffic:__game.traffic.length})')));
await key('keyUp','ArrowUp');
let shot=await send('Page.captureScreenshot',{format:'png'});
writeFileSync(process.env.HOME+'/workspace/nyelip-live-play.png', Buffer.from(shot.result.data,'base64'));
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
await send('Page.reload'); for(let i=0;i<24;i++){ if(await ev('window.__nyelipReady===true')) break; await sleep(500);}
console.log('mobile ready:', await ev('window.__nyelipReady===true'), '| overflowX ok:', await ev('document.documentElement.scrollWidth<=390'));
await ev('document.getElementById("startBtn").click()'); await sleep(400);
console.log('mobile mode:', await ev('window.__game.mode'), '| touch:', await ev('!document.getElementById("touch").hidden'));
console.log('ERRORS:', errs.length?errs.join('\n'):'(tidak ada)');
ws.close(); chrome.kill();
