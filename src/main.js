import { el, $, esc, toast, todayStr, addDays } from './util.js';
import * as store from './store.js';
import { renderHome } from './views/home.js';
import { renderEducation, renderCategory, renderTopic, renderSigns, renderSignDetail, renderGames, renderGame, renderDrivingList, renderDrivingDetail, renderFirstAidList, renderParts, renderDashboard } from './views/education.js';
import { renderExams, renderArchive, renderArchiveYear, renderBank, renderWrong, renderFavorites } from './views/exams.js';
import { renderExamRun, renderExamResult, startExam } from './views/exam.js';
import { renderSimHub, renderSimPlayer, renderFirstAidSim } from './views/sim.js';
import { renderProfile, renderStats, renderSettings, renderAssistant, renderSearch, renderAbout, renderOnboarding } from './views/profile.js';
import { openAboutModal } from './views/contact.js';
import { renderParrotChat } from './views/parrot-chat.js';
import { renderTrafficGame } from './views/traffic-game.js';
import { loadBank } from './data/bank.js';
import { initParrot, refreshParrotVisibility } from './widgets/parrot.js';
import { initLicense, getLicenseState, refreshLicenseOnline, setLicenseInvalidHandler } from './license.js';
import { renderLicenseGate } from './views/license.js';

let booted = false;

function applyAndBoot() {
  store.applySettings();
  // servis çalışanı (çevrimdışı)
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }
  window.addEventListener('hashchange', route);
  // periyodik çalışma süresi sayacı
  setInterval(() => {
    if (document.visibilityState === 'visible' && location.hash !== '#/exam/run' && store.getActiveUser()) store.addStudyTime(15);
  }, 15000);
  // hatırlatıcı kontrolü (uygulama açıkken)
  setInterval(checkReminder, 60000);
  // Papağan widget'ı her sayfada görünür
  initParrot();
  booted = true;
  route();

  // Lisans: periyodik süre/tarih kontrolü + çevrimiçiyse sunucu durum kontrolü
  setLicenseInvalidHandler(() => { if (booted) route(); });
  setInterval(() => {
    if (!booted) return;
    const st = getLicenseState();
    if (!st.ok && !document.querySelector('.lic-wrap')) route();
  }, 20000);
  refreshLicenseOnline().then((st) => { if (st && !st.ok && booted) route(); }).catch(() => {});
  window.addEventListener('online', () => { refreshLicenseOnline().then((st) => { if (st && !st.ok && booted) route(); }).catch(() => {}); });

  // 2000 soruluk banka + 1000 levha arka planda yüklenir; UI kilitlenmez.
  loadBank().then((st) => {
    if (st && st.ok && store.getActiveUser()) {
      const h = parseHash();
      const refreshable = ['/', '/exams', '/education', '/signs', '/bank', '/games'];
      if (refreshable.includes(h) && !document.querySelector('.km-modal-bg')) route();
    }
  }).catch(() => {});
}

function checkReminder() {
  const u = store.getActiveUser();
  if (!u || !store.settings.notify) return;
  const now = new Date();
  const hhmm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  if (hhmm !== store.settings.notifyTime) return;
  const key = 'ea_notified_' + u.id;
  if (localStorage.getItem(key) === todayStr()) return;
  localStorage.setItem(key, todayStr());
  const st = store.computeStats(u);
  if (st.dailyPct >= 100) return;
  const body = `Bugünkü ehliyet çalışma hedefini tamamlamadın (${st.daily.solved}/${u.dailyGoal}). Hadi 10 dakika çalışalım!`;
  if ('Notification' in window && Notification.permission === 'granted') {
    try { new Notification('Ehliyet Akademi Pro', { body, icon: '/icon.svg' }); } catch { /* yok */ }
  }
  toast(body);
}

// ---------- yönlendirme ----------
let cleanup = null;
const ROUTES = [
  ['/', () => renderHome()],
  ['/education', () => renderEducation()],
  ['/education/cat/:cat', (p) => renderCategory(p)],
  ['/topic/:id', (p) => renderTopic(p)],
  ['/signs', () => renderSigns()],
  ['/sign/:id', (p) => renderSignDetail(p)],
  ['/games', () => renderGames()],
  ['/game/:kind', (p) => renderGame(p)],
  ['/driving', () => renderDrivingList()],
  ['/driving/:id', (p) => renderDrivingDetail(p)],
  ['/firstaid', () => renderFirstAidList()],
  ['/firstaid/sim/:id', (p) => renderFirstAidSim(p)],
  ['/parts', () => renderParts()],
  ['/dashboard', () => renderDashboard()],
  ['/exams', () => renderExams()],
  ['/archive', () => renderArchive()],
  ['/archive/:year', (p) => renderArchiveYear(p)],
  ['/bank', () => renderBank()],
  ['/wrong', () => renderWrong()],
  ['/favorites', () => renderFavorites()],
  ['/exam/run', () => renderExamRun()],
  ['/exam/result', () => renderExamResult()],
  ['/sim', () => renderSimHub()],
  ['/sim/trafik-oyunu', () => renderTrafficGame()],
  ['/sim/:id', (p) => renderSimPlayer(p)],
  ['/parrot', () => renderParrotChat()],
  ['/stats', () => renderStats()],
  ['/assistant', () => renderAssistant()],
  ['/search', () => renderSearch()],
  ['/profile', () => renderProfile()],
  ['/settings', () => renderSettings()],
  ['/about', () => renderAbout()],
];

const TITLES = {
  '': 'Ehliyet Akademi Pro', education: 'Eğitim', topic: 'Konu Anlatımı', signs: 'Trafik Levhaları', sign: 'Levha Detayı',
  games: 'Levha Oyunları', game: 'Levha Oyunu', driving: 'Direksiyon Eğitimi', firstaid: 'İlk Yardım', parts: 'Motor ve Parçalar',
  dashboard: 'Gösterge Paneli', exams: 'Sınav Merkezi', archive: 'Sınav Arşivi', bank: 'Soru Bankası', wrong: 'Yanlışlarım',
  favorites: 'Favorilerim', exam: 'Sınav', sim: 'Trafik Simülatörü', stats: 'İstatistikler', assistant: 'Eğitim Asistanı',
  parrot: 'Papağan Rehber', search: 'Arama', profile: 'Profil', settings: 'Ayarlar', about: 'Hakkında',
};

const NAV = [
  ['/home', '🏠', 'Ana Sayfa'], ['/education', '📚', 'Eğitim'], ['/exams', '📝', 'Sınavlar'], ['/sim', '🚦', 'Simülasyon'], ['/profile', '👤', 'Profil'],
];

function parseHash() {
  let h = location.hash.replace(/^#/, '') || '/';
  if (h === '/home') h = '/';
  return h;
}

function matchRoute(path) {
  const segs = path.split('/').filter(Boolean);
  for (const [pattern, fn] of ROUTES) {
    const ps = pattern.split('/').filter(Boolean);
    if (ps.length !== segs.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < ps.length; i++) {
      if (ps[i].startsWith(':')) params[ps[i].slice(1)] = decodeURIComponent(segs[i]);
      else if (ps[i] !== segs[i]) { ok = false; break; }
    }
    if (ok) return { fn, params, pattern };
  }
  return null;
}

function headerHtml(isRoot, title) {
  return `
    <header class="topbar">
      ${isRoot
    ? '<div class="brand"><div class="logo">🚗</div><div class="brand-t">Ehliyet Akademi Pro<small>MEB MTSK e-Sınavı</small></div></div>'
    : `<button class="icon-btn back-btn" data-back aria-label="Geri">←</button><div class="brand"><div class="brand-t">${esc(title)}</div></div>`}
      <div class="top-actions">
        <button class="icon-btn info-btn" data-info aria-label="Hakkında ve iletişim" title="Hakkında">?</button>
        <button class="icon-btn" data-theme-toggle aria-label="Tema değiştir" title="Tema">${document.documentElement.dataset.theme === 'light' ? '🌙' : '☀️'}</button>
        <a class="icon-btn" href="#/search" aria-label="Ara" title="Ara">🔎</a>
      </div>
    </header>`;
}

function route() {
  if (typeof cleanup === 'function') { try { cleanup(); } catch { /* yok */ } cleanup = null; }
  const path = parseHash();
  const app = $('#app');

  // Lisans kontrolü uygulamanın ana ekranından ÖNCE çalışır.
  const lic = getLicenseState();
  if (!lic.ok) {
    document.body.classList.add('lic-locked');
    document.body.classList.remove('on-parrot-route');
    app.innerHTML = '';
    const c = renderLicenseGate(app, lic, () => route());
    cleanup = c;
    refreshParrotVisibility();
    return;
  }
  document.body.classList.remove('lic-locked');

  if (!store.getActiveUser()) {
    document.body.classList.remove('on-parrot-route');
    app.innerHTML = '';
    const c = renderOnboarding(app);
    cleanup = c;
    refreshParrotVisibility();
    return;
  }

  document.body.classList.toggle('on-parrot-route', path === '/parrot');
  document.body.classList.toggle('on-parrot-route-alt', false);
  refreshParrotVisibility();

  const m = matchRoute(path);
  const first = path.split('/').filter(Boolean)[0] || '';
  const title = TITLES[first] || 'Ehliyet Akademi Pro';
  const isRoot = ['', 'education', 'exams', 'sim', 'profile'].includes(first) && path.split('/').filter(Boolean).length <= 1;

  app.innerHTML = `
    <div class="shell">
      ${headerHtml(isRoot, title)}
      <main class="page" id="view"></main>
      <nav class="bottom-nav">
        ${NAV.map(([href, ico, label]) => `<a href="#${href}" class="${(href === '/home' && path === '/') || (href !== '/home' && path.startsWith(href)) ? 'active' : ''}"><span class="ni">${ico}</span>${label}</a>`).join('')}
      </nav>
    </div>`;

  const backBtn = $('[data-back]', app);
  if (backBtn) backBtn.onclick = () => (history.length > 1 ? history.back() : (location.hash = '#/'));

  const infoBtn = $('[data-info]', app);
  if (infoBtn) infoBtn.onclick = () => openAboutModal();

  const themeBtn = $('[data-theme-toggle]', app);
  if (themeBtn) themeBtn.onclick = () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    store.saveSettings({ theme: next });
    themeBtn.textContent = next === 'light' ? '🌙' : '☀️';
    toast(next === 'light' ? 'Açık tema açıldı' : 'Koyu tema açıldı');
  };

  const view = $('#view', app);
  if (!m) {
    view.innerHTML = `<div class="empty"><div class="e-ico">🧭</div><p>Bu sayfa bulunamadı.</p><br><a class="btn" href="#/">Ana sayfaya dön</a></div>`;
    return;
  }
  const noNav = path === '/parrot';
  if (noNav) {
    const nav = $('.bottom-nav', app);
    if (nav) nav.style.display = 'none';
    const shell = $('.shell', app);
    if (shell) shell.classList.add('no-nav');
  }
  try {
    cleanup = m.fn(m.params, view) || null;
  } catch (err) {
    console.error(err);
    view.innerHTML = `<div class="empty"><div class="e-ico">⚠️</div><p>Bir hata oluştu.</p><p class="small">${esc(err.message || '')}</p></div>`;
  }
}

// dışa açık yardımcılar
export { route };
window.eaNavigate = (hash) => { location.hash = hash; };

// Başlatma: lisans doğrulaması (imza kontrolü) tamamlandıktan sonra uygulama açılır.
initLicense().then(() => applyAndBoot()).catch(() => applyAndBoot());
