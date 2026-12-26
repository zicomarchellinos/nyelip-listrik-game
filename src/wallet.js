/* Chainly Games — Dompet Play-to-Earn DEMO + tarik/isi saldo ChainlyBank.
   Semua saldo demo di localStorage browser yang sama (satu origin zmsg.my.id),
   bukan uang asli/crypto, tidak antar-perangkat.
   Kunci: nyelipRaceProfile.wallet (saldo game), chainly_points (poin),
   chainlyGamesWalletLedger (riwayat), chainlyGamesRewardLog (cooldown),
   chainlybank_state/directory/inbox/notifications (ChainlyBank). */
(function () {
  'use strict';
  var PROFILE_KEY = 'nyelipRaceProfile';
  var POINTS_KEY = 'chainly_points';
  var LEDGER_KEY = 'chainlyGamesWalletLedger';
  var REWARD_LOG_KEY = 'chainlyGamesRewardLog';
  var BANK_STATE_KEY = 'chainlybank_state';
  var BANK_DIR_KEY = 'chainlybank_directory';
  var BANK_INBOX_KEY = 'chainlybank_inbox';
  var BANK_NOTIF_KEY = 'chainlybank_notifications';
  var MAX_FULL_PER_HOUR = 6;
  var MIN_WITHDRAW = 1000;

  /* Skema reward Play-to-Earn demo per game: base + bonus skor, dibatasi cap. */
  var REWARDS = {
    racing:  { title: 'ChainlyRacing',        base: 5000, perScore: 0,    cap: 500000, minSec: 10, range: 'Rp5.000–Rp500.000 (jarak, nyelip tipis, finis & podium turnamen)' },
    stumble: { title: 'Santa Stumble Party',  base: 2000, perScore: 0,    cap: 25000,  minSec: 15, range: 'Rp2.000–Rp25.000 (posisi akhir: juara Rp25.000)' },
    maze:    { title: 'Santa Maze',           base: 1000, perScore: 2,    cap: 8000,   minSec: 8,  range: 'Rp1.000–Rp8.000' },
    flap:    { title: 'Santa Terbang',        base: 500,  perScore: 200,  cap: 6000,   minSec: 5,  range: 'Rp500–Rp6.000' },
    pinball: { title: 'Santa Pinball',        base: 500,  perScore: 0.02, cap: 8000,   minSec: 8,  range: 'Rp500–Rp8.000' },
    word:    { title: 'Lawan Kata Natal',     base: 800,  perScore: 1.5,  cap: 10000,  minSec: 8,  range: 'Rp800–Rp10.000' },
    match:   { title: 'Santa Puzzle Match',   base: 1000, perScore: 2,    cap: 10000,  minSec: 8,  range: 'Rp1.000–Rp10.000' },
    snake:   { title: 'Rusa Snake',           base: 500,  perScore: 5,    cap: 6000,   minSec: 8,  range: 'Rp500–Rp6.000' },
    breaker: { title: 'Santa Breaker',        base: 800,  perScore: 0.05, cap: 8000,   minSec: 8,  range: 'Rp800–Rp8.000' },
    tangkap: { title: 'Tangkap Hadiah',       base: 800,  perScore: 3,    cap: 8000,   minSec: 8,  range: 'Rp800–Rp8.000' },
    memory:  { title: 'Memory Card Natal',    base: 1500, perScore: 2,    cap: 10000,  minSec: 8,  range: 'Rp1.500–Rp10.000' },
    shooter: { title: 'Santa Space Shooter',  base: 1000, perScore: 0.1,  cap: 10000,  minSec: 8,  range: 'Rp1.000–Rp10.000' },
    runner:  { title: 'Santa Runner',         base: 500,  perScore: 2,    cap: 8000,   minSec: 5,  range: 'Rp500–Rp8.000' },
    catur:   { title: 'Catur Santa vs Elf',   base: 1000, perScore: 0,    cap: 15000,  minSec: 10, range: 'Kalah Rp1.000 · Remis Rp5.000 · Menang Rp15.000' },
    spin:    { title: 'ChainlySpin',          base: 500,  perScore: 0,    cap: 50000,  minSec: 0,  range: 'Roda Rp500–Rp50.000 jackpot · Slots sampai 50× taruhan demo' },
    draw:    { title: 'ChainlyDraw',          base: 800,  perScore: 2,    cap: 8000,   minSec: 8,  range: 'Rp800–Rp8.000 (simpan karya)' },
    color:   { title: 'ChainlyColor',         base: 1000, perScore: 3,    cap: 10000,  minSec: 8,  range: 'Rp1.000–Rp10.000 (100% berwarna)' },
    horror:  { title: 'ChainlyHorror',        base: 1500, perScore: 3,    cap: 15000,  minSec: 10, range: 'Rp1.500–Rp15.000 (kabur dari rumah berhantu)' },
    fps:     { title: 'ChainlyFPS',           base: 1000, perScore: 5,    cap: 15000,  minSec: 10, range: 'Rp1.000–Rp15.000' },
  };

  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
  function rp(n) { return 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID'); }
  function djb2(str) { var h = 5381; for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0; return 'djb2-' + h.toString(16); }
  function genRef(prefix) {
    return prefix + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 7).toUpperCase();
  }

  function profile() { return lsGet(PROFILE_KEY, {}) || {}; }
  function balance() { var w = profile().wallet; return typeof w === 'number' ? Math.round(w) : 150000; }
  function setBalance(n) { var p = profile(); p.wallet = Math.round(n); lsSet(PROFILE_KEY, p); return p.wallet; }
  function points() { var p = lsGet(POINTS_KEY, null); return Math.round(Number(p && p.balance) || 0); }
  function setPoints(n, label) {
    var p = lsGet(POINTS_KEY, { balance: 0, demo: true, ledger: [] }) || { balance: 0, demo: true, ledger: [] };
    var delta = Math.round(n) - Math.round(Number(p.balance) || 0);
    p.balance = Math.round(n); p.demo = true;
    p.ledger = (p.ledger || []).concat([{ label: label || 'Chainly Games', amount: delta, at: new Date().toISOString() }]).slice(-30);
    lsSet(POINTS_KEY, p); return p.balance;
  }
  function ledger() { var l = lsGet(LEDGER_KEY, []); return Array.isArray(l) ? l : []; }
  function pushLedger(entry) {
    var l = ledger(); l.unshift(entry); lsSet(LEDGER_KEY, l.slice(0, 100)); return entry;
  }
  function rewardLog() { var l = lsGet(REWARD_LOG_KEY, {}); return l && typeof l === 'object' ? l : {}; }

  function toast(text) {
    try {
      var el = document.getElementById('cgWalletToast');
      if (!el) {
        el = document.createElement('div'); el.id = 'cgWalletToast';
        el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
        el.style.cssText = 'position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom));transform:translateX(-50%) translateY(16px);z-index:9999;background:linear-gradient(120deg,#0b1f4a,#14532d);color:#fff;font:700 14px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;padding:12px 18px;border-radius:16px;box-shadow:0 14px 34px rgba(0,0,0,.4);opacity:0;transition:.3s;max-width:min(92vw,440px);text-align:center;pointer-events:none';
        document.body.appendChild(el);
      }
      el.textContent = text;
      requestAnimationFrame(function () { el.style.opacity = '1'; el.style.transform = 'translateX(-50%) translateY(0)'; });
      clearTimeout(el._t);
      el._t = setTimeout(function () { el.style.opacity = '0'; el.style.transform = 'translateX(-50%) translateY(16px)'; }, 3600);
    } catch (e) { /* abaikan */ }
  }

  /* Hitung reward murni (tanpa efek samping) — dipakai UI & unit test. */
  function calcReward(gameId, score, opts) {
    opts = opts || {};
    var r = REWARDS[gameId];
    if (!r) return { amount: 0, points: 0, reason: 'unknown-game' };
    score = Math.max(0, Number(score) || 0);
    var amount;
    if (typeof opts.amountOverride === 'number') amount = opts.amountOverride;
    else if (gameId === 'catur') amount = score >= 1000 ? 15000 : score >= 300 ? 5000 : score > 0 ? 1000 : 0;
    else if (gameId === 'stumble') amount = opts.rank === 1 ? 25000 : opts.rank <= 4 ? 15000 : opts.rank <= 8 ? 8000 : 2000;
    else amount = r.base + score * r.perScore;
    amount = Math.max(0, Math.min(r.cap, Math.round(amount / 100) * 100));
    if (score <= 0 && typeof opts.amountOverride !== 'number') amount = 0;
    var pts = typeof opts.pointsOverride === 'number' ? opts.pointsOverride
      : Math.min(50, 5 + Math.round(amount / 1000));
    return { amount: amount, points: pts, title: r.title, range: r.range };
  }

  /* Beri reward selesai main. Anti-farming: skor>0, durasi minimum,
     maks 6 reward penuh/jam/game (setelahnya poin saja), anti-dobel sessionId. */
  function earn(gameId, score, opts) {
    opts = opts || {};
    var r = REWARDS[gameId];
    var calc = calcReward(gameId, score, opts);
    var result = { ok: false, amount: 0, points: 0, balance: balance(), title: calc.title || gameId, reason: '' };
    if (!r) { result.reason = 'unknown-game'; return result; }
    var log = rewardLog();
    log.sessions = Array.isArray(log.sessions) ? log.sessions : [];
    if (opts.sessionId && log.sessions.indexOf(opts.sessionId) >= 0) { result.reason = 'duplicate'; return result; }
    if (calc.amount <= 0) { result.reason = 'no-score'; if (opts.toast !== false) toast('🎮 Skor 0 — belum ada reward Play-to-Earn demo kali ini.'); return result; }
    var dur = Number(opts.durationSec);
    if (isFinite(dur) && dur < r.minSec) {
      result.reason = 'too-short';
      if (opts.toast !== false) toast('⏱️ Main minimal ' + r.minSec + ' detik buat dapat reward Play-to-Earn demo.');
      return result;
    }
    var now = Date.now();
    var stamps = (Array.isArray(log[gameId]) ? log[gameId] : []).filter(function (t) { return now - t < 3600000; });
    var cooling = stamps.length >= MAX_FULL_PER_HOUR;
    var amount = cooling ? 0 : calc.amount;
    var pts = cooling ? Math.max(1, Math.round(calc.points / 2)) : calc.points;
    if (opts.sessionId) log.sessions = log.sessions.concat([opts.sessionId]).slice(-60);
    if (!cooling) stamps.push(now);
    log[gameId] = stamps;
    lsSet(REWARD_LOG_KEY, log);
    var bal = setBalance(balance() + amount);
    setPoints(points() + pts, 'Play-to-Earn ' + r.title);
    pushLedger({ id: genRef('CG'), at: new Date().toISOString(), kind: 'earn', gameId: gameId,
      label: '🎮 Play-to-Earn ' + r.title + (cooling ? ' (cooldown: poin saja)' : ''),
      amount: amount, points: pts, balanceAfter: bal });
    result.ok = true; result.amount = amount; result.points = pts; result.balance = bal;
    result.cooling = cooling; result.reason = cooling ? 'cooldown' : 'ok';
    if (opts.toast !== false) {
      toast(cooling
        ? '⭐ +' + pts + ' poin masuk dompet (reward Rp ' + r.title + ' lagi cooldown, maks ' + MAX_FULL_PER_HOUR + 'x/jam)'
        : '💰 +' + rp(amount) + ' +' + pts + ' poin masuk dompet Chainly Games (demo)');
    }
    return result;
  }

  function bankAccount() {
    var s = lsGet(BANK_STATE_KEY, null);
    if (!s || !s.account || !s.account.number) return null;
    return { number: String(s.account.number), holder: s.account.holder || 'Nasabah ChainlyBank',
      balance: Math.round(Number(s.account.balance) || 0), branchCode: s.account.branchCode || '',
      hasPin: !!s.account.pinHash };
  }
  function verifyPin(pin) {
    var s = lsGet(BANK_STATE_KEY, null);
    if (!s || !s.account) return false;
    if (!s.account.pinHash) return true;
    return djb2('pin:' + String(pin || '')) === s.account.pinHash;
  }

  function snapshot(keys) {
    var snap = {};
    keys.forEach(function (k) { snap[k] = localStorage.getItem(k); });
    return snap;
  }
  function rollback(snap) {
    Object.keys(snap).forEach(function (k) {
      if (snap[k] === null) localStorage.removeItem(k); else localStorage.setItem(k, snap[k]);
    });
  }
  var TX_KEYS = [PROFILE_KEY, POINTS_KEY, LEDGER_KEY, BANK_STATE_KEY, BANK_DIR_KEY, BANK_INBOX_KEY, BANK_NOTIF_KEY];

  function bankTx(ref, dirIn, amount, balanceAfter, acct, kind) {
    return { id: ref + (dirIn ? '-IN' : '-OUT'), ref: ref, at: new Date().toISOString(),
      icon: '🎮', title: dirIn ? 'Transfer masuk dari Chainly Games' : 'Isi saldo Chainly Games',
      type: dirIn ? 'in' : 'out', kind: kind, amount: amount, nominal: amount, fee: 0,
      balance: balanceAfter, status: 'success',
      senderName: dirIn ? 'Chainly Games (Play-to-Earn demo)' : acct.holder,
      senderBank: dirIn ? 'Chainly Games' : 'ChainlyBank',
      senderAcct: dirIn ? 'GAMES' : acct.number,
      recipientName: dirIn ? acct.holder : 'Chainly Games (dompet game)',
      recipientBank: dirIn ? 'ChainlyBank' : 'Chainly Games',
      recipientAcct: dirIn ? acct.number : 'GAMES',
      channel: 'Chainly Games', branch: 'ChainlyBank (' + (acct.branchCode || '-') + ')',
      note: (dirIn ? 'Penarikan saldo Play-to-Earn demo Chainly Games' : 'Top-up dompet Chainly Games dari ChainlyBank') + ' · Ref ' + ref,
      fx: null };
  }
  function syncBankSide(acct, tx, notifTitle, notifBody) {
    var dir = lsGet(BANK_DIR_KEY, {}) || {};
    if (dir[acct.number]) { dir[acct.number].balance = acct.balance; lsSet(BANK_DIR_KEY, dir); }
    var inbox = lsGet(BANK_INBOX_KEY, {}) || {};
    inbox[acct.number] = inbox[acct.number] || [];
    if (!inbox[acct.number].some(function (x) { return x.id === tx.id; })) inbox[acct.number].unshift(tx);
    lsSet(BANK_INBOX_KEY, inbox);
    var notifs = lsGet(BANK_NOTIF_KEY, {}) || {};
    notifs[acct.number] = notifs[acct.number] || [];
    notifs[acct.number].unshift({ id: tx.ref + '-N', at: tx.at, read: false, icon: '🎮',
      title: notifTitle, body: notifBody, txId: tx.id });
    lsSet(BANK_NOTIF_KEY, notifs);
  }

  /* Tarik saldo game -> ChainlyBank. Atomik + idempotent per ref. */
  function withdraw(amount, pin, ref) {
    amount = Math.round(Number(amount) || 0);
    ref = ref || genRef('CGWD');
    if (ledger().some(function (e) { return e.ref === ref; })) return { ok: false, reason: 'duplicate', ref: ref };
    var acct = bankAccount();
    if (!acct) return { ok: false, reason: 'no-bank-account', ref: ref };
    if (amount < MIN_WITHDRAW) return { ok: false, reason: 'below-minimum', ref: ref };
    if (amount > balance()) return { ok: false, reason: 'insufficient', ref: ref };
    if (acct.hasPin && !verifyPin(pin)) return { ok: false, reason: 'wrong-pin', ref: ref };
    var snap = snapshot(TX_KEYS);
    try {
      var gamesAfter = setBalance(balance() - amount);
      var s = lsGet(BANK_STATE_KEY, null);
      s.account.balance = Math.round(Number(s.account.balance) || 0) + amount;
      s.txs = Array.isArray(s.txs) ? s.txs : [];
      var tx = bankTx(ref, true, amount, s.account.balance, acct, 'games_withdraw');
      if (!s.txs.some(function (x) { return x.id === tx.id; })) s.txs.unshift(tx);
      lsSet(BANK_STATE_KEY, s);
      acct.balance = s.account.balance;
      syncBankSide(acct, tx, 'Saldo Chainly Games masuk ' + rp(amount), 'Dari Chainly Games (Play-to-Earn demo) • Ref ' + ref);
      pushLedger({ id: ref, ref: ref, at: tx.at, kind: 'withdraw',
        label: '🏦 Tarik ke ChainlyBank ••••' + acct.number.slice(-4),
        amount: -amount, points: 0, balanceAfter: gamesAfter });
      return { ok: true, ref: ref, amount: amount, gamesBalance: gamesAfter, bankBalance: acct.balance, account: acct };
    } catch (e) { rollback(snap); return { ok: false, reason: 'error', ref: ref }; }
  }

  /* Isi saldo game dari ChainlyBank (kebalikan withdraw). */
  function topup(amount, pin, ref) {
    amount = Math.round(Number(amount) || 0);
    ref = ref || genRef('CGTP');
    if (ledger().some(function (e) { return e.ref === ref; })) return { ok: false, reason: 'duplicate', ref: ref };
    var acct = bankAccount();
    if (!acct) return { ok: false, reason: 'no-bank-account', ref: ref };
    if (amount < MIN_WITHDRAW) return { ok: false, reason: 'below-minimum', ref: ref };
    if (amount > acct.balance) return { ok: false, reason: 'insufficient-bank', ref: ref };
    if (acct.hasPin && !verifyPin(pin)) return { ok: false, reason: 'wrong-pin', ref: ref };
    var snap = snapshot(TX_KEYS);
    try {
      var s = lsGet(BANK_STATE_KEY, null);
      s.account.balance = Math.round(Number(s.account.balance) || 0) - amount;
      s.txs = Array.isArray(s.txs) ? s.txs : [];
      var tx = bankTx(ref, false, amount, s.account.balance, acct, 'games_topup');
      if (!s.txs.some(function (x) { return x.id === tx.id; })) s.txs.unshift(tx);
      lsSet(BANK_STATE_KEY, s);
      acct.balance = s.account.balance;
      syncBankSide(acct, tx, 'Isi saldo Chainly Games ' + rp(amount), 'Ke dompet Chainly Games • Ref ' + ref);
      var gamesAfter = setBalance(balance() + amount);
      pushLedger({ id: ref, ref: ref, at: tx.at, kind: 'topup',
        label: '🏦 Isi dari ChainlyBank ••••' + acct.number.slice(-4),
        amount: amount, points: 0, balanceAfter: gamesAfter });
      return { ok: true, ref: ref, amount: amount, gamesBalance: gamesAfter, bankBalance: acct.balance, account: acct };
    } catch (e) { rollback(snap); return { ok: false, reason: 'error', ref: ref }; }
  }

  /* Debit saldo game (taruhan demo slots). Tidak bisa minus. */
  function debit(amount, label, gameId) {
    amount = Math.round(Number(amount) || 0);
    if (amount <= 0) return { ok: false, reason: 'invalid', balance: balance() };
    if (amount > balance()) return { ok: false, reason: 'insufficient', balance: balance() };
    var bal = setBalance(balance() - amount);
    pushLedger({ id: genRef('CG'), at: new Date().toISOString(), kind: 'debit', gameId: gameId || null,
      label: label || 'Debit saldo demo', amount: -amount, points: 0, balanceAfter: bal });
    return { ok: true, amount: amount, balance: bal };
  }

  /* Kredit hadiah persis (roda/slots) + poin, tanpa cooldown earn. */
  function credit(amount, pts, label, gameId) {
    amount = Math.max(0, Math.round(Number(amount) || 0));
    pts = Math.max(0, Math.round(Number(pts) || 0));
    var bal = setBalance(balance() + amount);
    if (pts) setPoints(points() + pts, label || 'Chainly Games');
    pushLedger({ id: genRef('CG'), at: new Date().toISOString(), kind: 'credit', gameId: gameId || null,
      label: label || 'Hadiah demo', amount: amount, points: pts, balanceAfter: bal });
    return { ok: true, amount: amount, points: pts, balance: bal };
  }

  /* Belanjakan poin (tukar spin). */
  function spendPoints(pts, label) {
    pts = Math.round(Number(pts) || 0);
    if (pts <= 0) return { ok: false, reason: 'invalid', points: points() };
    if (pts > points()) return { ok: false, reason: 'insufficient-points', points: points() };
    setPoints(points() - pts, label || 'Belanja poin Chainly Games');
    pushLedger({ id: genRef('CG'), at: new Date().toISOString(), kind: 'spend-points',
      label: label || 'Belanja poin', amount: 0, points: -pts, balanceAfter: balance() });
    return { ok: true, points: points() };
  }

  /* Tukar poin -> saldo game: 100 poin = Rp1.000 demo. */
  function convertPoints(pts) {
    pts = Math.floor(Number(pts) || 0);
    pts = Math.floor(pts / 100) * 100;
    if (pts < 100) return { ok: false, reason: 'below-minimum' };
    if (pts > points()) return { ok: false, reason: 'insufficient-points' };
    var amount = pts * 10;
    var snap = snapshot(TX_KEYS);
    try {
      setPoints(points() - pts, 'Tukar poin Chainly Games');
      var bal = setBalance(balance() + amount);
      pushLedger({ id: genRef('CGCV'), at: new Date().toISOString(), kind: 'convert',
        label: '⭐ Tukar ' + pts.toLocaleString('id-ID') + ' poin', amount: amount, points: -pts, balanceAfter: bal });
      return { ok: true, amount: amount, points: pts, gamesBalance: bal };
    } catch (e) { rollback(snap); return { ok: false, reason: 'error' }; }
  }

  window.ChainlyWallet = {
    REWARDS: REWARDS, MAX_FULL_PER_HOUR: MAX_FULL_PER_HOUR, MIN_WITHDRAW: MIN_WITHDRAW,
    rp: rp, balance: balance, points: points, ledger: ledger,
    calcReward: calcReward, earn: earn, toast: toast, record: pushLedger, genRef: genRef,
    bankAccount: bankAccount, verifyPin: verifyPin,
    withdraw: withdraw, topup: topup, convertPoints: convertPoints,
    debit: debit, credit: credit, spendPoints: spendPoints,
  };
})();
