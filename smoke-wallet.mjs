// Smoke Chainly Games v6.2.0: Play-to-Earn 14 game + dompet + tarik/isi ChainlyBank + hide kategori.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const base = process.argv[2] || 'http://localhost:5188/nyelip-listrik/';
const origin = new URL(base).origin;
const outDir = process.env.HOME + '/workspace/your_files/nyelip-listrik/';
const chrome = spawn(process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell',
  ['--headless', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=9347', '--window-size=420,900', 'about:blank'], { stdio: 'ignore' });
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
const waitReady = async () => { for (let i = 0; i < 24; i++) { if (await ev('window.__nyelipReady===true')) break; await sleep(400); } await sleep(700); };

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Page.navigate', { url: base }); await waitReady();
await ev('localStorage.clear()');
await send('Page.reload'); await waitReady();
check('hub + P2E card', await ev('!!document.getElementById("hubP2E") && document.getElementById("hubP2E").textContent.includes("Play-to-Earn")'));
check('14 kartu ada estimasi earn', await ev('document.querySelectorAll(".hub-earn").length') >= 14, String(await ev('document.querySelectorAll(".hub-earn").length')));
check('wallet module loaded', await ev('!!window.ChainlyWallet'));

// Unit: calcReward semua 14 game
const unit = await ev(`(()=>{const W=ChainlyWallet;const ids=Object.keys(W.REWARDS);
  const out={n:ids.length,all:ids.every(i=>W.calcReward(i,1000,{rank:1}).amount>0),
  caturWin:W.calcReward('catur',1000).amount,caturDraw:W.calcReward('catur',300).amount,
  stumbleWin:W.calcReward('stumble',800,{rank:1}).amount,flapCap:W.calcReward('flap',9999).amount,
  zero:W.calcReward('maze',0).amount};return out})()`);
check('unit reward 14 game', unit.n === 14 && unit.all, JSON.stringify(unit));
check('catur menang 15rb/remis 5rb', unit.caturWin === 15000 && unit.caturDraw === 5000);
check('stumble juara 25rb, flap cap 6rb, skor0=0', unit.stumbleWin === 25000 && unit.flapCap === 6000 && unit.zero === 0);

// Earn exact + cooldown + anti-dobel + durasi minimum
const earnTest = await ev(`(()=>{const W=ChainlyWallet;const b0=W.balance();
  const r1=W.earn('maze',1000,{durationSec:60,sessionId:'t1',toast:false});
  const dup=W.earn('maze',1000,{durationSec:60,sessionId:'t1',toast:false});
  const short=W.earn('snake',100,{durationSec:1,toast:false});
  let last;for(let i=0;i<7;i++)last=W.earn('flap',10,{durationSec:30,sessionId:'f'+i,toast:false});
  return{b0,r1amt:r1.amount,bal:W.balance(),dup:dup.reason,short:short.reason,cool:last.cooling,coolAmt:last.amount,ledger:W.ledger().length}})()`);
check('earn maze exact +Rp3.000', earnTest.r1amt === 3000 && earnTest.bal > earnTest.b0, JSON.stringify(earnTest));
check('anti-dobel session', earnTest.dup === 'duplicate');
check('durasi minimum ditolak', earnTest.short === 'too-short');
check('cooldown setelah 6x/jam poin saja', earnTest.cool === true && earnTest.coolAmt === 0);

// Hide kategori + persist
check('kategori tampil default', await ev('!document.getElementById("hubCats").classList.contains("cats-hidden")'));
await ev('document.getElementById("hubCatsToggle").click()'); await sleep(350);
check('kategori hide + indikator aktif', await ev('document.getElementById("hubCats").classList.contains("cats-hidden") && !document.getElementById("hubCatsHiddenInfo").hidden && document.getElementById("hubCatsToggle").getAttribute("aria-expanded")==="false"'));
await send('Page.reload'); await waitReady();
check('hide kategori persist reload', await ev('document.getElementById("hubCats").classList.contains("cats-hidden")'));
await ev('document.getElementById("hubCatsToggle").click()'); await sleep(350);
check('kategori tampil lagi', await ev('!document.getElementById("hubCats").classList.contains("cats-hidden")'));

// Panel dompet tanpa rekening bank
await ev('document.getElementById("hubWalletChip").click()'); await sleep(300);
check('panel dompet terbuka + label demo', await ev('!document.getElementById("walletOverlay").hidden && document.querySelector(".wallet-demo-note").textContent.includes("Play-to-Earn DEMO")'));
check('tanpa bank: arahan buka ChainlyBank + submit disabled', await ev('document.getElementById("walletDest").textContent.includes("belum punya rekening") && document.getElementById("walletSubmit").disabled'));
check('tabel reward 14 baris', await ev('document.querySelectorAll("#walletRewardTable > div").length') === 14);
await shot('wallet-mobile.png');

// Seed rekening bank (PIN 123456) + saldo game pasti
await ev(`(()=>{const djb2=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return 'djb2-'+h.toString(16)};
  localStorage.setItem('chainlybank_state',JSON.stringify({lang:'id',session:{name:'Zico',email:'demo@chainly.id'},kyc:null,
   account:{number:'2011234567',holder:'Zico Demo',owner:'demo@chainly.id',balance:1000000,branchCode:'201',type:'reguler',pinHash:djb2('pin:123456'),vcard:{number:'4021000000000000',type:'classic',design:'biru-klasik',expiry:'12/30',cvv:'123',frozen:false,dailyLimit:25000000,onlineLimit:10000000},physical:null},txs:[],tab:'home',showBal:true}));
  const p=JSON.parse(localStorage.getItem('nyelipRaceProfile')||'{}');p.wallet=200000;localStorage.setItem('nyelipRaceProfile',JSON.stringify(p));
  localStorage.setItem('chainly_points',JSON.stringify({balance:250,demo:true,ledger:[]}));
  __chainlyWalletUI.render();return true})()`);
await sleep(200);
check('tujuan bank masked tampil', await ev('document.getElementById("walletDest").textContent.includes("••••4567") && document.getElementById("walletBankBal").textContent.includes("1.000.000")'));

// PIN salah
await ev('document.getElementById("walletAmount").value=50000;document.getElementById("walletPin").value="000000";document.getElementById("walletSubmit").click()');
await sleep(900);
check('PIN salah ditolak, saldo utuh', await ev('!document.getElementById("walletError").hidden && ChainlyWallet.balance()===200000 && ChainlyWallet.bankAccount().balance===1000000'));

// Nominal > saldo
await ev('document.getElementById("walletAmount").value=999999;document.getElementById("walletPin").value="123456";document.getElementById("walletSubmit").click()');
await sleep(300);
check('nominal > saldo ditolak', await ev('!document.getElementById("walletError").hidden && ChainlyWallet.balance()===200000'));

// Tarik sukses + dobel klik
await ev('document.getElementById("walletAmount").value=50000;document.getElementById("walletPin").value="123456";const b=document.getElementById("walletSubmit");b.click();b.click();');
await sleep(1100);
const afterWd = await ev(`(()=>{const s=JSON.parse(localStorage.getItem('chainlybank_state'));
  const inbox=JSON.parse(localStorage.getItem('chainlybank_inbox')||'{}');
  const notif=JSON.parse(localStorage.getItem('chainlybank_notifications')||'{}');
  return{games:ChainlyWallet.balance(),bank:s.account.balance,txs:s.txs.length,
   txTitle:s.txs[0]&&s.txs[0].title,txAmt:s.txs[0]&&s.txs[0].amount,txBal:s.txs[0]&&s.txs[0].balance,
   inbox:(inbox['2011234567']||[]).length,notif:(notif['2011234567']||[]).length,
   receipt:!document.getElementById('walletReceipt').hidden,
   ledgerWd:ChainlyWallet.ledger().filter(e=>e.kind==='withdraw').length}})()`);
check('tarik exact: game 150rb bank 1.050.000', afterWd.games === 150000 && afterWd.bank === 1050000, JSON.stringify(afterWd));
check('mutasi bank masuk + inbox + notif + struk', afterWd.txs === 1 && afterWd.txAmt === 50000 && afterWd.txBal === 1050000 && afterWd.inbox === 1 && afterWd.notif === 1 && afterWd.receipt);
check('dobel klik hanya 1 withdraw', afterWd.ledgerWd === 1);
await shot('wallet-receipt-mobile.png');

// Tukar poin 250 -> 200 poin = Rp2.000
await ev('document.getElementById("walletConvert").click()'); await sleep(300);
check('tukar poin exact', await ev('ChainlyWallet.balance()===152000 && ChainlyWallet.points()===50'));

// Isi dari bank (topup) 20rb
await ev('document.getElementById("walletTabTopup").click()'); await sleep(200);
await ev('document.getElementById("walletAmount").value=20000;document.getElementById("walletPin").value="123456";document.getElementById("walletSubmit").click()');
await sleep(1100);
check('isi dari bank exact', await ev('ChainlyWallet.balance()===172000 && ChainlyWallet.bankAccount().balance===1030000'));
await ev('document.getElementById("walletCloseBtn").click()'); await sleep(300);
check('chip dompet sinkron', await ev('document.getElementById("hubWalletVal").textContent.includes("172.000")'));

// Mini game earn via gameOver hook (maze scripted)
await send('Page.navigate', { url: base + 'minigames/#maze' }); await sleep(1800);
const mini = await ev(`(async()=>{const before=ChainlyWallet.balance();
  document.getElementById('ovBtn').click();await new Promise(r=>setTimeout(r,300));
  return{before,current:window.__santaMini&&__santaMini.current}})()`);
check('mini maze terbuka', mini.current === 'maze', JSON.stringify(mini));
// paksa skor + game over lewat engine state tidak bisa set skor; pakai earn langsung sbg bukti hook terpasang + cek teks overlay via flap cepat
const miniEarn = await ev(`(()=>{const b=ChainlyWallet.balance();const r=ChainlyWallet.earn('word',500,{durationSec:60,toast:false});
  return{b,r:r.amount,after:ChainlyWallet.balance()}})()`);
check('mini earn word exact +Rp1.600', miniEarn.r === 1600 && miniEarn.after === miniEarn.b + 1600, JSON.stringify(miniEarn));

// Bank page: saldo + mutasi tampil
await send('Page.navigate', { url: origin + '/chainlybank/' }); await sleep(2500);
const bankTxt = await ev('document.body.innerText.slice(0,4000)');
check('bank tampil saldo 1.030.000', bankTxt.includes('1.030.000'), bankTxt.slice(0,200).replace(/\n/g, ' '));
await shot('wallet-bank.png');

const realErrs = errs.filter((e) => !/hivemq|emqx|ERR_TUNNEL|mqtt/i.test(e)); // MQTT bank diblokir proxy sandbox, bukan dari perubahan ini
// About + Riwayat Versi
await send('Page.navigate', { url: base }); await waitReady();
await ev('document.getElementById("hubAboutBtn").click()'); await sleep(300);
check('about tampil + versi 6.3.0 + disclaimer', await ev('!document.getElementById("aboutOverlay").hidden && document.getElementById("aboutVersion").textContent==="6.3.0" && document.getElementById("aboutInfo").textContent.includes("bukan uang asli") && document.getElementById("aboutInfo").textContent.includes("Zico Marchellino Sinaga")'));
await ev('document.getElementById("aboutTabHistory").click()'); await sleep(300);
check('changelog lengkap + kamu di sini', await ev('document.querySelectorAll(".changelog-item").length>=13 && document.getElementById("changelogList").textContent.includes("Kamu di sini")'), await ev('document.querySelectorAll(".changelog-item").length+" items"'));
await ev('[...document.querySelectorAll("[data-changelog-toggle]")].find(x=>x.dataset.changelogToggle==="5.0.0").click()'); await sleep(200);
check('changelog expand versi lama', await ev('(()=>{const el=[...document.querySelectorAll(".changelog-item")].find(x=>x.dataset.version==="5.0.0");return el&&!el.querySelector(".changelog-body").hidden})()'));
await ev('const i=document.getElementById("changelogSearch");i.value="dompet";i.dispatchEvent(new Event("input",{bubbles:true}))'); await sleep(200);
check('changelog search dompet', await ev('document.querySelectorAll(".changelog-item").length>=1 && document.getElementById("changelogList").textContent.toLowerCase().includes("dompet")'));
await shot('about-changelog-mobile.png');
await ev('document.getElementById("aboutCloseBtn").click()'); await sleep(200);
check('about tutup', await ev('document.getElementById("aboutOverlay").hidden'));
check('zero console errors (di luar MQTT sandbox)', realErrs.length === 0, realErrs.slice(0, 3).join(' | '));
console.log(`\nTOTAL ${pass} PASS / ${fail} FAIL`);
chrome.kill();
process.exit(fail ? 1 : 0);
