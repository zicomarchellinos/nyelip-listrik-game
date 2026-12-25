import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const base = process.argv[2] || 'http://localhost:8791/minigames/';
const hubBase = base.replace(/minigames\/?$/, '');
const port = 9342;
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
const st=async g=>JSON.parse(await ev(`JSON.stringify(__santaMini.engines.${g}.state)`));
async function open(id){ await ev(`__santaMini.openGame("${id}")`); await sleep(250);
  await ev('document.getElementById("ovBtn").click()'); await sleep(250); }
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Page.navigate',{url:base}); await sleep(1300);
check('minigames hub 12 cards', await ev('document.querySelectorAll(".card").length')===12);
await shot('shot2-hub.png');
// MATCH
await open('match');
const mv=await ev('JSON.stringify(__santaMini.engines.match.findMove())');
check('match has a move', !!JSON.parse(mv), mv);
await ev(`(()=>{const m=__santaMini.engines.match.findMove();return __santaMini.engines.match.swapCells(m[0],m[1],m[2],m[3])})()`);
await sleep(300);
let s=await st('match');
check('match swap clears & scores', s.score>0 && s.moves===24, JSON.stringify({score:s.score,moves:s.moves}));
await shot('shot2-match.png');
// SNAKE
await open('snake');
const len0=(await st('snake')).length;
await ev('__santaMini.engines.snake.setDir("up")'); await sleep(900);
s=await st('snake');
check('snake moves', s.head.y<9||s.score>0, JSON.stringify(s));
check('snake alive', !s.dead);
await shot('shot2-snake.png');
// BREAKER
await open('breaker');
await ev('__santaMini.engines.breaker.launch()');
let broke=false;
for(let i=0;i<40;i++){ await sleep(200);
  const b=await st('breaker');
  // track ball x via canvas? use paddle follow through state only: move randomly sweeping
  await ev(`__santaMini.engines.breaker.movePaddle(${120+((i*67)%420)})`);
  if(b.score>0){broke=true;break}
  if(!b.launched) await ev('__santaMini.engines.breaker.launch()');
}
s=await st('breaker');
check('breaker breaks brick & scores', broke||s.score>0, JSON.stringify(s));
await shot('shot2-breaker.png');
// TANGKAP
await open('tangkap');
await ev('__santaMini.engines.tangkap.moveSack(360);__santaMini.engines.tangkap.spawnItem("gift",360)');
await sleep(2600);
s=await st('tangkap');
check('tangkap catches gift & scores', s.score>0, JSON.stringify(s));
await shot('shot2-tangkap.png');
// MEMORY
await open('memory');
await ev(`(()=>{const c=__santaMini.engines.memory.state.cards;const a=0;const b=c.findIndex((x,i)=>i>0&&x===c[0]);
  __santaMini.engines.memory.flipCard(a);__santaMini.engines.memory.flipCard(b);})()`);
await sleep(400);
s=await st('memory');
check('memory pair matches', s.matched===1&&s.score>0, JSON.stringify({matched:s.matched,score:s.score}));
await shot('shot2-memory.png');
// SHOOTER
await open('shooter');
await ev('__santaMini.engines.shooter.spawnEnemy("meteor",360)');
let shotKill=false;
for(let i=0;i<30;i++){ await sleep(200); s=await st('shooter'); if(s.score>0){shotKill=true;break} }
check('shooter shoots & kills', shotKill, JSON.stringify(s));
await ev('__santaMini.engines.shooter.spawnBoss()'); await sleep(400);
s=await st('shooter');
check('shooter boss spawns', s.boss===true, JSON.stringify(s));
await shot('shot2-shooter.png');
// RUNNER
await open('runner');
await ev('__santaMini.engines.runner.jump()'); await sleep(350);
s=await st('runner');
check('runner jumps', s.py<346, JSON.stringify(s));
await sleep(1600);
s=await st('runner');
check('runner distance scores', s.dist>5, JSON.stringify(s));
await shot('shot2-runner.png');
// CATUR
await open('catur');
check('chess board 64 squares', await ev('document.querySelectorAll(".chess-sq").length')===64);
const legal=JSON.parse(await ev('JSON.stringify(__santaMini.engines.catur.legalMoves())'));
check('chess 20 legal opening moves', legal.length===20, 'n='+legal.length);
// player move via UI taps e2->e4, AI replies
await ev('__santaMini.engines.catur.tapSquare(52)'); await sleep(150);
await ev('__santaMini.engines.catur.tapSquare(36)'); await sleep(900);
s=await st('catur');
check('chess move + AI reply', s.history>=2&&s.turn==='w', JSON.stringify({history:s.history,turn:s.turn,status:s.status}));
await shot('shot2-catur.png');
// fool's mate correctness (AI off)
await ev('__santaMini.engines.catur.setAI(false);__santaMini.engines.catur.loadFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")');
for(const u of ['f2f3','e7e5','g2g4','d8h4']) await ev(`__santaMini.engines.catur.applyUci("${u}")`);
s=await st('catur');
check("chess fool's mate = checkmate-black", s.status==='checkmate-black', JSON.stringify(s));
// castling + en passant legality via FEN
await ev('__santaMini.engines.catur.loadFen("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1")');
let lm=JSON.parse(await ev('JSON.stringify(__santaMini.engines.catur.legalMoves())'));
check('chess castling both sides legal', lm.some(m=>m.castle==='K')&&lm.some(m=>m.castle==='Q'), JSON.stringify(lm.filter(m=>m.castle)));
await ev('__santaMini.engines.catur.loadFen("4k3/8/8/3Pp3/8/8/8/4K3 w - e6 0 1")');
lm=JSON.parse(await ev('JSON.stringify(__santaMini.engines.catur.legalMoves())'));
check('chess en passant legal', lm.some(m=>m.from==='d5'&&m.to==='e6'), JSON.stringify(lm));
await ev('__santaMini.engines.catur.loadFen("4k3/P7/8/8/8/8/8/4K3 w - - 0 1")');
lm=JSON.parse(await ev('JSON.stringify(__santaMini.engines.catur.legalMoves())'));
check('chess promotion 4 choices', lm.filter(m=>m.promo).length===4, JSON.stringify(lm.filter(m=>m.promo)));
// deep-link new game
await send('Page.navigate',{url:base+'#catur'}); await sleep(1100);
check('deep-link #catur opens chess', await ev('__santaMini.current')==='catur');
// hub utama 13 game + kategori + favorit + search
await send('Page.navigate',{url:hubBase}); await sleep(1800);
await ev('document.getElementById("loadStartBtn") && !document.getElementById("loadStartBtn").hidden && document.getElementById("loadStartBtn").click()');
await sleep(600);
check('chainly games list 13', await ev('document.querySelectorAll("[data-hub-card]").length')===13,
  'n='+await ev('document.querySelectorAll("[data-hub-card]").length'));
check('hub categories puzzle/aksi/strategi', await ev('!!document.querySelector("[data-hub-cat=puzzle]")&&!!document.querySelector("[data-hub-cat=aksi]")&&!!document.querySelector("[data-hub-cat=strategi]")'));
await ev('document.querySelector("[data-hub-cat=strategi]").click()'); await sleep(300);
check('filter strategi = catur only', await ev('document.querySelectorAll("[data-hub-card]").length')===1);
await ev('document.querySelector("[data-hub-cat=semua]").click()'); await sleep(200);
await ev('(()=>{const i=document.getElementById("hubSearch");i.value="snake";i.dispatchEvent(new Event("input",{bubbles:true}))})()');
await sleep(300);
check('search snake', await ev('document.querySelectorAll("[data-hub-card]").length')===1);
await ev('(()=>{const i=document.getElementById("hubSearch");i.value="";i.dispatchEvent(new Event("input",{bubbles:true}))})()');
await sleep(200);
await ev('document.querySelector("[data-hub-fav=catur]").click()'); await sleep(200);
await ev('document.querySelector("[data-hub-cat=favorit]").click()'); await sleep(300);
check('favorite catur filter', await ev('!!document.querySelector("[data-hub-card=catur]")'));
await shot('shot2-hub13.png');
// mobile
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
await send('Page.navigate',{url:base}); await sleep(1100);
check('mobile minigames no overflow-x', await ev('document.documentElement.scrollWidth<=395'), 'sw='+await ev('document.documentElement.scrollWidth'));
await ev('__santaMini.openGame("catur")'); await sleep(400);
check('mobile chess no overflow-x', await ev('document.documentElement.scrollWidth<=395'), 'sw='+await ev('document.documentElement.scrollWidth'));
await shot('shot2-mobile-catur.png');
await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:2,mobile:true});
await ev('__santaMini.openGame("shooter")'); await sleep(400);
check('landscape no overflow-x', await ev('document.documentElement.scrollWidth<=850'), 'sw='+await ev('document.documentElement.scrollWidth'));
await shot('shot2-landscape.png');
console.log('console errors:', errs.length?errs:'none');
check('zero console errors', errs.length===0);
console.log(`\n${pass}/${pass+fail} PASS`);
chrome.kill();
process.exit(fail?1:0);
