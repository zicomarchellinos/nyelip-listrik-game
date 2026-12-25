"use strict";
/* Chainly Games v4 — 8 mini game Santa baru (original).
   Memakai framework di index.html: engines, hud, showOverlay, gameOver, sfx, best/saveBest. */
const g2Style=document.createElement("style");
g2Style.textContent=`
.g2stage{display:none;padding:18px;background:linear-gradient(180deg,#fff,#eaf6ff);color:#123;text-align:center}
.g2stage.on{display:block}
.mem-grid{display:grid;gap:10px;max-width:620px;margin:14px auto}
.mem-card{aspect-ratio:3/4;border:2px solid #c6dcee;border-radius:16px;background:linear-gradient(160deg,#d92b3a,#8f1220);color:#fff;font-size:clamp(24px,6vw,40px);cursor:pointer;display:flex;align-items:center;justify-content:center;transition:transform .25s;min-height:56px}
.mem-card.open{background:#fff;transform:rotateY(180deg)}
.mem-card.done{background:#d9f7e8;border-color:#12805c;opacity:.85}
.chess-wrap{max-width:560px;margin:10px auto}
.chess-board{display:grid;grid-template-columns:repeat(8,1fr);border:6px solid #5b3a1e;border-radius:12px;overflow:hidden;box-shadow:0 14px 34px rgba(0,0,0,.3)}
.chess-sq{aspect-ratio:1;border:0;padding:0;font-size:clamp(26px,7.5vw,44px);cursor:pointer;display:flex;align-items:center;justify-content:center;position:relative;line-height:1}
.chess-sq.light{background:#f3e2c7}.chess-sq.dark{background:#b07a45}
.chess-sq.sel{outline:4px solid #ffc94d;outline-offset:-4px}
.chess-sq.last{box-shadow:inset 0 0 0 4px rgba(255,201,77,.75)}
.chess-sq.check{background:#ff5566!important}
.chess-sq .dot{position:absolute;width:26%;height:26%;border-radius:50%;background:rgba(18,128,92,.65);pointer-events:none}
.chess-sq .cap{position:absolute;inset:4%;border:4px solid rgba(217,43,58,.8);border-radius:50%;pointer-events:none}
.piece-w{color:#fff;text-shadow:0 0 3px #d92b3a,0 2px 3px rgba(0,0,0,.65)}
.piece-b{color:#123d2a;text-shadow:0 0 3px #7fe6bd,0 2px 3px rgba(0,0,0,.5)}
.g2row{display:flex;gap:9px;justify-content:center;flex-wrap:wrap;align-items:center;margin:10px 0;font-weight:700}
.g2row select,.g2row button{font:inherit;font-weight:800;border-radius:999px;padding:9px 15px;border:2px solid #c6dcee;background:#fff;color:#123;cursor:pointer;min-height:42px}
.g2row button.primary{background:linear-gradient(180deg,#f04452,#d92b3a);color:#fff;border-color:#ffb3ba}
.g2note{color:#456;font-size:14px;line-height:1.55;max-width:620px;margin:8px auto}
.card:nth-child(5){border-top-color:#8b5cf6}.card:nth-child(6){border-top-color:#f97316}
.card:nth-child(7){border-top-color:#06b6d4}.card:nth-child(8){border-top-color:#ec4899}
.card:nth-child(9){border-top-color:#84cc16}.card:nth-child(10){border-top-color:#6366f1}
.card:nth-child(11){border-top-color:#eab308}.card:nth-child(12){border-top-color:#5b3a1e}
#promoBar{display:none;gap:8px;justify-content:center;margin:10px 0}
#promoBar.on{display:flex}
#promoBar button{font-size:34px;padding:6px 14px}
`;
document.head.appendChild(g2Style);
function g2Pos(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height}}
function g2rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function g2bg(w,h,c1,c2){const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,c1);g.addColorStop(1,c2);ctx.fillStyle=g;ctx.fillRect(0,0,w,h)}
function g2HideDom(){document.querySelectorAll(".g2stage").forEach(el=>el.classList.remove("on"))}

/* ================= 5) SANTA PUZZLE MATCH ================= */
engines.match=(()=>{
 const N=8,T=64,OX=48,OY=64,W=OX*2+N*T,H=OY+N*T+18;
 const TYPES=[["🔴","#d92b3a"],["🟢","#12805c"],["⭐","#f5b921"],["🎁","#8b5cf6"],["🔔","#f97316"],["🍬","#ec4899"]];
 let grid,score,moves,level,target,sel,hintCells,flash,msg,msgT,busy;
 const rndT=()=>irand(0,TYPES.length-1);
 function matches(g){
  const hit=new Set();
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const v=g[y][x];
   if(x+2<N&&g[y][x+1]===v&&g[y][x+2]===v){hit.add(x+","+y);hit.add((x+1)+","+y);hit.add((x+2)+","+y)}
   if(y+2<N&&g[y+1][x]===v&&g[y+2][x]===v){hit.add(x+","+y);hit.add(x+","+(y+1));hit.add(x+","+(y+2))}}
  return hit;
 }
 function findMove(g){
  g=g||grid;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++)for(const[dx,dy]of[[1,0],[0,1]]){
   const nx=x+dx,ny=y+dy;if(nx>=N||ny>=N)continue;
   [g[y][x],g[ny][nx]]=[g[ny][nx],g[y][x]];
   const ok=matches(g).size>0;
   [g[y][x],g[ny][nx]]=[g[ny][nx],g[y][x]];
   if(ok)return[x,y,nx,ny];
  }
  return null;
 }
 function gen(){
  do{grid=Array.from({length:N},()=>Array.from({length:N},rndT));
   let hit=matches(grid),guard=0;
   while(hit.size&&guard++<60){for(const k of hit){const[x,y]=k.split(",").map(Number);grid[y][x]=rndT()}hit=matches(grid)}
  }while(!findMove(grid));
 }
 function setup(){setCanvas(W,H,640);reset();sync();
  showOverlay("🧩","Santa Puzzle Match","Tukar dua ornamen bersebelahan untuk membuat garis 3 atau lebih. Ledakan berantai memberi combo! Capai target skor sebelum langkah habis. Tombol <b>💡 Petunjuk</b> di kanan atas papan.","▶ Main")}
 function reset(){score=0;level=1;moves=25;target=3000;sel=null;hintCells=null;flash=[];msg="";msgT=0;busy=false;gen()}
 function start(){reset();sync()}
 function sync(){hud([["🎁 Skor",score.toLocaleString("id-ID")],["🎯 Target",target.toLocaleString("id-ID")],["👣 Langkah",moves],["🎄 Level",level],["🏆 Terbaik",best("match").toLocaleString("id-ID")]])}
 function resolve(){
  let chain=0;
  while(true){
   const hit=matches(grid);if(!hit.size)break;
   chain++;const pts=hit.size*40*chain+(hit.size>=5?200:0);score+=pts;
   flash=[...hit].map(k=>{const[x,y]=k.split(",").map(Number);return{x,y,t:.35}});
   msg=(chain>1?"🔥 Combo ×"+chain+"! ":"")+"+"+pts;msgT=1.2;sfx.score();
   for(const k of hit){const[x,y]=k.split(",").map(Number);grid[y][x]=-1}
   for(let x=0;x<N;x++){const col=[];for(let y=N-1;y>=0;y--)if(grid[y][x]>=0)col.push(grid[y][x]);
    for(let y=N-1;y>=0;y--)grid[y][x]=col[N-1-y]!==undefined?col[N-1-y]:rndT()}
  }
  if(chain&&!findMove(grid)){msg="Tidak ada langkah — papan diacak 🎄";msgT=1.6;gen()}
  return chain;
 }
 function swapCells(x1,y1,x2,y2){
  if(busy||Math.abs(x1-x2)+Math.abs(y1-y2)!==1)return false;
  [grid[y1][x1],grid[y2][x2]]=[grid[y2][x2],grid[y1][x1]];
  if(!matches(grid).size){[grid[y1][x1],grid[y2][x2]]=[grid[y2][x2],grid[y1][x1]];sfx.bad();msg="Tidak jadi garis, tukar lagi ya";msgT=1;sel=null;return false}
  moves--;sel=null;hintCells=null;resolve();saveBest("match",score);sync();
  if(score>=target){level++;target=Math.round(target*1.6);moves+=18;msg="🎄 Level "+level+"! Target baru "+target.toLocaleString("id-ID");msgT=2;sfx.power();sync()}
  else if(moves<=0){gameOver("🧩","Langkah Habis!","Skor akhirmu <b>"+score.toLocaleString("id-ID")+"</b> · Level "+level+" · Terbaik "+best("match").toLocaleString("id-ID")+".")}
  return true;
 }
 function cellAt(p){const x=Math.floor((p.x-OX)/T),y=Math.floor((p.y-OY)/T);return x>=0&&y>=0&&x<N&&y<N?[x,y]:null}
 let dragFrom=null;
 function tap(e){
  const p=g2Pos(e);
  if(p.x>W-150&&p.y<52){const m=findMove();hintCells=m;msg=m?"💡 Tukar dua ornamen yang berdenyut":"Papan akan diacak";msgT=1.6;sfx.bell();return}
  const c=cellAt(p);if(!c)return;dragFrom=c;
  if(sel&&Math.abs(sel[0]-c[0])+Math.abs(sel[1]-c[1])===1){swapCells(sel[0],sel[1],c[0],c[1]);return}
  sel=c;sfx.eat();
 }
 cv.addEventListener("pointerup",e=>{
  if(current!=="match"||state!=="playing"||!dragFrom)return;
  const p=g2Pos(e),c=cellAt(p);
  if(c&&Math.abs(c[0]-dragFrom[0])+Math.abs(c[1]-dragFrom[1])===1)swapCells(dragFrom[0],dragFrom[1],c[0],c[1]);
  dragFrom=null;
 });
 function update(dt){if(msgT>0)msgT-=dt;flash=flash.filter(f=>(f.t-=dt)>0)}
 function draw(){
  g2bg(W,H,"#123a6e","#071a33");
  ctx.fillStyle="#fff";ctx.font="900 24px system-ui";ctx.textAlign="left";ctx.textBaseline="middle";
  ctx.fillText("🧩 Santa Puzzle Match",18,30);
  ctx.fillStyle="rgba(255,255,255,.16)";g2rr(W-148,12,132,38,19);ctx.fill();
  ctx.fillStyle="#ffc94d";ctx.font="800 16px system-ui";ctx.textAlign="center";ctx.fillText("💡 Petunjuk",W-82,32);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const px=OX+x*T,py=OY+y*T,v=grid[y][x];
   ctx.fillStyle=(x+y)%2?"rgba(255,255,255,.10)":"rgba(255,255,255,.17)";
   g2rr(px+3,py+3,T-6,T-6,14);ctx.fill();
   if(v>=0){ctx.beginPath();ctx.arc(px+T/2,py+T/2,24,0,6.29);ctx.fillStyle=TYPES[v][1];ctx.fill();
    ctx.strokeStyle="rgba(255,255,255,.75)";ctx.lineWidth=2;ctx.stroke();
    ctx.font="26px serif";ctx.fillText(TYPES[v][0],px+T/2,py+T/2+2)}
  }
  if(sel){ctx.strokeStyle="#ffc94d";ctx.lineWidth=4;g2rr(OX+sel[0]*T+2,OY+sel[1]*T+2,T-4,T-4,15);ctx.stroke()}
  if(hintCells){const pulse=3+Math.sin(performance.now()/160)*2;ctx.strokeStyle="#7fe6bd";ctx.lineWidth=pulse;
   g2rr(OX+hintCells[0]*T+2,OY+hintCells[1]*T+2,T-4,T-4,15);ctx.stroke();
   g2rr(OX+hintCells[2]*T+2,OY+hintCells[3]*T+2,T-4,T-4,15);ctx.stroke()}
  for(const f of flash){ctx.fillStyle="rgba(255,255,255,"+(f.t)+")";g2rr(OX+f.x*T+3,OY+f.y*T+3,T-6,T-6,14);ctx.fill()}
  if(msgT>0){ctx.fillStyle="#ffc94d";ctx.font="900 21px system-ui";ctx.fillText(msg,W/2,H-8)}
 }
 function key(e,down){if(down&&(e.key==="h"||e.key==="H"))hintCells=findMove()}
 return{setup,start,update,draw,key,tap,swapCells,findMove:()=>findMove(),
  get state(){return{score,moves,level,target,grid:grid?grid.map(r=>[...r]):[]}}};
})();

/* ================= 6) RUSA SNAKE ================= */
engines.snake=(()=>{
 const COLS=24,ROWS=18,T=30,W=COLS*T,H=ROWS*T;
 let snake,dir,queue,food,golden,goldenT,score,tick,tickEvery,wrap,dead;
 function placeFood(){let p;do{p={x:irand(0,COLS-1),y:irand(0,ROWS-1)}}while(snake.some(s=>s.x===p.x&&s.y===p.y));return p}
 function setup(){setCanvas(W,H,780);reset();sync();
  showOverlay("🦌","Rusa Snake","Rusa menarik kereta hadiah — makan 🍪 kue & 🎁 hadiah biar kereta makin panjang. Tangkap ⭐ emas sebelum hilang! Jangan menabrak dinding atau kereta sendiri.","▶ Main")}
 function reset(){snake=[{x:8,y:9},{x:7,y:9},{x:6,y:9}];dir={x:1,y:0};queue=[];score=0;tick=0;tickEvery=.16;golden=null;goldenT=0;dead=false;food=placeFood()}
 function start(){reset();sync()}
 function sync(){hud([["🎁 Skor",score],["🦌 Panjang",snake.length],["🧱 Mode",wrap?"Tembus dinding":"Dinding"],["🏆 Terbaik",best("snake")]])}
 function setDir(name){const m={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};const d=m[name];if(!d)return;
  const last=queue.length?queue[queue.length-1]:dir;
  if(d.x===-last.x&&d.y===-last.y)return;if(queue.length<3)queue.push(d)}
 function step(){
  if(queue.length)dir=queue.shift();
  let head={x:snake[0].x+dir.x,y:snake[0].y+dir.y};
  if(wrap){head.x=(head.x+COLS)%COLS;head.y=(head.y+ROWS)%ROWS}
  else if(head.x<0||head.y<0||head.x>=COLS||head.y>=ROWS)return die();
  if(snake.some(s=>s.x===head.x&&s.y===head.y))return die();
  snake.unshift(head);
  if(head.x===food.x&&head.y===food.y){score+=10;sfx.eat();food=placeFood();
   tickEvery=Math.max(.075,tickEvery-.004);
   if(!golden&&Math.random()<.35){golden=placeFood();goldenT=6}
  }else if(golden&&head.x===golden.x&&head.y===golden.y){score+=50;golden=null;sfx.power()}
  else snake.pop();
  saveBest("snake",score);sync();
 }
 function die(){if(dead)return;dead=true;sfx.hit();saveBest("snake",score);
  gameOver("🦌","Kereta Rusa Berhenti!","Skor <b>"+score+"</b> · Panjang "+snake.length+" · Terbaik "+best("snake")+". Rusanya istirahat dulu ya.")}
 function update(dt){if(dead)return;tick+=dt;
  if(golden){goldenT-=dt;if(goldenT<=0)golden=null}
  while(tick>=tickEvery){tick-=tickEvery;step();if(dead)break}}
 function draw(){
  g2bg(W,H,"#0d3468","#071a33");
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if((x+y)%2){ctx.fillStyle="rgba(255,255,255,.05)";ctx.fillRect(x*T,y*T,T,T)}
  ctx.strokeStyle=wrap?"rgba(127,230,189,.7)":"rgba(255,85,102,.85)";ctx.lineWidth=5;ctx.strokeRect(2,2,W-4,H-4);
  ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.font="24px serif";ctx.fillText("🍪",food.x*T+T/2,food.y*T+T/2+1);
  if(golden){ctx.font=(26+Math.sin(performance.now()/130)*4)+"px serif";ctx.fillText("⭐",golden.x*T+T/2,golden.y*T+T/2+1)}
  snake.forEach((s,i)=>{
   if(i===0){ctx.font="30px serif";ctx.fillText("🦌",s.x*T+T/2,s.y*T+T/2+1)}
   else{ctx.fillStyle=i%2?"#d92b3a":"#12805c";g2rr(s.x*T+3,s.y*T+3,T-6,T-6,8);ctx.fill();
    ctx.font="16px serif";ctx.fillText(i%3?"🎁":"🔔",s.x*T+T/2,s.y*T+T/2+1)}
  });
 }
 function key(e,down){if(!down)return;
  const m={ArrowUp:"up",w:"up",W:"up",ArrowDown:"down",s:"down",S:"down",ArrowLeft:"left",a:"left",A:"left",ArrowRight:"right",d:"right",D:"right"};
  if(m[e.key]){e.preventDefault();setDir(m[e.key])}
  if(e.key==="t"||e.key==="T"){wrap=!wrap;sync()}}
 let ts=null;
 cv.addEventListener("pointerdown",e=>{if(current==="snake")ts={x:e.clientX,y:e.clientY}});
 cv.addEventListener("pointerup",e=>{if(current!=="snake"||!ts||state!=="playing")return;
  const dx=e.clientX-ts.x,dy=e.clientY-ts.y;
  if(Math.hypot(dx,dy)>22)setDir(Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up"));ts=null});
 return{setup,start,update,draw,key,setDir,get state(){return{score,length:snake.length,head:{...snake[0]},food:{...food},dead,wrap:!!wrap}}};
})();
document.querySelectorAll(".dpad button").forEach(b=>b.addEventListener("pointerdown",()=>{
 if(current==="snake"&&state==="playing")engines.snake.setDir(b.dataset.dir);
}));

/* ================= 7) SANTA BREAKER ================= */
engines.breaker=(()=>{
 const W=640,H=560;
 let paddle,balls,bricks,powers,bolts,score,lives,level,wideT,laserT,launched,keys;
 const COLORS=["#d92b3a","#f97316","#f5b921","#12805c","#2f9be8","#8b5cf6"];
 function makeBricks(){
  bricks=[];const rows=4+Math.min(3,level-1),cols=9,bw=62,bh=26;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
   if(level>1&&(r+c+level)%7===0)continue;
   bricks.push({x:26+c*(bw+4),y:64+r*(bh+6),w:bw,h:bh,hp:r<2&&level>1?2:1,maxHp:r<2&&level>1?2:1,c:COLORS[r%COLORS.length],alive:true});
  }
 }
 function setup(){setCanvas(W,H,680);reset();sync();
  showOverlay("🧱","Santa Breaker","Geser papan kereta Santa, pantulkan bola salju untuk memecahkan balok hadiah. Tangkap power-up: ↔️ papan lebar, 🔮 multibola, ⭐ laser bintang, ❤️ nyawa.","▶ Main")}
 function reset(){score=0;lives=3;level=1;wideT=0;laserT=0;powers=[];bolts=[];keys={};
  paddle={x:W/2,w:104,h:16,y:H-42};balls=[{x:W/2,y:H-66,vx:0,vy:0,r:10}];launched=false;makeBricks()}
 function start(){reset();sync()}
 function sync(){hud([["🎁 Skor",score.toLocaleString("id-ID")],["❤️ Nyawa","🎅".repeat(Math.max(0,lives))||"—"],["🎄 Level",level],["🧱 Sisa balok",bricks?bricks.filter(b=>b.alive).length:0],["🏆 Terbaik",best("breaker").toLocaleString("id-ID")]])}
 function launch(){if(launched)return;launched=true;const b=balls[0];b.vx=rand(-150,150);b.vy=-380;sfx.launch()}
 function movePaddle(x){paddle.x=clamp(x,paddle.w/2+6,W-paddle.w/2-6);
  if(!launched&&balls[0]){balls[0].x=paddle.x;balls[0].y=paddle.y-16}}
 function breakBrick(br){
  br.hp--;if(br.hp>0){sfx.bump();return}
  br.alive=false;score+=60;sfx.score();
  if(Math.random()<.2)powers.push({x:br.x+br.w/2,y:br.y+br.h,vy:150,type:["wide","multi","laser","life"][irand(0,3)]});
  saveBest("breaker",score);sync();
  if(bricks.every(b=>!b.alive)){level++;score+=500;makeBricks();balls=[{x:paddle.x,y:paddle.y-16,vx:0,vy:0,r:10}];launched=false;powers=[];bolts=[];sfx.power();sync()}
 }
 function update(dt){
  if(keys.left)movePaddle(paddle.x-520*dt);
  if(keys.right)movePaddle(paddle.x+520*dt);
  paddle.w=wideT>0?168:104;if(wideT>0)wideT-=dt;if(laserT>0)laserT-=dt;
  if(!launched)movePaddle(paddle.x);
  const sub=5,sdt=dt/sub;
  for(let s=0;s<sub;s++)for(const b of balls){
   if(!launched)continue;
   b.x+=b.vx*sdt;b.y+=b.vy*sdt;
   if(b.x<b.r+6){b.x=b.r+6;b.vx=Math.abs(b.vx)}if(b.x>W-b.r-6){b.x=W-b.r-6;b.vx=-Math.abs(b.vx)}
   if(b.y<b.r+6){b.y=b.r+6;b.vy=Math.abs(b.vy)}
   if(b.vy>0&&b.y+b.r>=paddle.y&&b.y-b.r<paddle.y+paddle.h&&Math.abs(b.x-paddle.x)<paddle.w/2+b.r){
    const rel=clamp((b.x-paddle.x)/(paddle.w/2),-1,1),sp=Math.min(560,Math.hypot(b.vx,b.vy)*1.03+8);
    const ang=-Math.PI/2+rel*1.05;b.vx=Math.cos(ang)*sp;b.vy=Math.sin(ang)*sp;b.y=paddle.y-b.r;sfx.flip();
   }
   for(const br of bricks){if(!br.alive)continue;
    if(b.x+b.r>br.x&&b.x-b.r<br.x+br.w&&b.y+b.r>br.y&&b.y-b.r<br.y+br.h){
     const overlapL=b.x+b.r-br.x,overlapR=br.x+br.w-(b.x-b.r),overlapT=b.y+b.r-br.y,overlapB=br.y+br.h-(b.y-b.r);
     const m=Math.min(overlapL,overlapR,overlapT,overlapB);
     if(m===overlapL||m===overlapR)b.vx*=-1;else b.vy*=-1;
     breakBrick(br);break;
    }}
  }
  balls=balls.filter(b=>b.y<H+30);
  if(launched&&!balls.length){
   lives--;sfx.hit();saveBest("breaker",score);sync();
   if(lives<=0){gameOver("🧱","Bola Salju Habis!","Skor <b>"+score.toLocaleString("id-ID")+"</b> · Level "+level+" · Terbaik "+best("breaker").toLocaleString("id-ID")+".");return}
   balls=[{x:paddle.x,y:paddle.y-16,vx:0,vy:0,r:10}];launched=false;wideT=0;laserT=0;
  }
  for(const p of powers){p.y+=p.vy*dt;
   if(p.y>paddle.y-8&&p.y<paddle.y+24&&Math.abs(p.x-paddle.x)<paddle.w/2+16){
    p.caught=true;sfx.power();
    if(p.type==="wide")wideT=12;
    if(p.type==="laser")laserT=10;
    if(p.type==="life")lives=Math.min(5,lives+1);
    if(p.type==="multi"&&balls.length<4){const b=balls[0]||{x:paddle.x,y:paddle.y-30};balls.push({x:b.x,y:b.y,vx:rand(-260,260),vy:-360,r:10});launched=true}
    sync();
   }}
  powers=powers.filter(p=>!p.caught&&p.y<H+30);
  for(const bolt of bolts){bolt.y-=560*dt;
   for(const br of bricks)if(br.alive&&bolt.x>br.x&&bolt.x<br.x+br.w&&bolt.y>br.y&&bolt.y<br.y+br.h){bolt.dead=true;breakBrick(br);break}}
  bolts=bolts.filter(b=>!b.dead&&b.y>-20);
 }
 function shoot(){if(laserT>0){bolts.push({x:paddle.x-paddle.w/2+8,y:paddle.y-8},{x:paddle.x+paddle.w/2-8,y:paddle.y-8});sfx.bell()}}
 function draw(){
  g2bg(W,H,"#123a6e","#071a33");
  ctx.textAlign="center";ctx.textBaseline="middle";
  for(const br of bricks){if(!br.alive)continue;
   ctx.fillStyle=br.c;g2rr(br.x,br.y,br.w,br.h,7);ctx.fill();
   ctx.strokeStyle="rgba(255,255,255,.8)";ctx.lineWidth=2;ctx.stroke();
   ctx.font="16px serif";ctx.fillText(br.hp>1?"🎁":"🎀",br.x+br.w/2,br.y+br.h/2+1)}
  const icons={wide:"↔️",multi:"🔮",laser:"⭐",life:"❤️"};
  ctx.font="24px serif";for(const p of powers)ctx.fillText(icons[p.type],p.x,p.y);
  ctx.fillStyle="#ffc94d";for(const bolt of bolts){ctx.beginPath();ctx.arc(bolt.x,bolt.y,5,0,6.29);ctx.fill()}
  // sleigh paddle
  ctx.fillStyle="#d92b3a";g2rr(paddle.x-paddle.w/2,paddle.y,paddle.w,paddle.h,9);ctx.fill();
  ctx.strokeStyle="#ffc94d";ctx.lineWidth=3;ctx.stroke();
  ctx.font="26px serif";ctx.fillText("🎅",paddle.x,paddle.y-4);
  for(const b of balls){const g=ctx.createRadialGradient(b.x-3,b.y-3,2,b.x,b.y,b.r);
   g.addColorStop(0,"#fff");g.addColorStop(1,"#a9cfe8");ctx.fillStyle=g;
   ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,6.29);ctx.fill()}
  if(!launched){ctx.fillStyle="#ffc94d";ctx.font="900 19px system-ui";ctx.fillText("Ketuk / Spasi untuk meluncurkan bola salju ❄️",W/2,H-92)}
  if(laserT>0){ctx.fillStyle="#7fe6bd";ctx.font="800 15px system-ui";ctx.fillText("⭐ Laser aktif — Spasi/ketuk untuk menembak",W/2,28)}
 }
 function key(e,down){
  if(e.key==="ArrowLeft"||e.key==="a"||e.key==="A"){e.preventDefault();keys.left=down}
  if(e.key==="ArrowRight"||e.key==="d"||e.key==="D"){e.preventDefault();keys.right=down}
  if(down&&e.key===" "){e.preventDefault();if(!launched)launch();else shoot()}
 }
 cv.addEventListener("pointermove",e=>{if(current==="breaker"&&state==="playing")movePaddle(g2Pos(e).x)});
 function tap(){if(!launched)launch();else shoot()}
 return{setup,start,update,draw,key,tap,launch,movePaddle,
  get state(){return{score,lives,level,launched,bricksLeft:bricks?bricks.filter(b=>b.alive).length:0,balls:balls?balls.length:0}}};
})();

/* ================= 8) TANGKAP HADIAH ================= */
engines.tangkap=(()=>{
 const W=720,H=520;
 let sackX,items,score,lives,combo,timeLeft,spawnT,elapsed,keys;
 const KINDS={gift:{e:"🎁",pts:30},cookie:{e:"🍪",pts:15},star:{e:"⭐",pts:60},coal:{e:"🪨",bad:true},bomb:{e:"💣",bad:true}};
 function setup(){setCanvas(W,H,780);reset();sync();
  showOverlay("🎯","Tangkap Hadiah","Geser karung Santa untuk menangkap 🎁 hadiah, 🍪 kue, dan ⭐ bintang yang jatuh. Hindari 🪨 batu bara dan 💣 bom! Waktunya 60 detik.","▶ Main")}
 function reset(){sackX=W/2;items=[];score=0;lives=3;combo=0;timeLeft=60;spawnT=0;elapsed=0;keys={}}
 function start(){reset();sync()}
 function sync(){hud([["🎁 Skor",score],["⏱️ Waktu",Math.ceil(timeLeft)+" dtk"],["🔥 Combo",combo],["❤️ Nyawa","🎅".repeat(Math.max(0,lives))||"—"],["🏆 Terbaik",best("tangkap")]])}
 function spawnItem(type,x){
  if(!type){const r=Math.random();type=r<.42?"gift":r<.68?"cookie":r<.8?"star":r<.92?"coal":"bomb"}
  items.push({type,x:x!==undefined?x:rand(36,W-36),y:-30,vy:rand(150,230)+elapsed*4.2,rot:rand(-.4,.4)});
 }
 function update(dt){
  elapsed+=dt;timeLeft-=dt;spawnT-=dt;
  if(keys.left)sackX-=560*dt;if(keys.right)sackX+=560*dt;
  sackX=clamp(sackX,52,W-52);
  if(spawnT<=0){spawnItem();spawnT=clamp(.85-elapsed*.008,.34,.85)}
  for(const it of items){
   it.y+=it.vy*dt;
   if(it.y>H-92&&it.y<H-38&&Math.abs(it.x-sackX)<58){
    it.caught=true;
    if(KINDS[it.type].bad){lives--;combo=0;sfx.hit()}
    else{combo++;score+=KINDS[it.type].pts+Math.min(50,combo*2);sfx.eat()}
    saveBest("tangkap",score);sync();
   }else if(it.y>H+24){it.caught=true;if(!KINDS[it.type].bad)combo=0}
  }
  items=items.filter(i=>!i.caught);
  if(Math.floor(timeLeft)!==update._sec){update._sec=Math.floor(timeLeft);sync()}
  if(lives<=0||timeLeft<=0){saveBest("tangkap",score);
   gameOver("🎅",lives<=0?"Karung Santa Penuh Batu Bara!":"Waktu Habis!",
    "Skor akhirmu <b>"+score+"</b> · Terbaik "+best("tangkap")+". Hadiahnya siap dibagikan! 🎁")}
 }
 function draw(){
  g2bg(W,H,"#274b7a","#0a2c57");
  ctx.font="34px serif";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillText("🌕",W-56,46);
  for(let i=0;i<7;i++)ctx.fillText(i%2?"🏠":"🎄",54+i*104,H-26);
  ctx.fillStyle="#fff";ctx.fillRect(0,H-34,W,34);
  for(const it of items){ctx.save();ctx.translate(it.x,it.y);ctx.rotate(it.rot);ctx.font="38px serif";ctx.fillText(KINDS[it.type].e,0,0);ctx.restore()}
  // Santa + sack
  ctx.font="44px serif";ctx.fillText("🎅",sackX-44,H-78);
  ctx.fillStyle="#8f1220";g2rr(sackX-50,H-88,100,58,24);ctx.fill();
  ctx.strokeStyle="#ffc94d";ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle="#5b3a1e";ctx.fillRect(sackX-50,H-92,100,12);
  ctx.font="24px serif";ctx.fillText("🎁",sackX,H-58);
  if(combo>=5){ctx.fillStyle="#ffc94d";ctx.font="900 24px system-ui";ctx.fillText("🔥 Combo ×"+combo,W/2,36)}
 }
 function key(e,down){
  if(e.key==="ArrowLeft"||e.key==="a"||e.key==="A"){e.preventDefault();keys.left=down}
  if(e.key==="ArrowRight"||e.key==="d"||e.key==="D"){e.preventDefault();keys.right=down}
 }
 cv.addEventListener("pointermove",e=>{if(current==="tangkap"&&state==="playing")sackX=clamp(g2Pos(e).x,52,W-52)});
 function tap(e){sackX=clamp(g2Pos(e).x,52,W-52)}
 return{setup,start,update,draw,key,tap,spawnItem,moveSack:x=>{sackX=clamp(x,52,W-52)},
  get state(){return{score,lives,combo,timeLeft:Math.round(timeLeft),items:items?items.length:0,sackX:Math.round(sackX)}}};
})();

/* ================= 9) MEMORY CARD NATAL (DOM) ================= */
engines.memory=(()=>{
 const ICONS=["🎅","🎄","🎁","⭐","🦌","⛄","🔔","🍪","🧦","🕯️","❄️","🍬","🛷","🧝","🎀"];
 const SIZES=[[4,3],[4,4],[5,4],[6,5]];
 let stage,gridEl,infoEl,cards,open,matched,moves,level,score,time,lock;
 function buildDom(){
  if(stage)return;
  stage=document.createElement("div");stage.className="g2stage";stage.id="memoryStage";
  stage.innerHTML=`<div class="g2note" id="memInfo"></div><div class="mem-grid" id="memGrid"></div>
   <p class="g2note">Ketuk dua kartu untuk membuka pasangan gambar Natal yang sama. Makin sedikit langkah dan makin cepat, makin besar skornya!</p>`;
  $("stage").appendChild(stage);gridEl=stage.querySelector("#memGrid");infoEl=stage.querySelector("#memInfo");
 }
 function setup(){buildDom();g2HideDom();stage.classList.add("on");$("stage").style.maxWidth="760px";
  score=0;level=1;newLevel();sync();
  showOverlay("🃏","Memory Card Natal","Buka pasangan kartu gambar Natal yang sama. Selesaikan papan untuk naik level — papannya makin besar!","▶ Main")}
 function newLevel(){
  const[cols,rows]=SIZES[Math.min(level-1,SIZES.length-1)];
  const pairs=cols*rows/2;
  const deck=[...ICONS.slice(0,pairs),...ICONS.slice(0,pairs)];
  for(let i=deck.length-1;i>0;i--){const j=irand(0,i);[deck[i],deck[j]]=[deck[j],deck[i]]}
  cards=deck.map(icon=>({icon,open:false,done:false}));
  open=[];matched=0;moves=0;time=0;lock=false;
  gridEl.style.gridTemplateColumns=`repeat(${cols},1fr)`;
  gridEl.innerHTML=cards.map((c,i)=>`<button type="button" class="mem-card" data-mem="${i}" aria-label="Kartu ${i+1}">🎄</button>`).join("");
  gridEl.querySelectorAll("[data-mem]").forEach(b=>b.onclick=()=>flipCard(+b.dataset.mem));
  infoEl.innerHTML=`🎄 Level ${level} · papan ${cols}×${rows} · ${pairs} pasangan`;
 }
 function start(){score=0;level=1;newLevel();sync()}
 function sync(){hud([["🎁 Skor",score],["👣 Langkah",moves||0],["⏱️ Waktu",Math.floor(time||0)+" dtk"],["🃏 Pasangan",matched+"/"+(cards?cards.length/2:0)],["🏆 Terbaik",best("memory")]])}
 function flipCard(i){
  if(state!=="playing"||lock||!cards[i]||cards[i].open||cards[i].done)return false;
  cards[i].open=true;open.push(i);sfx.eat();paint();
  if(open.length<2)return true;
  moves++;lock=true;
  const[a,b]=open;
  if(cards[a].icon===cards[b].icon){
   cards[a].done=cards[b].done=true;matched++;score+=120;sfx.good();open=[];lock=false;paint();sync();
   if(matched>=cards.length/2){
    const bonus=Math.max(0,600-moves*12-Math.floor(time)*4);score+=bonus;saveBest("memory",score);sync();
    if(level>=SIZES.length){gameOver("🃏","Semua Papan Selesai!","Skor akhirmu <b>"+score+"</b> · Terbaik "+best("memory")+". Ingatanmu setajam bintang Natal! ⭐");return true}
    level++;sfx.power();newLevel();sync();
    showOverlay("🎄","Level "+level+"!","Bonus penyelesaian +"+bonus+". Papan berikutnya lebih besar, semangat!","▶ Lanjut");state="ready";
   }
  }else{
   sfx.bad();
   setTimeout(()=>{if(current!=="memory")return;cards[a].open=cards[b].open=false;open=[];lock=false;paint()},720);
  }
  sync();return true;
 }
 function paint(){
  gridEl.querySelectorAll("[data-mem]").forEach((b,i)=>{
   const c=cards[i];b.textContent=c.open||c.done?c.icon:"🎄";
   b.classList.toggle("open",c.open&&!c.done);b.classList.toggle("done",c.done);
  });
 }
 function update(dt){time+=dt;if(Math.floor(time)!==update._s){update._s=Math.floor(time);sync()}}
 return{setup,start,update,draw(){},flipCard,
  get state(){return{score,moves,level,matched,pairs:cards?cards.length/2:0,cards:cards?cards.map(c=>c.icon):[]}}};
})();

/* ================= 10) SANTA SPACE SHOOTER ================= */
engines.shooter=(()=>{
 const W=720,H=540;
 let ship,bullets,enemies,powers,parts,stars,score,lives,wave,kills,shieldT,doubleT,fireT,spawnT,boss,keys;
 function setup(){setCanvas(W,H,780);reset();sync();
  showOverlay("🚀","Santa Space Shooter","Kereta Santa meluncur ke luar angkasa! Tembak ☄️ meteor dan 🌩️ awan badai, ambil power-up, dan kalahkan <b>Boss Awan Badai</b> tiap 5 gelombang.","▶ Main")}
 function reset(){ship={x:W/2,y:H-70};bullets=[];enemies=[];powers=[];parts=[];
  stars=Array.from({length:70},()=>({x:rand(0,W),y:rand(0,H),s:rand(30,130),r:rand(1,2.6)}));
  score=0;lives=3;wave=1;kills=0;shieldT=0;doubleT=0;fireT=0;spawnT=0;boss=null;keys={}}
 function start(){reset();sync()}
 function sync(){hud([["🎁 Skor",score.toLocaleString("id-ID")],["🌊 Gelombang",wave],["❤️ Nyawa","🎅".repeat(Math.max(0,lives))||"—"],
  ["🛡️ Perisai",shieldT>0?Math.ceil(shieldT)+" dtk":"—"],["🏆 Terbaik",best("shooter").toLocaleString("id-ID")]])}
 function spawnEnemy(type,x){
  if(!type)type=Math.random()<.68?"meteor":"cloud";
  enemies.push({type,x:x!==undefined?x:rand(40,W-40),y:-36,vy:rand(95,150)+wave*11,vx:rand(-36,36),
   hp:type==="cloud"?3:1,r:type==="cloud"?30:24,shootT:rand(1.2,2.6),t:rand(0,6)});
 }
 function spawnBoss(){boss={x:W/2,y:86,vx:95,hp:60+wave*8,maxHp:60+wave*8,r:58,shootT:1,t:0};sfx.power()}
 function shoot(){
  bullets.push({x:ship.x,y:ship.y-30,vy:-560,foe:false});
  if(doubleT>0){bullets.push({x:ship.x-20,y:ship.y-18,vy:-540,foe:false});bullets.push({x:ship.x+20,y:ship.y-18,vy:-540,foe:false})}
  sfx.flap();
 }
 function explode(x,y,n){for(let i=0;i<(n||12);i++)parts.push({x,y,vx:rand(-190,190),vy:rand(-190,190),t:rand(.3,.7),e:["✨","❄️","⭐"][irand(0,2)]})}
 function hurt(){
  if(shieldT>0){shieldT=0;sfx.bump();sync();return}
  lives--;explode(ship.x,ship.y,20);sfx.hit();saveBest("shooter",score);sync();
  if(lives<=0)gameOver("🚀","Kereta Santa Kembali ke Bumi!","Skor <b>"+score.toLocaleString("id-ID")+"</b> · Gelombang "+wave+" · Terbaik "+best("shooter").toLocaleString("id-ID")+".");
  else shieldT=2;
 }
 function update(dt){
  for(const s of stars){s.y+=s.s*dt;if(s.y>H){s.y=-4;s.x=rand(0,W)}}
  if(keys.left)ship.x-=430*dt;if(keys.right)ship.x+=430*dt;
  if(keys.up)ship.y-=330*dt;if(keys.down)ship.y+=330*dt;
  ship.x=clamp(ship.x,38,W-38);ship.y=clamp(ship.y,H*.42,H-42);
  if(shieldT>0)shieldT-=dt;if(doubleT>0)doubleT-=dt;
  fireT-=dt;if(fireT<=0){shoot();fireT=doubleT>0?.24:.3}
  if(!boss){spawnT-=dt;
   if(spawnT<=0){spawnEnemy();spawnT=clamp(1.05-wave*.07,.38,1.05)}}
  for(const b of bullets){b.y+=b.vy*dt;if(b.vx)b.x+=b.vx*dt}
  for(const e of enemies){
   e.t+=dt;e.y+=e.vy*dt;e.x+=e.vx*dt+Math.sin(e.t*2.4)*36*dt;
   if(e.type==="cloud"){e.shootT-=dt;
    if(e.shootT<=0&&e.y>0){e.shootT=rand(1.6,2.8);
     bullets.push({x:e.x,y:e.y+26,vy:285,vx:clamp((ship.x-e.x)*.55,-130,130),foe:true})}}
   if(Math.hypot(e.x-ship.x,e.y-ship.y)<e.r+28){e.hp=0;e.dead=true;explode(e.x,e.y);hurt();if(state!=="playing")return}
  }
  if(boss){
   boss.t+=dt;boss.x+=boss.vx*dt;if(boss.x<90||boss.x>W-90)boss.vx*=-1;
   boss.y=86+Math.sin(boss.t*1.4)*20;boss.shootT-=dt;
   if(boss.shootT<=0){boss.shootT=.85;
    for(const a of[-.35,0,.35])bullets.push({x:boss.x,y:boss.y+48,vy:300,vx:Math.sin(a)*300,foe:true})}
  }
  for(const b of bullets){
   if(b.foe){if(Math.hypot(b.x-ship.x,b.y-ship.y)<30){b.dead=true;hurt();if(state!=="playing")return}continue}
   for(const e of enemies){if(!e.dead&&Math.hypot(b.x-e.x,b.y-e.y)<e.r+7){
     b.dead=true;e.hp--;
     if(e.hp<=0){e.dead=true;kills++;score+=e.type==="cloud"?150:80;explode(e.x,e.y);
      if(Math.random()<.14)powers.push({x:e.x,y:e.y,vy:150,type:["shield","double","life"][irand(0,2)]});
      sfx.score();saveBest("shooter",score);sync();
      if(!boss&&kills>=wave*10){wave++;
       if(wave%5===0)spawnBoss();else{msgWave()}sync()}}
     break}}
   if(!b.dead&&boss&&Math.hypot(b.x-boss.x,b.y-boss.y)<boss.r+7){
    b.dead=true;boss.hp--;score+=15;
    if(boss.hp<=0){score+=1500;explode(boss.x,boss.y,42);boss=null;kills=0;sfx.power();
     powers.push({x:W/2,y:140,vy:150,type:"life"});saveBest("shooter",score);sync()}
   }
  }
  function msgWave(){sfx.bell()}
  bullets=bullets.filter(b=>!b.dead&&b.y>-40&&b.y<H+40&&b.x>-40&&b.x<W+40);
  enemies=enemies.filter(e=>!e.dead&&e.y<H+60);
  for(const p of powers){p.y+=p.vy*dt;
   if(Math.hypot(p.x-ship.x,p.y-ship.y)<42){p.caught=true;sfx.power();
    if(p.type==="shield")shieldT=8;if(p.type==="double")doubleT=10;
    if(p.type==="life")lives=Math.min(5,lives+1);sync()}}
  powers=powers.filter(p=>!p.caught&&p.y<H+40);
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.t-=dt}
  parts=parts.filter(p=>p.t>0);
 }
 function draw(){
  g2bg(W,H,"#050d24","#123a6e");
  ctx.fillStyle="#fff";for(const s of stars){ctx.globalAlpha=.55;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,6.29);ctx.fill()}
  ctx.globalAlpha=1;ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.font="30px serif";ctx.fillText("🌕",W-48,42);ctx.fillText("🎄",42,H-30);ctx.fillText("🎄",W-42,H-30);
  for(const e of enemies){ctx.font=(e.r*2)+"px serif";ctx.fillText(e.type==="cloud"?"🌩️":"☄️",e.x,e.y)}
  if(boss){ctx.font="104px serif";ctx.fillText("🌩️",boss.x,boss.y);
   ctx.font="40px serif";ctx.fillText("😠",boss.x,boss.y+8);
   ctx.fillStyle="rgba(255,255,255,.25)";g2rr(W/2-170,16,340,16,8);ctx.fill();
   ctx.fillStyle="#d92b3a";g2rr(W/2-170,16,340*clamp(boss.hp/boss.maxHp,0,1),16,8);ctx.fill();
   ctx.fillStyle="#fff";ctx.font="900 13px system-ui";ctx.fillText("BOSS AWAN BADAI",W/2,24)}
  for(const p of powers){ctx.font="30px serif";ctx.fillText({shield:"🛡️",double:"🔫",life:"❤️"}[p.type],p.x,p.y)}
  for(const b of bullets){ctx.font="17px serif";ctx.fillText(b.foe?"🔵":"⭐",b.x,b.y)}
  for(const p of parts){ctx.font="17px serif";ctx.fillText(p.e,p.x,p.y)}
  if(shieldT>0){ctx.strokeStyle="rgba(127,230,189,.9)";ctx.lineWidth=3;
   ctx.beginPath();ctx.arc(ship.x,ship.y,46+Math.sin(performance.now()/140)*3,0,6.29);ctx.stroke()}
  ctx.font="42px serif";ctx.fillText("🛷",ship.x-14,ship.y+8);
  ctx.font="34px serif";ctx.fillText("🎅",ship.x-18,ship.y-16);ctx.fillText("🦌",ship.x+30,ship.y-2);
 }
 function key(e,down){
  const m={ArrowLeft:"left",a:"left",A:"left",ArrowRight:"right",d:"right",D:"right",ArrowUp:"up",w:"up",W:"up",ArrowDown:"down",s:"down",S:"down"};
  if(m[e.key]){e.preventDefault();keys[m[e.key]]=down}
  if(down&&e.key===" "){e.preventDefault();shoot()}
 }
 cv.addEventListener("pointermove",e=>{if(current==="shooter"&&state==="playing"){const p=g2Pos(e);ship.x=clamp(p.x,38,W-38);ship.y=clamp(p.y,H*.42,H-42)}});
 return{setup,start,update,draw,key,shoot,spawnEnemy,spawnBoss,
  get state(){return{score,lives,wave,kills,enemies:enemies?enemies.length:0,bullets:bullets?bullets.length:0,boss:!!boss,ship:ship&&{x:Math.round(ship.x),y:Math.round(ship.y)}}}};
})();

/* ================= 11) SANTA RUNNER ================= */
engines.runner=(()=>{
 const W=800,H=420,GROUND=H-74;
 let py,vy,jumps,sliding,obs,coins,score,dist,speed,spawnT,coinT,dead,t;
 function setup(){setCanvas(W,H,860);reset();sync();
  showOverlay("🏃","Santa Runner","Santa berlari di atap rumah bersalju! <b>Ketuk/Spasi</b> untuk lompat (dua kali untuk lompat ganda), <b>↓</b> untuk meluncur di bawah rintangan. Kumpulkan 🪙 koin dan 🎁 hadiah.","▶ Lari")}
 function reset(){py=GROUND;vy=0;jumps=0;sliding=false;obs=[];coins=[];score=0;dist=0;speed=330;spawnT=1;coinT=.6;dead=false;t=0}
 function start(){reset();sync()}
 function sync(){hud([["🎁 Skor",score],["📏 Jarak",Math.floor(dist)+" m"],["🪙 Koin",Math.floor((score-dist)/10)],["🏆 Terbaik",best("runner")]])}
 function jump(){if(dead)return;
  if(py>=GROUND-1||jumps<2){vy=py>=GROUND-1?-760:-640;jumps++;sliding=false;sfx.flap()}}
 function slide(on){sliding=!!on;if(on&&py<GROUND)vy=Math.max(vy,900)}
 function spawnObs(){
  const kind=["chimney","ice","snowman","sign"][irand(0,3)];
  obs.push({x:W+50,kind,w:kind==="sign"?54:44,h:kind==="chimney"?74:kind==="snowman"?66:kind==="sign"?96:44,passed:false});
 }
 function update(dt){
  if(dead)return;t+=dt;dist+=speed*dt/46;speed=Math.min(640,speed+dt*7);
  score=Math.floor(dist)+update._coins*10;
  vy+=2050*dt;py+=vy*dt;
  if(py>=GROUND){py=GROUND;vy=0;jumps=0}
  spawnT-=dt;if(spawnT<=0){spawnObs();spawnT=rand(.95,1.6)*(340/speed)+.35}
  coinT-=dt;if(coinT<=0){const cy=GROUND-rand(46,150);
   for(let i=0;i<4;i++)coins.push({x:W+40+i*42,y:cy,gift:Math.random()<.14});
   coinT=rand(1.6,2.8)}
  const ph=sliding&&py>=GROUND-1?34:62,pw=40,px=150;
  for(const o of obs){
   o.x-=speed*dt;
   const oy=GROUND+34-o.h;
   if(px+pw/2>o.x+6&&px-pw/2<o.x+o.w-6&&py+34>oy+8&&py+34-ph<oy+o.h){
    if(o.kind==="sign"&&sliding&&py>=GROUND-1){/* meluncur di bawah papan */}
    else return die();
   }
   if(!o.passed&&o.x+o.w<px){o.passed=true}
  }
  obs=obs.filter(o=>o.x>-90);
  for(const c of coins){c.x-=speed*dt;
   if(Math.hypot(c.x-px,c.y-(py+4))<46){c.caught=true;update._coins+=c.gift?5:1;sfx.eat()}}
  coins=coins.filter(c=>!c.caught&&c.x>-50);
  score=Math.floor(dist)+update._coins*10;saveBest("runner",score);
  if(Math.floor(dist)!==update._d){update._d=Math.floor(dist);sync()}
 }
 update._coins=0;
 const _reset=reset;
 reset=function(){_reset();update._coins=0;update._d=-1};
 function die(){if(dead)return;dead=true;sfx.hit();saveBest("runner",score);
  gameOver("🏃","Santa Tersandung!","Jarak <b>"+Math.floor(dist)+" m</b> · Skor "+score+" · Terbaik "+best("runner")+". Atapnya licin, coba lagi!")}
 function draw(){
  g2bg(W,H,"#274b7a","#7ec8f7");
  ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.font="34px serif";ctx.fillText("🌕",W-54,44);
  for(let i=0;i<6;i++){const hx=((i*190-(t*speed*.25)%190)+W)%(W+190)-95;
   ctx.font="42px serif";ctx.fillText(i%2?"🏠":"🎄",hx,GROUND+8)}
  ctx.fillStyle="#5b3a1e";ctx.fillRect(0,GROUND+34,W,H-GROUND-34);
  ctx.fillStyle="#fff";ctx.fillRect(0,GROUND+28,W,12);
  ctx.fillStyle="rgba(160,210,245,.85)";
  for(let i=0;i<16;i++)ctx.fillRect(((i*83-(t*speed)%83)+W)%W,GROUND+30,36,4);
  ctx.font="27px serif";
  for(const c of coins)ctx.fillText(c.gift?"🎁":"🪙",c.x,c.y+Math.sin(t*5+c.x)*3);
  for(const o of obs){
   const oy=GROUND+34-o.h;ctx.font=(o.h*.82)+"px serif";
   ctx.fillText({chimney:"🧱",ice:"🧊",snowman:"⛄",sign:"🪧"}[o.kind],o.x+o.w/2,oy+o.h/2);
   if(o.kind==="sign"){ctx.fillStyle="#fff";ctx.font="800 13px system-ui";ctx.fillText("🎄",o.x+o.w/2,oy+18)}
  }
  ctx.save();ctx.translate(150,py+4);
  if(sliding&&py>=GROUND-1){ctx.rotate(-.5);ctx.font="46px serif";ctx.fillText("🎅🛷",0,8)}
  else{ctx.rotate(clamp(vy/2600,-.25,.4));ctx.font="50px serif";ctx.fillText("🎅",0,0);
   ctx.font="34px serif";ctx.fillText("🦌",40,12)}
  ctx.restore();
  ctx.fillStyle="#0b2a52";ctx.font="900 30px system-ui";ctx.fillText(Math.floor(dist)+" m",W/2,40);
 }
 function key(e,down){
  if(down&&(e.key===" "||e.key==="ArrowUp"||e.key==="w"||e.key==="W")){e.preventDefault();jump()}
  if(e.key==="ArrowDown"||e.key==="s"||e.key==="S"){e.preventDefault();slide(down)}
 }
 function tap(e){const p=g2Pos(e);if(p.y>H*.72&&py>=GROUND-1){slide(true);setTimeout(()=>slide(false),520)}else jump()}
 return{setup,start,update,draw,key,tap,jump,slide,
  get state(){return{score,dist:Math.floor(dist),py:Math.round(py),dead,obstacles:obs?obs.length:0,speed:Math.round(speed)}}};
})();
$("padAction").addEventListener("pointerdown",()=>{
 if(current==="runner"&&state==="playing")engines.runner.jump();
});

/* ================= 12) CATUR SANTA vs ELF (DOM, aturan lengkap + AI minimax) ================= */
engines.catur=(()=>{
 const GLYPH={K:"♚",Q:"♛",R:"♜",B:"♝",N:"♞",P:"♟"};
 const NAME={K:"Raja",Q:"Ratu",R:"Benteng",B:"Gajah",N:"Kuda",P:"Pion"};
 const VAL={P:100,N:320,B:330,R:500,Q:900,K:20000};
 const PST={
  P:[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
  N:[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
  B:[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
  R:[0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
  Q:[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
  K:[-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20]
 };
 let stage,boardEl,statusEl,capEl,promoEl,diffEl;
 let S,sel,legalCache,history,difficulty=2,aiOn=true,over,score,pendingPromo,lastMove;
 const idx=(f,r)=>r*8+f, fileOf=i=>i%8, rankOf=i=>Math.floor(i/8);
 const isWhite=p=>p&&p===p.toUpperCase(), colorOf=p=>isWhite(p)?"w":"b";
 const sqName=i=>"abcdefgh"[fileOf(i)]+(8-rankOf(i));
 function startPos(){
  return{board:["r","n","b","q","k","b","n","r","p","p","p","p","p","p","p","p",
   ...Array(32).fill(""),"P","P","P","P","P","P","P","P","R","N","B","Q","K","B","N","R"],
   turn:"w",castling:{K:true,Q:true,k:true,q:true},ep:-1,half:0,full:1};
 }
 function clone(s){return{board:[...s.board],turn:s.turn,castling:{...s.castling},ep:s.ep,half:s.half,full:s.full}}
 function attacked(s,sq,by){
  const f=fileOf(sq),r=rankOf(sq),B=s.board;
  const pawn=by==="w"?"P":"p",pr=by==="w"?r+1:r-1;
  for(const df of[-1,1])if(f+df>=0&&f+df<8&&pr>=0&&pr<8&&B[idx(f+df,pr)]===pawn)return true;
  const knight=by==="w"?"N":"n";
  for(const[df,dr]of[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]){
   const nf=f+df,nr=r+dr;if(nf>=0&&nf<8&&nr>=0&&nr<8&&B[idx(nf,nr)]===knight)return true}
  const king=by==="w"?"K":"k";
  for(let df=-1;df<=1;df++)for(let dr=-1;dr<=1;dr++){if(!df&&!dr)continue;
   const nf=f+df,nr=r+dr;if(nf>=0&&nf<8&&nr>=0&&nr<8&&B[idx(nf,nr)]===king)return true}
  const sliders=[[[1,0],[-1,0],[0,1],[0,-1],"RQ"],[[1,1],[1,-1],[-1,1],[-1,-1],"BQ"]];
  for(const dirs of sliders){const kinds=dirs.pop();
   for(const[df,dr]of dirs){let nf=f,nr=r;
    while(true){nf+=df;nr+=dr;if(nf<0||nf>7||nr<0||nr>7)break;
     const p=B[idx(nf,nr)];if(!p)continue;
     if(colorOf(p)===by&&kinds.includes(p.toUpperCase()))return true;break}}}
  return false;
 }
 function pseudoMoves(s,onlyFrom){
  const moves=[],B=s.board,turn=s.turn;
  const push=(from,to,extra)=>moves.push(Object.assign({from,to,piece:B[from],capture:B[to]||""},extra||{}));
  for(let i=0;i<64;i++){
   const p=B[i];if(!p||colorOf(p)!==turn)continue;
   if(onlyFrom!==undefined&&i!==onlyFrom)continue;
   const f=fileOf(i),r=rankOf(i),type=p.toUpperCase();
   if(type==="P"){
    const dir=turn==="w"?-1:1,startRank=turn==="w"?6:1,promoRank=turn==="w"?0:7;
    const one=idx(f,r+dir);
    if(r+dir>=0&&r+dir<8&&!B[one]){
     if(r+dir===promoRank)for(const pr of["Q","R","B","N"])push(i,one,{promo:pr});
     else push(i,one);
     const two=idx(f,r+2*dir);
     if(r===startRank&&!B[two])push(i,two,{double:true});
    }
    for(const df of[-1,1]){const nf=f+df,nr=r+dir;if(nf<0||nf>7||nr<0||nr>7)continue;
     const to=idx(nf,nr);
     if(B[to]&&colorOf(B[to])!==turn){
      if(nr===promoRank)for(const pr of["Q","R","B","N"])push(i,to,{promo:pr});
      else push(i,to);
     }else if(to===s.ep)push(i,to,{epCapture:true,capture:turn==="w"?"p":"P"});
    }
   }else if(type==="N"||type==="K"){
    const deltas=type==="N"?[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]
      :[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    for(const[df,dr]of deltas){const nf=f+df,nr=r+dr;if(nf<0||nf>7||nr<0||nr>7)continue;
     const to=idx(nf,nr);if(!B[to]||colorOf(B[to])!==turn)push(i,to)}
    if(type==="K"){
     const home=turn==="w"?60:4,enemy=turn==="w"?"b":"w";
     if(i===home&&!attacked(s,home,enemy)){
      const rights=turn==="w"?["K","Q"]:["k","q"];
      if(s.castling[rights[0]]&&!B[home+1]&&!B[home+2]&&B[home+3]===(turn==="w"?"R":"r")
        &&!attacked(s,home+1,enemy)&&!attacked(s,home+2,enemy))push(i,home+2,{castle:"K"});
      if(s.castling[rights[1]]&&!B[home-1]&&!B[home-2]&&!B[home-3]&&B[home-4]===(turn==="w"?"R":"r")
        &&!attacked(s,home-1,enemy)&&!attacked(s,home-2,enemy))push(i,home-2,{castle:"Q"});
     }
    }
   }else{
    const dirs=type==="R"?[[1,0],[-1,0],[0,1],[0,-1]]
      :type==="B"?[[1,1],[1,-1],[-1,1],[-1,-1]]
      :[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    for(const[df,dr]of dirs){let nf=f,nr=r;
     while(true){nf+=df;nr+=dr;if(nf<0||nf>7||nr<0||nr>7)break;
      const to=idx(nf,nr);
      if(!B[to])push(i,to);
      else{if(colorOf(B[to])!==turn)push(i,to);break}}}
   }
  }
  return moves;
 }
 function applyTo(s,m){
  const n=clone(s),B=n.board,p=B[m.from];
  B[m.from]="";
  if(m.epCapture)B[idx(fileOf(m.to),rankOf(m.from))]="";
  B[m.to]=m.promo?(s.turn==="w"?m.promo:m.promo.toLowerCase()):p;
  if(m.castle==="K"){const home=s.turn==="w"?60:4;B[home+1]=B[home+3];B[home+3]=""}
  if(m.castle==="Q"){const home=s.turn==="w"?60:4;B[home-1]=B[home-4];B[home-4]=""}
  if(p==="K"){n.castling.K=n.castling.Q=false}
  if(p==="k"){n.castling.k=n.castling.q=false}
  const rookHome={63:"K",56:"Q",7:"k",0:"q"};
  if(rookHome[m.from])n.castling[rookHome[m.from]]=false;
  if(rookHome[m.to])n.castling[rookHome[m.to]]=false;
  n.ep=m.double?(m.from+m.to)/2:-1;
  n.half=(p.toUpperCase()==="P"||m.capture)?0:s.half+1;
  if(s.turn==="b")n.full++;
  n.turn=s.turn==="w"?"b":"w";
  return n;
 }
 function kingSq(s,color){return s.board.indexOf(color==="w"?"K":"k")}
 function inCheck(s,color){return attacked(s,kingSq(s,color),color==="w"?"b":"w")}
 function legalMoves(s,onlyFrom){
  return pseudoMoves(s,onlyFrom).filter(m=>!inCheck(applyTo(s,m),s.turn));
 }
 function status(s){
  const moves=legalMoves(s),check=inCheck(s,s.turn);
  if(!moves.length)return check?(s.turn==="w"?"checkmate-black":"checkmate-white"):"stalemate";
  if(s.half>=100)return"draw50";
  const pieces=s.board.filter(Boolean);
  if(pieces.length===2)return"draw-material";
  if(pieces.length===3&&pieces.some(p=>"BN".includes(p.toUpperCase())))return"draw-material";
  return check?"check":"playing";
 }
 function evaluate(s){
  let v=0;
  for(let i=0;i<64;i++){const p=s.board[i];if(!p)continue;
   const type=p.toUpperCase(),pst=PST[type][isWhite(p)?i:(7-rankOf(i))*8+fileOf(i)];
   v+=(isWhite(p)?1:-1)*(VAL[type]+pst)}
  return s.turn==="w"?v:-v;
 }
 function search(s,depth,alpha,beta){
  const st=status(s);
  if(st.startsWith("checkmate"))return-100000-depth;
  if(st!=="playing"&&st!=="check")return 0;
  if(depth===0)return evaluate(s);
  const moves=legalMoves(s).sort((a,b)=>(VAL[b.capture.toUpperCase()]||0)-(VAL[a.capture.toUpperCase()]||0));
  let best=-Infinity;
  for(const m of moves){
   const v=-search(applyTo(s,m),depth-1,-beta,-alpha);
   if(v>best)best=v;if(best>alpha)alpha=best;
   if(alpha>=beta)break;
  }
  return best;
 }
 function aiMove(){
  const moves=legalMoves(S);if(!moves.length)return null;
  if(difficulty===1&&Math.random()<.45)return moves[irand(0,moves.length-1)];
  const depth=difficulty;
  let best=-Infinity,cands=[];
  for(const m of moves){
   const v=-search(applyTo(S,m),depth-1,-Infinity,Infinity)+(difficulty===1?rand(0,60):rand(0,4));
   if(v>best+0.01){best=v;cands=[m]}else if(Math.abs(v-best)<=0.01)cands.push(m);
  }
  return cands[irand(0,cands.length-1)];
 }
 function moveLabel(m){
  if(m.castle)return m.castle==="K"?"O-O":"O-O-O";
  return (m.piece.toUpperCase()==="P"?"":NAME[m.piece.toUpperCase()]+" ")
    +sqName(m.from)+(m.capture?"×":"→")+sqName(m.to)+(m.promo?"="+NAME[m.promo]:"");
 }
 function buildDom(){
  if(stage)return;
  stage=document.createElement("div");stage.className="g2stage";stage.id="chessStage";
  stage.innerHTML=`
   <div class="g2row"><span>🎅 Kamu: <b>Santa</b> (putih) · 🧝 Lawan: <b>Elf</b> (hijau)</span>
    <label>Kesulitan <select id="chessDiff" aria-label="Kesulitan catur">
     <option value="1">Mudah</option><option value="2" selected>Sedang</option><option value="3">Sulit</option></select></label></div>
   <div class="chess-wrap"><div class="chess-board" id="chessBoard" role="grid" aria-label="Papan catur"></div></div>
   <div id="promoBar" aria-label="Pilih promosi"></div>
   <div class="g2note" id="chessStatus"></div>
   <div class="g2note" id="chessCaptured"></div>
   <div class="g2row">
    <button type="button" id="chessUndo">↩️ Undo</button>
    <button type="button" id="chessNew">♟️ Partai Baru</button>
    <button type="button" id="chessResign">🏳️ Menyerah</button>
   </div>
   <p class="g2note">Ketuk bidak Santa, lalu ketuk kotak tujuan. Aturan lengkap: rokade, en passant, promosi, skak &amp; skakmat. ♚ Raja · ♛ Ratu · ♜ Benteng · ♝ Gajah · ♞ Kuda · ♟ Pion.</p>`;
  $("stage").appendChild(stage);
  boardEl=stage.querySelector("#chessBoard");statusEl=stage.querySelector("#chessStatus");
  capEl=stage.querySelector("#chessCaptured");promoEl=stage.querySelector("#promoBar");diffEl=stage.querySelector("#chessDiff");
  diffEl.onchange=()=>{difficulty=+diffEl.value;paint()};
  stage.querySelector("#chessUndo").onclick=undo;
  stage.querySelector("#chessNew").onclick=()=>{start();hideOverlay();state="playing"};
  stage.querySelector("#chessResign").onclick=()=>{if(!over)finish("resign")};
 }
 function setup(){buildDom();g2HideDom();stage.classList.add("on");$("stage").style.maxWidth="680px";
  start();showOverlay("♟️","Catur Santa vs Elf","Kamu bermain sebagai <b>🎅 Santa</b> (bidak putih). Kalahkan <b>🧝 Elf</b> dengan skakmat! Aturan catur lengkap, AI tiga tingkat kesulitan.","▶ Main")}
 function start(){S=startPos();sel=-1;history=[];over=false;score=0;pendingPromo=null;lastMove=null;paint();sync()}
 function sync(){hud([["♟️ Giliran",S.turn==="w"?"🎅 Santa":"🧝 Elf"],["👣 Langkah",history.length],
  ["🎁 Skor",score],["🏆 Terbaik",best("catur")]])}
 function captured(){
  const startCount={P:8,N:2,B:2,R:2,Q:1};
  const now={w:{},b:{}};
  for(const p of S.board)if(p&&p.toUpperCase()!=="K"){const c=colorOf(p);now[c][p.toUpperCase()]=(now[c][p.toUpperCase()]||0)+1}
  const lostBy=color=>Object.keys(startCount).flatMap(t=>
    Array(Math.max(0,startCount[t]-(now[color][t]||0))).fill(GLYPH[t])).join(" ");
  return{w:lostBy("b"),b:lostBy("w")};
 }
 function paint(){
  if(!boardEl)return;
  const legal=sel>=0?legalMoves(S,sel):[];
  const targets=new Map(legal.map(m=>[m.to,m]));
  const checkSq=inCheck(S,S.turn)?kingSq(S,S.turn):-1;
  let html="";
  for(let i=0;i<64;i++){
   const p=S.board[i],light=(fileOf(i)+rankOf(i))%2===0;
   const cls=["chess-sq",light?"light":"dark",i===sel?"sel":"",i===checkSq?"check":"",
    lastMove&&(i===lastMove.from||i===lastMove.to)?"last":""].join(" ");
   const mark=targets.has(i)?(S.board[i]?'<span class="cap"></span>':'<span class="dot"></span>'):"";
   html+=`<button type="button" class="${cls}" data-sq="${i}" aria-label="${sqName(i)}${p?" "+NAME[p.toUpperCase()]:""}">${mark}${p?`<span class="${isWhite(p)?"piece-w":"piece-b"}">${GLYPH[p.toUpperCase()]}</span>`:""}</button>`;
  }
  boardEl.innerHTML=html;
  boardEl.querySelectorAll("[data-sq]").forEach(b=>b.onclick=()=>tapSquare(+b.dataset.sq));
  const st=status(S),cap=captured();
  statusEl.innerHTML=over?statusEl.innerHTML:
   st==="check"?`⚠️ <b>Skak!</b> Giliran ${S.turn==="w"?"🎅 Santa":"🧝 Elf"} menyelamatkan raja.`
   :`Giliran <b>${S.turn==="w"?"🎅 Santa (kamu)":"🧝 Elf"}</b>${lastMove?" · langkah terakhir: "+moveLabel(lastMove):""}`;
  capEl.innerHTML=`🎅 Santa menangkap: ${cap.w||"—"}<br>🧝 Elf menangkap: ${cap.b||"—"}`;
  promoEl.className=pendingPromo?"on":"";promoEl.id="promoBar";
  if(pendingPromo){
   promoEl.innerHTML=["Q","R","B","N"].map(pr=>
    `<button type="button" data-promo="${pr}" aria-label="Promosi ${NAME[pr]}"><span class="piece-w">${GLYPH[pr]}</span></button>`).join("");
   promoEl.querySelectorAll("[data-promo]").forEach(b=>b.onclick=()=>{
    const m=pendingPromo.find(x=>x.promo===b.dataset.promo);pendingPromo=null;doMove(m)});
  }else promoEl.innerHTML="";
  sync();
 }
 function tapSquare(i){
  if(state!=="playing"||over||pendingPromo)return;
  if(aiOn&&S.turn!=="w")return;
  if(sel>=0){
   const cand=legalMoves(S,sel).filter(m=>m.to===i);
   if(cand.length){
    if(cand[0].promo){pendingPromo=cand;paint();return}
    doMove(cand[0]);return;
   }
  }
  const p=S.board[i];
  sel=p&&colorOf(p)===S.turn?i:-1;
  if(sel>=0)sfx.eat();
  paint();
 }
 function doMove(m){
  history.push(clone(S));S=applyTo(S,m);lastMove=m;sel=-1;
  sfx[m.capture?"hit":"flip"]();paint();
  const st=status(S);
  if(st!=="playing"&&st!=="check"){finish(st);return}
  if(aiOn&&S.turn==="b"&&state==="playing"){
   statusEl.innerHTML="🧝 Elf sedang berpikir…";
   setTimeout(()=>{if(current!=="catur"||over)return;
    const am=aiMove();if(am)doMove(am)},difficulty===3?60:260);
  }
 }
 function finish(st){
  over=true;
  if(st==="checkmate-white"){score=1000;sfx.power();
   statusEl.innerHTML="🏆 <b>Skakmat! Santa menang!</b> 🎅🎄";
   gameOver("♟️","Skakmat — Santa Menang!","Elf menyerah di bawah pohon Natal. Skor <b>1000</b> · Terbaik "+Math.max(best("catur"),1000)+".");}
  else if(st==="checkmate-black"||st==="resign"){score=st==="resign"?0:100;sfx.bad();
   statusEl.innerHTML=st==="resign"?"🏳️ Santa menyerah. Elf menang kali ini.":"♟️ <b>Skakmat! Elf menang.</b>";
   gameOver("🧝",st==="resign"?"Santa Menyerah":"Skakmat — Elf Menang","Elf menari di salju. Coba partai baru dan balas dendam dengan strategi! 🎄");}
  else{score=300;sfx.bell();statusEl.innerHTML="🤝 <b>Remis.</b>";
   gameOver("🤝","Remis!","Santa dan Elf berbagi cokelat hangat. Skor <b>300</b>.");}
  saveBest("catur",score);paint();sync();
 }
 function undo(){
  if(!history.length||over&&history.length===0)return;
  over=false;hideOverlay();state="playing";
  S=history.pop();
  if(aiOn&&S.turn==="b"&&history.length)S=history.pop();
  sel=-1;lastMove=null;pendingPromo=null;paint();
 }
 function loadFen(fen){
  const parts=fen.trim().split(/\s+/),rows=parts[0].split("/");
  const board=[];
  for(const row of rows)for(const ch of row){
   if(/\d/.test(ch))for(let i=0;i<+ch;i++)board.push("");else board.push(ch)}
  S={board,turn:parts[1]||"w",
   castling:{K:(parts[2]||"").includes("K"),Q:(parts[2]||"").includes("Q"),
     k:(parts[2]||"").includes("k"),q:(parts[2]||"").includes("q")},
   ep:parts[3]&&parts[3]!=="-"?idx("abcdefgh".indexOf(parts[3][0]),8-+parts[3][1]):-1,
   half:+(parts[4]||0),full:+(parts[5]||1)};
  history=[];sel=-1;over=false;lastMove=null;pendingPromo=null;paint();
  return status(S);
 }
 function applyUci(uci){
  const from=idx("abcdefgh".indexOf(uci[0]),8-+uci[1]);
  const to=idx("abcdefgh".indexOf(uci[2]),8-+uci[3]);
  const promo=uci[4]?uci[4].toUpperCase():undefined;
  const m=legalMoves(S).find(x=>x.from===from&&x.to===to&&(!promo||x.promo===promo));
  if(!m)return false;
  history.push(clone(S));S=applyTo(S,m);lastMove=m;sel=-1;paint();
  const st=status(S);if(st!=="playing"&&st!=="check")finish(st);
  return true;
 }
 return{setup,start,update(){},draw(){},tapSquare,loadFen,applyUci,
  legalMoves:()=>legalMoves(S).map(m=>({from:sqName(m.from),to:sqName(m.to),promo:m.promo||null,castle:m.castle||null})),
  status:()=>status(S),setAI:v=>{aiOn=!!v},setDifficulty:d=>{difficulty=d;if(diffEl)diffEl.value=String(d)},
  get state(){return{turn:S.turn,status:status(S),history:history.length,over,score,
   board:S.board.map(p=>p||".").join("")}}};
})();

/* ================= registrasi 8 game baru ================= */
GAMES.push(
 {id:"match",ico:"🧩",title:"Santa Puzzle Match",desc:"Match-3 ornamen Natal: tukar, ledakkan garis 3+, combo berantai, capai target sebelum langkah habis!",hint:"📱⌨️ Ketuk/geser ornamen untuk menukar · 💡 Petunjuk di kanan atas · H petunjuk · P jeda"},
 {id:"snake",ico:"🦌",title:"Rusa Snake",desc:"Rusa menarik kereta hadiah yang makin panjang. Makan kue & hadiah, tangkap bintang emas, jangan menabrak!",hint:"⌨️ Panah / WASD · 📱 D-pad atau geser · T ganti mode dinding · P jeda"},
 {id:"breaker",ico:"🧱",title:"Santa Breaker",desc:"Brick breaker bola salju: pecahkan balok hadiah, tangkap power-up papan lebar, multibola, dan laser bintang.",hint:"📱 Geser papan · ketuk luncurkan/tembak · ⌨️ ← → + Spasi · P jeda"},
 {id:"tangkap",ico:"🎯",title:"Tangkap Hadiah",desc:"Tangkap hadiah, kue, dan bintang yang jatuh dengan karung Santa. Hindari batu bara dan bom selama 60 detik!",hint:"📱 Geser karung · ⌨️ ← → / A D · P jeda"},
 {id:"memory",ico:"🃏",title:"Memory Card Natal",desc:"Buka pasangan kartu gambar Natal yang sama. Papannya makin besar tiap level — ingat posisinya!",hint:"📱⌨️ Ketuk kartu untuk membuka · P jeda"},
 {id:"shooter",ico:"🚀",title:"Santa Space Shooter",desc:"Tembak meteor & awan badai di luar angkasa, ambil power-up, kalahkan Boss Awan Badai tiap 5 gelombang!",hint:"📱 Geser kereta Santa (tembak otomatis) · ⌨️ Panah/WASD + Spasi · P jeda"},
 {id:"runner",ico:"🏃",title:"Santa Runner",desc:"Endless runner di atap bersalju: lompat, lompat ganda, meluncur, kumpulkan koin sejauh mungkin!",hint:"📱 Ketuk lompat · ketuk bawah meluncur · ⌨️ Spasi/↑ lompat · ↓ meluncur · P jeda"},
 {id:"catur",ico:"♟️",title:"Catur Santa vs Elf",desc:"Catur aturan lengkap melawan AI Elf: rokade, en passant, promosi, skakmat. Tiga tingkat kesulitan!",hint:"📱⌨️ Ketuk bidak lalu kotak tujuan · Undo & partai baru tersedia · P jeda"}
);
Object.assign(HASH_TO_GAME,{match:"match",snake:"snake",breaker:"breaker",tangkap:"tangkap",
 memory:"memory",shooter:"shooter",runner:"runner",catur:"catur"});
Object.assign(GAME_TO_HASH,{match:"match",snake:"snake",breaker:"breaker",tangkap:"tangkap",
 memory:"memory",shooter:"shooter",runner:"runner",catur:"catur"});
renderCards();
(function(){
 const h=(location.hash||"").replace("#","").toLowerCase();
 const id=HASH_TO_GAME[h];
 if(id&&engines[id]&&current!==id)openGame(id);
})();
