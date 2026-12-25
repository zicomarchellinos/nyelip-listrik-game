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
await key('KeyD'); await sleep(1500); await key('KeyD',false);
check('ride moves + battery drains', await ev('__survival.state.player.x')>bx+100 && await ev('__survival.state.battery<90'),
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

// ===== Open-world: wanted, kendaraan, NPC, misi, toko, polisi =====
check('money+wanted HUD', await ev('document.getElementById("svMoney").textContent.startsWith("Rp") && !!document.getElementById("svWanted")'),
  await ev('document.getElementById("svMoney").textContent'));
check('radar circular size', await ev('document.getElementById("svMinimap").width===168'));
// masuk kendaraan terparkir -> wanted naik
await ev('(()=>{const v=__survival.state.vehicles.find(v=>v.parked); v.x=1600; v.y=600; v.fuel=90; __survival.state.player.x=1560; __survival.state.player.y=600; __survival.state.bike.x=900; __survival.state.bike.y=900; __survival.state.heat=0; __survival.state.wanted=0;})()');
await sleep(250);
await key('KeyE'); await sleep(200); await key('KeyE',false);
check('enter any vehicle + wanted up', await ev('!!__survival.state.inVehicle && __survival.state.wanted>=1'),
  await ev('JSON.stringify({veh:__survival.state.inVehicle?.type,wanted:__survival.state.wanted})'));
check('wanted stars HUD', (await ev('document.getElementById("svWanted").textContent')).includes('★'));
let vx0=await ev('__survival.state.player.x');
await key('KeyD'); await sleep(1100); await key('KeyD',false);
check('drive vehicle moves', await ev('__survival.state.player.x')>vx0+90, 'dx='+Math.round(await ev('__survival.state.player.x')-vx0));
await key('KeyE'); await sleep(200); await key('KeyE',false);
check('exit vehicle', await ev('!__survival.state.inVehicle && !__survival.state.riding'));
// pukul NPC
await ev('(()=>{const p=__survival.state.peds[0]; p.x=__survival.state.player.x+30; p.y=__survival.state.player.y; p.dizzy=0; p.flee=0; __survival.state.player.angle=0;})()');
let heat0=await ev('__survival.state.heat');
await key('KeyF'); await sleep(250); await key('KeyF',false);
check('punch NPC dizzy/flee + heat', await ev('__survival.state.peds[0].dizzy>0 && __survival.state.heat>0'), 'heat '+heat0+'->'+await ev('__survival.state.heat.toFixed(2)'));
// polisi mengejar saat wanted tinggi
await ev('__survival.addHeat(3,"tes")');
for(let i=0;i<16;i++){ if(await ev('__survival.state.police.length>0')) break; await sleep(300);}
check('police chase spawns', await ev('__survival.state.police.length>0 && __survival.state.wanted>=3'),
  'police='+await ev('__survival.state.police.length')+' wanted='+await ev('__survival.state.wanted'));
await shot('survival-openworld.png');
// misi: terima lalu selesaikan
await ev('__survival.state.heat=0; __survival.state.wanted=0; __survival.state.police=[]; __survival.state.mission=null; __survival.state.missionCooldown=0; __survival.state.player.x=985; __survival.state.player.y=1245;');
for(let i=0;i<16;i++){ if(await ev('!!__survival.state.mission')) break; await sleep(300);}
check('mission offered', await ev('!!__survival.state.mission && __survival.state.mission.stage==="offer"'),
  await ev('__survival.state.mission?.title'));
let money0=await ev('__survival.state.money'), missions0=await ev('__survival.state.missionsDone');
await ev('(()=>{const m=__survival.state.mission; m.kind="paket"; m.checkpoints=null; __survival.state.player.x=m.giver.x; __survival.state.player.y=m.giver.y;})()');
await sleep(600);
check('mission accepted', await ev('__survival.state.mission?.stage==="go"'));
await ev('(()=>{const m=__survival.state.mission; m.timeLeft=120; __survival.state.player.x=m.target.x; __survival.state.player.y=m.target.y;})()');
await sleep(700);
check('mission complete pays Rp', await ev('__survival.state.missionsDone')===missions0+1 && await ev('__survival.state.money')>money0,
  'money '+money0+'->'+await ev('__survival.state.money'));
// toko warung: bayar, lapar pulih
await ev('(()=>{const p=__survival.POIS.find(p=>p.type==="warung"&&p.city==="Jakarta"); __survival.state.pickups.forEach(pk=>{pk.taken=true;pk.respawn=999;}); __survival.state.citiesVisited.add("Bandung"); __survival.state.hunger=30; __survival.state.money=100000; __survival.state.shopCooldown=0; __survival.state.player.x=p.x; __survival.state.player.y=p.y;})()');
await sleep(700);
check('warung shop charges + feeds', await ev('__survival.state.hunger>70 && __survival.state.money===85000'),
  'hunger='+await ev('Math.round(__survival.state.hunger)')+' money='+await ev('__survival.state.money'));
// busted: polisi dekat + lambat + meter penuh
await ev('__survival.addHeat(2,"tes"); __survival.state.busted=96; __survival.state.vel={x:0,y:0};');
for(let i=0;i<24;i++){ if(await ev('__survival.state.bustedCount>0')) break;
  await ev('__survival.state.police.forEach(p=>{p.x=__survival.state.player.x+40;p.y=__survival.state.player.y;p.speed=0;}); __survival.state.vel={x:0,y:0};');
  await sleep(300);}
check('busted -> respawn kantor polisi, wanted reset', await ev('__survival.state.bustedCount>0 && __survival.state.wanted===0'),
  'bustedCount='+await ev('__survival.state.bustedCount'));

// pause/resume
await key('KeyP'); await sleep(200); await key('KeyP',false);
check('pause', await ev('__game.mode==="paused" && !document.getElementById("pauseOverlay").hidden'), await ev('document.getElementById("pauseInfo").textContent'));
await ev('document.getElementById("resumeBtn").click()'); await sleep(250);
check('resume', await ev('__game.mode==="playing"'));
// wasted via starvation -> respawn RS, tetap main
await ev('__survival.state.health=1; __survival.state.hunger=0');
for(let i=0;i<20;i++){ if(await ev('__survival.state.wastedCount>0')) break; await sleep(400);}
check('wasted -> respawn RS health restored', await ev('__survival.state.wastedCount>0 && __survival.state.health>=60 && __game.mode==="playing"'),
  'health='+await ev('Math.round(__survival.state.health)'));
// akhiri survival dari jeda -> game over + skor
await key('KeyP'); await sleep(250); await key('KeyP',false);
await ev('document.getElementById("quitBtn").click()'); await sleep(500);
check('finish survival -> over overlay', await ev('__game.mode==="over" && !document.getElementById("overOverlay").hidden'), await ev('document.getElementById("overTitle").textContent'));
check('over stats survival', (await ev('document.getElementById("overStats").textContent')).includes('SKOR SURVIVAL'));
await shot('survival-gameover.png');
await ev('document.getElementById("restartBtn").click()'); await sleep(500);
check('restart survival', await ev('__game.mode==="playing" && __survival.state.health===100 && __survival.state.day===1'));
// race regression
await send('Page.reload'); for(let i=0;i<24;i++){ if(await ev('window.__nyelipReady===true')) break; await sleep(400);}
await ev('document.getElementById("startBtn").click()'); await sleep(400);
await key('ArrowUp'); await sleep(2800);
check('race regression speed/dist', await ev('__game.mode==="playing" && __game.gameMode==="race" && __game.speed>20 && __game.distance>20'),
  JSON.stringify(await ev('({speed:Math.round(__game.speed),dist:Math.round(__game.distance)})')));
await key('ArrowUp',false);
// mobile portrait survival + D-pad
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
await send('Page.reload'); for(let i=0;i<24;i++){ if(await ev('window.__nyelipReady===true')) break; await sleep(400);}
check('mobile no overflowX', await ev('document.documentElement.scrollWidth<=392'));
await ev('document.getElementById("modeSurvivalBtn").click(); document.getElementById("startBtn").click()'); await sleep(600);
check('mobile survival playing + pad visible', await ev('__game.mode==="playing" && !document.getElementById("survivalPad").hidden && !!document.getElementById("svPunch") && !!document.getElementById("svHorn")'));
let mx0=await ev('__survival.state.player.x');
await ev('document.getElementById("svRight").dispatchEvent(new PointerEvent("pointerdown",{pointerId:7,bubbles:true}))');
await sleep(1400);
await ev('document.getElementById("svRight").dispatchEvent(new PointerEvent("pointerup",{pointerId:7,bubbles:true}))');
check('mobile D-pad walks right', await ev('__survival.state.player.x')>mx0+18, 'dx='+Math.round(await ev('__survival.state.player.x')-mx0));
await shot('survival-mobile.png');
// landscape
await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:2,mobile:true});
await sleep(700);
check('landscape still playing', await ev('__game.mode==="playing"'));
await shot('survival-landscape.png');
console.log('ERRORS:', errs.length?errs.join('\n'):'(tidak ada)');
ws.close(); chrome.kill();
