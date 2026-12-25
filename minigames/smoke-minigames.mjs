import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const base = process.argv[2] || 'http://localhost:8791/minigames/';
const port = 9341;
const chrome = spawn(process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell',
  ['--headless','--disable-gpu','--no-sandbox','--remote-debugging-port='+port,'--window-size=1280,900','about:blank'], {stdio:'ignore'});
const sleep = ms => new Promise(r=>setTimeout(r,ms));
let targets;
for (let i=0;i<40;i++){ try{ targets = await (await fetch('http://localhost:'+port+'/json')).json(); break;}catch{ await sleep(250);} }
const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
await new Promise(r=>ws.onopen=r);
let id=0; const pending=new Map(); const errs=[];
ws.onmessage = e=>{ const m=JSON.parse(e.data);
  if(m.id && pending.has(m.id)){ pending.get(m.id)(m); pending.delete(m.id); }
  if(m.method==='Runtime.exceptionThrown') errs.push('EXCEPTION: '+(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text));
  if(m.method==='Log.entryAdded' && m.params.entry.level==='error') errs.push('LOG: '+m.params.entry.text);
};
const send=(method,params={})=>new Promise(res=>{ const i=++id; pending.set(i,res); ws.send(JSON.stringify({id:i,method,params})); });
const ev=async expr=>{ const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});
  if(r.result?.exceptionDetails) errs.push('EVAL: '+JSON.stringify(r.result.exceptionDetails).slice(0,300));
  return r.result?.result?.value; };
let pass=0,fail=0;
const check=(name,cond,extra='')=>{ if(cond){pass++;console.log('PASS',name,extra)} else {fail++;console.log('FAIL',name,extra)} };
async function shot(name){ const r=await send('Page.captureScreenshot',{format:'png'}); if(r.result?.data) writeFileSync(new URL('./'+name,import.meta.url),Buffer.from(r.result.data,'base64')); }
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Page.navigate',{url:base});
await sleep(1200);
check('hub 12 cards', await ev('document.querySelectorAll(".card").length')===12);
check('back to racing link', await ev('document.getElementById("backRacing").getAttribute("href")')==='../');
check('fps+net pills', await ev('!!document.getElementById("fps") && document.getElementById("net").textContent.length>0'), await ev('document.getElementById("fps").textContent+"fps "+document.getElementById("net").textContent'));
await shot('shot-hub.png');
// MAZE
await ev('__santaMini.openGame("maze")'); await sleep(300);
check('maze overlay', await ev('!document.getElementById("overlay").hidden'));
await ev('document.getElementById("ovBtn").click()'); await sleep(300);
const m0=await ev('JSON.stringify(__santaMini.engines.maze.state)');
await ev('__santaMini.engines.maze.setDir("up")'); await sleep(2500);
const m1=JSON.parse(await ev('JSON.stringify(__santaMini.engines.maze.state)'));
check('maze santa moved/eats', m1.santa.y!==JSON.parse(m0).santa.y||m1.score>0, JSON.stringify(m1));
await shot('shot-maze.png');
// pause/resume
await ev('document.getElementById("pauseBtn").click()'); await sleep(200);
check('pause overlay', await ev('!document.getElementById("overlay").hidden'));
await ev('document.getElementById("ovBtn").click()'); await sleep(200);
check('resume', await ev('document.getElementById("overlay").hidden'));
// FLAP
await ev('__santaMini.openGame("flap")'); await sleep(200);
await ev('document.getElementById("ovBtn").click()');
for(let i=0;i<60;i++){ const st=JSON.parse(await ev('JSON.stringify(__santaMini.engines.flap.state)')); if(st.dead) break;
  const next=(st.pipeList||[]).find(p=>p.x>120); const target=next?next.gapY:250;
  if(st.y>target+18) await ev('__santaMini.engines.flap.flap()'); await sleep(110); }
const f1=JSON.parse(await ev('JSON.stringify(__santaMini.engines.flap.state)'));
check('flap scores through gap', f1.score>=1, JSON.stringify(f1));
await shot('shot-flap.png');
// PINBALL
await ev('__santaMini.openGame("pinball")'); await sleep(200);
await ev('document.getElementById("ovBtn").click()'); await sleep(200);
await ev('__santaMini.engines.pinball.launchStart()'); await sleep(700);
await ev('__santaMini.engines.pinball.launchEnd()');
let minY=9999,entered=false,p1=null;
for(let i=0;i<28;i++){ await sleep(150); p1=JSON.parse(await ev('JSON.stringify(__santaMini.engines.pinball.state)'));
  for(const b of p1.balls){ minY=Math.min(minY,b.y); if(b.x<420) entered=true; } }
check('pinball ball launched into play', entered&&minY<320, 'minY='+minY+' '+JSON.stringify(p1));
await ev('__santaMini.engines.pinball.flip(0,true);__santaMini.engines.pinball.flip(1,true)'); await sleep(600);
await ev('__santaMini.engines.pinball.flip(0,false);__santaMini.engines.pinball.flip(1,false)');
await sleep(2500);
const p2=JSON.parse(await ev('JSON.stringify(__santaMini.engines.pinball.state)'));
check('pinball still alive/scoring', p2.balls.length>0, JSON.stringify(p2));
await shot('shot-pinball.png');
// WORD
await ev('__santaMini.openGame("word")'); await sleep(200);
await ev('document.getElementById("ovBtn").click()'); await sleep(300);
const w0=JSON.parse(await ev('JSON.stringify(__santaMini.engines.word.state)'));
check('word bank 60+', w0.pairs>=60, 'pairs='+w0.pairs);
check('word question 4 opts', w0.opts&&w0.opts.length===4&&w0.opts.includes(w0.answer), JSON.stringify(w0));
await ev('(()=>{const s=__santaMini.engines.word.state;document.querySelectorAll("#wordOpts button")[s.opts.indexOf(s.answer)].click()})()');
await sleep(400);
const w1=JSON.parse(await ev('JSON.stringify(__santaMini.engines.word.state)'));
check('word correct scores', w1.score>0&&w1.streak===1, JSON.stringify(w1));
await sleep(1400);
await ev('(()=>{const s=__santaMini.engines.word.state;const wrong=s.opts.findIndex(o=>o!==s.answer);document.querySelectorAll("#wordOpts button")[wrong].click()})()');
await sleep(400);
const w2=JSON.parse(await ev('JSON.stringify(__santaMini.engines.word.state)'));
check('word wrong loses life', w2.lives===2, JSON.stringify(w2));
await shot('shot-word.png');
// back to hub + high score persisted
await ev('__santaMini.closeGame()'); await sleep(300);
check('back hub cards', await ev('document.querySelectorAll(".card").length')===12);
check('high score saved', await ev('__santaMini.best("word")')>0, 'best word='+await ev('__santaMini.best("word")'));
// mobile viewport
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
await send('Page.navigate',{url:base}); await sleep(1000);
check('mobile no overflow-x', await ev('document.documentElement.scrollWidth<=395'), 'sw='+await ev('document.documentElement.scrollWidth'));
await ev('__santaMini.openGame("maze")'); await sleep(300);
await ev('document.getElementById("ovBtn").click()'); await sleep(1200);
check('mobile maze plays', await ev('__santaMini.state')==='playing');
await shot('shot-mobile-maze.png');
await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:2,mobile:true});
await sleep(600);
check('landscape no overflow-x', await ev('document.documentElement.scrollWidth<=850'), 'sw='+await ev('document.documentElement.scrollWidth'));
await shot('shot-landscape.png');
console.log('console errors:', errs.length?errs:'none');
check('zero console errors', errs.length===0);
console.log(`\n${pass}/${pass+fail} PASS`);
chrome.kill();
process.exit(fail?1:0);
