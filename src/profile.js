// 👤 Panel profil + status sinkron ChainlySSO untuk Chainly Games.
// Sesi ChainlySSO tersimpan di localStorage same-origin (zmsg.my.id), jadi
// login/logout/ganti nama-foto di aplikasi Chainly lain di browser yang sama
// langsung ter-update di sini lewat storage event — bukan sinkron server,
// dan labelnya jujur soal itu di panel.

const GAME_TITLES = {
  racing: '🏁 ChainlyRacing', maze: '🎁 Santa Maze', flap: '🦌 Santa Terbang',
  pinball: '🔮 Santa Pinball', word: '📚 Lawan Kata Natal', match: '🧩 Santa Puzzle Match',
  snake: '🦌 Rusa Snake', breaker: '🧱 Santa Breaker', tangkap: '🎯 Tangkap Hadiah',
  memory: '🃏 Memory Card Natal', shooter: '🚀 Santa Space Shooter',
  runner: '🏃 Santa Runner', catur: '♟️ Catur Santa vs Elf',
};
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function lsGet(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
  catch { return fallback; }
}
export function portalUrl() {
  const local = location.hostname === 'localhost' || location.protocol === 'file:';
  return (local ? 'https://zmsg.my.id' : '') + '/chainlyid/';
}
export function authUrl(mode) {
  const local = location.hostname === 'localhost' || location.protocol === 'file:';
  return `${local ? 'https://zmsg.my.id' : ''}/chainlyid/?authorize=nyelip-listrik&redirect=%2Fnyelip-listrik%2F&scope=openid%20profile%20email`
    + (mode === 'register' ? '&mode=register' : '');
}

const STYLE = `
#profileBackdrop{position:fixed;inset:0;z-index:70;background:rgba(4,16,38,.55);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}
#profileBackdrop[hidden]{display:none}
#profilePanel{position:fixed;z-index:71;top:calc(58px + env(safe-area-inset-top));right:10px;width:min(360px,calc(100vw - 20px));
  max-height:calc(100dvh - 76px);overflow-y:auto;background:linear-gradient(165deg,#ffffff,#eef6ff);color:#0f172a;
  border:3px solid #f5b301;border-radius:24px;padding:18px;box-shadow:0 24px 60px rgba(0,0,0,.5);
  font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
#profilePanel[hidden]{display:none}
@media (max-width:640px){#profilePanel{top:auto;bottom:calc(10px + env(safe-area-inset-bottom));left:10px;right:10px;width:auto;max-height:82dvh}}
.profile-head{display:flex;gap:13px;align-items:center}
.profile-ava{width:62px;height:62px;border-radius:50%;object-fit:cover;background:#0b1f4a;color:#fff;flex:0 0 62px;
  display:flex;align-items:center;justify-content:center;font-size:27px;font-weight:1000;border:3px solid #f5b301}
.profile-name{font-size:20px;font-weight:1000;line-height:1.15;color:#0b1f4a;word-break:break-word}
.profile-email{font-size:13px;color:#475569;word-break:break-all;margin-top:2px}
.profile-close{margin-left:auto;align-self:flex-start;width:38px;height:38px;border-radius:50%;border:2px solid #e2e8f0;
  background:#fff;font-size:17px;cursor:pointer;flex:0 0 38px}
.sync-pill{display:inline-flex;align-items:center;gap:8px;margin-top:8px;font-size:12.5px;font-weight:900;
  padding:6px 12px;border-radius:999px;background:#e2e8f0;color:#334155}
.sync-dot{width:10px;height:10px;border-radius:50%;background:#94a3b8;flex:0 0 10px}
.sync-pill.synced{background:#dcfce7;color:#166534}.sync-pill.synced .sync-dot{background:#22c55e;box-shadow:0 0 0 4px rgba(34,197,94,.22)}
.sync-pill.syncing{background:#fef9c3;color:#854d0e}.sync-pill.syncing .sync-dot{background:#eab308;animation:syncPulse .7s infinite alternate}
.sync-pill.offline,.sync-pill.guest{background:#fee2e2;color:#991b1b}.sync-pill.offline .sync-dot,.sync-pill.guest .sync-dot{background:#ef4444}
@keyframes syncPulse{from{transform:scale(.75);opacity:.55}to{transform:scale(1.2);opacity:1}}
.profile-sec{margin-top:15px}
.profile-sec h3{margin:0 0 8px;font-size:12px;font-weight:1000;letter-spacing:1.2px;color:#64748b;text-transform:uppercase}
.profile-row{display:flex;justify-content:space-between;gap:12px;padding:8px 11px;background:#fff;border:1.5px solid #e2e8f0;
  border-radius:13px;margin-bottom:7px;font-size:13.5px;font-weight:700}
.profile-row b{color:#b45309;white-space:nowrap}
.profile-apps{display:flex;flex-wrap:wrap;gap:7px}
.profile-apps span{background:#e0f2fe;color:#075985;font-size:12px;font-weight:900;padding:6px 11px;border-radius:999px}
.profile-note{font-size:12px;line-height:1.6;color:#64748b;margin:12px 0 0}
.profile-btns{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:15px}
.profile-btns button,.profile-btns a{font:inherit;font-weight:900;font-size:14px;border-radius:999px;padding:12px 10px;cursor:pointer;
  text-align:center;text-decoration:none;border:2px solid #cbd5e1;background:#fff;color:#0b1f4a;min-height:48px;
  display:inline-flex;align-items:center;justify-content:center}
.profile-btns .primary{background:#c81e2b;border-color:#f5b301;color:#fff;box-shadow:0 4px 0 #7f1220;grid-column:1/-1}
.profile-btns .green{background:#0e7a3d;border-color:#0e7a3d;color:#fff}
.profile-btns button:active,.profile-btns a:active{transform:scale(.97)}
#profileBtn{position:relative}
#profileBtn img{width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block}
#profileBtn .sync-dot{position:absolute;right:-2px;bottom:-2px;width:12px;height:12px;border:2px solid #0b1f4a}
[data-sso-sync]{white-space:nowrap}
[data-sso-sync].synced{color:#4ade80}[data-sso-sync].syncing{color:#facc15}
[data-sso-sync].offline,[data-sso-sync].guest{color:#fca5a5}
`;

export function initProfile(opts = {}) {
  if (!document.getElementById('profileStyle')) {
    const st = document.createElement('style');
    st.id = 'profileStyle'; st.textContent = STYLE;
    document.head.appendChild(st);
  }
  const backdrop = document.createElement('div');
  backdrop.id = 'profileBackdrop'; backdrop.hidden = true;
  const panel = document.createElement('section');
  panel.id = 'profilePanel'; panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Profil ChainlySSO');
  document.body.append(backdrop, panel);

  let status = 'syncing'; // synced | syncing | guest | offline
  let syncTimer = 0;

  const session = () => { const s = lsGet('chainlyid_session', null); return s && s.email ? s : null; };
  const photo = () => { const p = lsGet('chainlyid_profile', null); return p && p.photoDataUrl ? p.photoDataUrl : null; };

  function statusInfo() {
    const s = session();
    if (status === 'syncing') return { cls: 'syncing', label: '🟡 Menyinkronkan ke ChainlySSO…' };
    if (!navigator.onLine) return { cls: 'offline', label: s ? '🔴 Offline — sesi tersimpan di perangkat ini' : '🔴 Offline — belum terhubung' };
    if (s) return { cls: 'synced', label: '🟢 ChainlySSO tersinkron' };
    return { cls: 'guest', label: '⚪ Belum terhubung ke ChainlySSO' };
  }

  function renderIndicators() {
    const info = statusInfo();
    document.querySelectorAll('[data-sso-sync]').forEach((el) => {
      el.textContent = el.hasAttribute('data-sso-short')
        ? (window.innerWidth < 560
          ? { synced: '● SSO ✓', syncing: '● SSO…', offline: '● SSO ✕', guest: '● SSO —' }[info.cls]
          : { synced: '● SSO tersinkron', syncing: '● SSO menyinkronkan…', offline: '● SSO offline', guest: '● SSO belum terhubung' }[info.cls])
        : info.label.replace(/^[🟢🟡🔴⚪]\s*/, '● ');
      el.className = (el.dataset.ssoBaseClass || '') + ' ' + info.cls;
      el.title = info.label + ' · sinkron antar-aplikasi Chainly di browser ini';
    });
    document.querySelectorAll('#profileBtn .sync-dot').forEach((d) => {
      d.style.background = { synced: '#22c55e', syncing: '#eab308', offline: '#ef4444', guest: '#94a3b8' }[info.cls];
    });
    const btn = document.getElementById('profileBtn');
    if (btn) {
      const s = session(), ph = photo();
      btn.innerHTML = (ph ? `<img src="${esc(ph)}" alt="">` : (s ? esc((s.name || s.email).trim().charAt(0).toUpperCase()) : '👤'))
        + '<span class="sync-dot" aria-hidden="true"></span>';
      btn.title = s ? `Profil ${s.name || s.email} — ${info.label}` : 'Profil — masuk dengan ChainlySSO';
      btn.setAttribute('aria-label', btn.title);
      const dot = btn.querySelector('.sync-dot');
      if (dot) dot.style.background = { synced: '#22c55e', syncing: '#eab308', offline: '#ef4444', guest: '#94a3b8' }[info.cls];
    }
  }

  function connectedApps() {
    const names = new Set();
    const consents = lsGet('chainlyid_consents', {});
    if (consents && typeof consents === 'object') {
      for (const [app, v] of Object.entries(consents)) if (v) names.add(app);
    }
    const activity = lsGet('chainlyid_activity', []);
    if (Array.isArray(activity)) for (const a of activity) if (a && a.app) names.add(a.app);
    if (session()) names.add('Chainly Games');
    return [...names].slice(0, 14);
  }

  function statsRows() {
    const rows = [];
    const high = Number(localStorage.getItem('nyelipListrikHighScore') || 0);
    if (high) rows.push(['🏁 Skor balap terbaik', high.toLocaleString('id-ID')]);
    const scores = lsGet('santaMiniScores', {});
    const top = Object.entries(scores || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 4);
    for (const [id, v] of top) rows.push([GAME_TITLES[id] || id, Number(v).toLocaleString('id-ID')]);
    const favs = lsGet('chainlyGamesFavs', []);
    if (Array.isArray(favs) && favs.length) {
      rows.push(['⭐ Favorit', favs.map((id) => (GAME_TITLES[id] || id).replace(/^\S+\s/, '')).join(', ')]);
    }
    const last = lsGet('chainlyGamesLast', null);
    if (last && last.id) rows.push(['▶️ Terakhir dimainkan', GAME_TITLES[last.id] || last.id]);
    return rows;
  }

  function renderPanel() {
    const s = session(), ph = photo(), info = statusInfo();
    const apps = s ? connectedApps() : [], rows = statsRows();
    const bgOn = (() => { try { return localStorage.getItem('chainlyGamesSantaBg') !== 'off'; } catch { return true; } })();
    panel.innerHTML = `
      <div class="profile-head">
        ${ph ? `<img class="profile-ava" src="${esc(ph)}" alt="Foto profil">`
          : `<span class="profile-ava">${s ? esc((s.name || s.email).trim().charAt(0).toUpperCase()) : '🎅'}</span>`}
        <div>
          <div class="profile-name">${s ? esc(s.name || 'Pengguna Chainly') : 'Tamu Chainly Games'}</div>
          ${s ? `<div class="profile-email">${esc(s.email)}</div>` : '<div class="profile-email">Belum masuk — skor tersimpan di perangkat ini</div>'}
          <span class="sync-pill ${info.cls}"><span class="sync-dot"></span>${esc(info.label.replace(/^[🟢🟡🔴⚪]\s*/, ''))}</span>
        </div>
        <button type="button" class="profile-close" id="profileClose" aria-label="Tutup profil">✕</button>
      </div>
      ${apps.length ? `<div class="profile-sec"><h3>🔗 Aplikasi terhubung</h3>
        <div class="profile-apps">${apps.map((a) => `<span>${esc(a)}</span>`).join('')}</div></div>` : ''}
      ${rows.length ? `<div class="profile-sec"><h3>🏆 Skor &amp; aktivitas saya</h3>
        ${rows.map(([k, v]) => `<div class="profile-row"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>` : ''}
      <p class="profile-note">🔄 Status sinkron ini berarti sesi &amp; profil ChainlySSO-mu sama di semua aplikasi Chainly
      di <b>browser yang sama</b> (login, logout, ganti nama/foto langsung ter-update tanpa reload) — bukan sinkron server antar-perangkat.
      Email hanya tampil di panel ini untuk kamu sendiri.</p>
      <div class="profile-btns">
        ${s ? `
          <a class="primary" href="${portalUrl()}">🌐 Buka Portal ChainlySSO</a>
          <button type="button" id="profileSyncBtn">🔄 Sinkronkan sekarang</button>
          <button type="button" id="profileBgBtn">${bgOn ? '🎅 Background Santa: Nyala' : '🎅 Background Santa: Mati'}</button>
          <button type="button" id="profileSwitchBtn">👥 Ganti Akun</button>
          <button type="button" id="profileLogoutBtn">🚪 Keluar</button>`
        : `
          <button type="button" class="primary" id="profileLoginBtn">Masuk dengan ChainlySSO</button>
          <button type="button" class="green" id="profileRegisterBtn">📝 Daftar Akun</button>
          <button type="button" id="profileSyncBtn">🔄 Sinkronkan sekarang</button>
          <button type="button" id="profileBgBtn">${bgOn ? '🎅 Background Santa: Nyala' : '🎅 Background Santa: Mati'}</button>
          <a href="${portalUrl()}">🌐 Portal ChainlySSO</a>`}
      </div>`;
    panel.querySelector('#profileClose').addEventListener('click', close);
    panel.querySelector('#profileSyncBtn')?.addEventListener('click', () => syncNow(true));
    panel.querySelector('#profileBgBtn')?.addEventListener('click', (e) => {
      const now = opts.onToggleBackground ? opts.onToggleBackground() : null;
      e.currentTarget.textContent = now ? '🎅 Background Santa: Nyala' : '🎅 Background Santa: Mati';
    });
    panel.querySelector('#profileLoginBtn')?.addEventListener('click', () => { location.href = authUrl('login'); });
    panel.querySelector('#profileRegisterBtn')?.addEventListener('click', () => { location.href = authUrl('register'); });
    panel.querySelector('#profileSwitchBtn')?.addEventListener('click', () => { location.href = authUrl('login'); });
    panel.querySelector('#profileLogoutBtn')?.addEventListener('click', () => {
      localStorage.removeItem('chainlyid_session');
      const log = lsGet('chainlyid_activity', []);
      log.push({ app: 'Chainly Games', path: '/nyelip-listrik/', at: new Date().toISOString(), email: null, type: 'logout' });
      try { localStorage.setItem('chainlyid_activity', JSON.stringify(log.slice(-300))); } catch { /* abaikan */ }
      refresh('logout');
      if (opts.onChange) opts.onChange(null);
    });
  }

  function open() {
    renderPanel();
    backdrop.hidden = false; panel.hidden = false;
    panel.querySelector('#profileClose')?.focus({ preventScroll: true });
  }
  function close() { backdrop.hidden = true; panel.hidden = true; }
  backdrop.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) close(); });

  function settle() {
    status = session() && navigator.onLine ? 'synced' : (navigator.onLine ? 'guest' : 'offline');
    renderIndicators();
    if (!panel.hidden) renderPanel();
  }
  function syncNow(manual = false) {
    status = 'syncing'; renderIndicators();
    if (!panel.hidden) renderPanel();
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      settle();
      if (opts.onChange) opts.onChange(session());
      if (manual && opts.onToast) {
        opts.onToast(session()
          ? '🟢 ChainlySSO tersinkron — profil terbaru sudah dimuat.'
          : '⚪ Belum ada sesi ChainlySSO di browser ini. Masuk dulu ya.');
      }
    }, 650);
  }
  function refresh() { syncNow(false); }

  window.addEventListener('storage', (e) => {
    if (['chainlyid_session', 'chainlyid_profile', 'chainlyid_activity', 'chainlyid_consents'].includes(e.key)) refresh();
  });
  window.addEventListener('online', () => syncNow(false));
  window.addEventListener('offline', settle);
  window.addEventListener('focus', refresh);
  window.addEventListener('resize', renderIndicators);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

  settle();
  const api = { open, close, syncNow, refresh, getStatus: () => statusInfo().cls, session };
  window.__chainlyProfile = api;
  return api;
}
