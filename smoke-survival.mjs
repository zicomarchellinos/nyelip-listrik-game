import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const base = process.argv[2] || 'http://localhost:5180/';
const outDir = process.env.HOME + '/workspace/your_files/nyelip-listrik/';
const chrome = spawn(process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell',
  ['--headless','--disable-gpu','--no-sandbox','--remote-debugging-port=9341','--window-size=1280,800','about:blank'], {stdio:'ignore'});
const sleep = ms => new Promise(r=>setTimeout(r,ms));
let targets;
for (let i=0;i<40;i++){ try{ targets = await (await fetch('http://localhost:9341/json')).json(); break;}catch{ await sleep(250);} }
const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
await new Promise(r=>ws.onopen=r);
let id=0; const pending=new Map(); const errs=[];
ws.onmessage = e=>{ const m=JSON.parse(e.data);
  if(m.id && pending.has(m.id)){ pending.get(m.id)(m); pending.delete(m.id); }
  if(m.method==='Runtime.exceptionThrown') errs.push('EXCEPTION: '+(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text));
  if(m.method==='Log.entryAdded' && m.params.entry.level==='error') errs.push('LOG error: '+m.params.entry.text);
};
const send=(method,params={})=>new Promise(res=>{ const i=++id; pending.set(i,res); ws.send(JSON.stringify({id:i,method,params})); });
const ev=async expr=>{ const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});
  if(r.result?.exceptionDetails) errs.push('EVAL: '+JSON.stringify(r.result.exceptionDetails).slice(0,300));
  return r.result?.result?.value; };
const key=async(code,down=true)=>send('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',code,key:code});
const shot=async name=>{ const s=await send('Page.captureScreenshot',{format:'png'}); writeFileSync(outDir+name, Buffer.from(s.result.data,'base64')); console.log('shot:',name); };
const check=(label,ok,extra='')=>console.log((ok?'PASS':'FAIL'),label,extra);
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Page.navigate',{url:base});
for(let i=0;i<24;i++){ if(await ev('window.__nyelipReady===true')) break; await sleep(400);}
check('ready', await ev('window.__nyelipReady===true'));
check('cards 6', await ev('document.querySelectorAll(".card").length')===6);
check('mode cards', await ev('!!document.getElementById("modeSurvivalBtn") && !!document.getElementById("modeRaceBtn")'));
await ev('document.getElementById("modeSurvivalBtn").click()');
check('start label survival', (await ev('document.getElementById("startBtn").textContent')).includes('SURVIVAL'));
check('hint visible', await ev('!document.getElementById("survivalHint").hidden'));
await ev('document.getElementById("startBtn").click()'); await sleep(500);
check('survival playing', await ev('__game.mode==="playing" && __game.gameMode==="survival" && __survival.state.active'));
check('survival HUD visible, race HUD hidden', await ev('!document.getElementById("survivalHud").hidden && document.getElementById("hud").hidden'));
check('minimap+objective', await ev('!!document.getElementById("svMinimap") && document.getElementById("svObjective").textContent.length>5'), await ev('document.getElementById("svObjective").textContent'));
await ev('__survival.state.player.x=1650; __survival.state.player.y=560; __survival.state.bike.x=1720; __survival.state.bike.y=600');
const pos=async()=>ev('({x:Math.round(__survival.state.player.x),y:Math.round(__survival.state.player.y)})');
let p0=await pos(); await key('KeyD'); await sleep(700); await key('KeyD',false);
let p1=await pos(); check('walk right', p1.x>p0.x+40, JSON.stringify({p0,p1}));
await key('KeyW'); await sleep(600); await key('KeyW',false);
let p2=await pos(); check('walk up', p2.y<p1.y-30, JSON.stringify({p1,p2}));
await key('KeyA'); await sleep(500); await key('KeyA',false);
let p3=await pos(); check('walk left', p3.x<p2.x-25, JSON.stringify({p2,p3}));
await key('KeyS'); await sleep(500); await key('KeyS',false);
let p4=await pos(); check('walk down', p4.y>p3.y+25, JSON.stringify({p3,p4}));
// sprint drains stamina
await ev('__survival.state.stamina=100');
await key('ShiftLeft'); await key('KeyD'); await sleep(800); await key('KeyD',false); await key('ShiftLeft',false);
check('sprint stamina drain', await ev('__survival.state.stamina<95'), 'stamina='+await ev('Math.round(__survival.state.stamina)'));
// mount bike
await ev('__survival.state.player.x=__survival.state.bike.x+20; __survival.state.player.y=__survival.state.bike.y; __survival.state.battery=90; __survival.state.pickups.forEach(p=>{p.taken=true;p.respawn=999;})');
await key('KeyE'); await sleep(120); await key('KeyE',false);
check('mount bike', await ev('__survival.state.riding===true'));
let bx=await ev('__survival.state.player.x');
await key('KeyD'); await sleep(900); await key('KeyD',false);
check('ride moves + battery drains', await ev('__survival.state.player.x')>bx+120 && await ev('__survival.state.battery<90'),
  'dx='+Math.round(await ev('__survival.state.player.x')-bx)+' batt='+await ev('Math.round(__survival.state.battery)'));
await key('KeyE'); await sleep(120); await key('KeyE',false);
check('dismount', await ev('__survival.state.riding===false'));
// pickup food
await ev('(()=>{__survival.state.pickups.forEach(p=>p.taken=false); const p=__survival.state.pickups.find(p=>p.type==="food"&&!p.taken); __survival.state.hunger=40; __survival.state.player.x=p.x; __survival.state.player.y=p.y;})()');
await sleep(500);
check('food pickup restores hunger', await ev('__survival.state.hunger>75'), 'hunger='+await ev('Math.round(__survival.state.hunger)'));
// city visit
await ev('(()=>{const c=__survival.CITIES.find(c=>c.name==="Surabaya"); __survival.state.player.x=c.x; __survival.state.player.y=c.y;})()');
await sleep(500);
check('city visited Surabaya', await ev('__survival.state.citiesVisited.has("Surabaya")'));
await shot('survival-desktop.png');
// pause/resume
await key('KeyP'); await sleep(200); await key('KeyP',false);
check('pause', await ev('__game.mode==="paused" && !document.getElementById("pauseOverlay").hidden'), await ev('document.getElementById("pauseInfo").textContent'));
await ev('document.getElementById("resumeBtn").click()'); await sleep(250);
check('resume', await ev('__game.mode==="playing"'));
// game over via starvation
await ev('__survival.state.health=1; __survival.state.hunger=0');
for(let i=0;i<20;i++){ if(await ev('__game.mode==="over"')) break; await sleep(400);}
check('game over', await ev('__game.mode==="over" && !document.getElementById("overOverlay").hidden'), await ev('document.getElementById("overTitle").textContent'));
check('over stats survival', (await ev('document.getElementById("overStats").textContent')).includes('SKOR SURVIVAL'));
await shot('survival-gameover.png');
await ev('document.getElementById("restartBtn").click()'); await sleep(500);
check('restart survival', await ev('__game.mode==="playing" && __survival.state.health===100 && __survival.state.day===1'));
// race regression
await send('Page.reload'); for(let i=0;i<24;i++){ if(await ev('window.__nyelipReady===true')) break; await sleep(400);}
await ev('document.getElementById("startBtn").click()'); await sleep(400);
await key('ArrowUp'); await sleep(1800);
check('race regression speed/dist', await ev('__game.mode==="playing" && __game.gameMode==="race" && __game.speed>20 && __game.distance>20'),
  JSON.stringify(await ev('({speed:Math.round(__game.speed),dist:Math.round(__game.distance)})')));
await key('ArrowUp',false);
// mobile portrait survival + D-pad
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
await send('Page.reload'); for(let i=0;i<24;i++){ if(await ev('window.__nyelipReady===true')) break; await sleep(400);}
check('mobile no overflowX', await ev('document.documentElement.scrollWidth<=392'));
await ev('document.getElementById("modeSurvivalBtn").click(); document.getElementById("startBtn").click()'); await sleep(600);
check('mobile survival playing + pad visible', await ev('__game.mode==="playing" && !document.getElementById("survivalPad").hidden'));
let mx0=await ev('__survival.state.player.x');
await ev('document.getElementById("svRight").dispatchEvent(new PointerEvent("pointerdown",{pointerId:7,bubbles:true}))');
await sleep(800);
await ev('document.getElementById("svRight").dispatchEvent(new PointerEvent("pointerup",{pointerId:7,bubbles:true}))');
check('mobile D-pad walks right', await ev('__survival.state.player.x')>mx0+40, 'dx='+Math.round(await ev('__survival.state.player.x')-mx0));
await shot('survival-mobile.png');
// landscape
await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:2,mobile:true});
await sleep(700);
check('landscape still playing', await ev('__game.mode==="playing"'));
await shot('survival-landscape.png');
console.log('ERRORS:', errs.length?errs.join('\n'):'(tidak ada)');
ws.close(); chrome.kill();
