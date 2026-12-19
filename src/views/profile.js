import { esc, $, $$, go, toast, todayStr, addDays, download, shuffle, rerender, fmtTime, pct } from '../util.js';
import * as store from '../store.js';
import { QUESTIONS, CATS, getQuestion } from '../data/questions.js';
import { TOPICS } from '../data/topics.js';
import { DRIVING_LESSONS } from '../data/driving.js';
import { ENGINE_PARTS, AI_KB } from '../data/parts.js';
import { SIGNS as ALL_SIGNS, signSVG, getSign } from '../data/signs.js';
import { QUESTS, BADGES, levelInfo } from '../data/gamification.js';
import { startExam } from './exam.js';
import { renderPracticeList } from './exams.js';
import { licenseInfoHtml } from './license.js';
import { refreshLicenseOnline } from '../license.js';

const AVATARS = ['🚗', '🚙', '🏍️', '🚌', '🚕', '👩', '👨', '🧑', '👧', '👦', '🦁', '🐺'];
const LICENSES = ['B', 'A1', 'A2', 'A', 'C', 'D', 'B+E', 'F'];

// ---------- KARŞILAMA / KAYIT ----------
export function renderOnboarding(container) {
  const users = store.listUsers();
  let avatar = AVATARS[0];
  let tab = users.length ? 'pick' : 'new';
  draw();
  return null;

  function draw() {
    container.innerHTML = `<div class="onboard">
      <div class="ob-logo">🚗</div>
      <h1 style="text-align:center;margin-top:8px">Ehliyet Akademi Pro</h1>
      <p class="muted small" style="text-align:center;margin-top:4px">Profesyonel ehliyet eğitimi, deneme sınavı ve direksiyon rehberi. Verilerin yalnızca bu cihazda saklanır.</p>
      <div class="row" style="gap:8px;margin-top:18px">
        ${users.length ? `<button class="btn ${tab === 'pick' ? '' : 'ghost'}" style="flex:1" data-tab="pick">Profil seç</button>` : ''}
        <button class="btn ${tab === 'new' ? '' : 'ghost'}" style="flex:1" data-tab="new">Yeni profil</button>
      </div>
      ${tab === 'pick' ? `
        <div class="card" style="margin-top:14px">
          ${users.map((u) => `<button class="list-item tap" data-pick="${u.id}" style="width:100%"><div class="avatar">${esc(u.avatar)}</div><div class="li-t"><b>${esc(u.name)}</b><span>${esc(u.licenseTarget)} sınıfı · ${Object.keys(u.answers || {}).length} soru geçmişi</span></div><span class="muted">›</span></button>`).join('')}
        </div>
        <button class="btn ghost block" style="margin-top:12px" data-guest>Misafir olarak devam et</button>`
      : `<div class="card" style="margin-top:14px">
          <div class="field"><label for="obName">Kullanıcı adı</label><input id="obName" placeholder="Örn. Ayşe" maxlength="24" autocomplete="off"></div>
          <div class="field"><label>Profil simgesi</label><div class="avatars">${AVATARS.map((a) => `<button data-av="${a}" class="${a === avatar ? 'sel' : ''}">${a}</button>`).join('')}</div></div>
          <div class="grid g2">
            <div class="field"><label for="obLic">Ehliyet hedefi</label><select id="obLic">${LICENSES.map((l) => `<option>${l}</option>`).join('')}</select></div>
            <div class="field"><label for="obGoal">Günlük soru hedefi</label><input id="obGoal" type="number" min="5" max="200" value="30"></div>
          </div>
          <div class="field"><label for="obDate">Sınav tarihi (tahmini)</label><input id="obDate" type="date" value="${addDays(todayStr(), 30)}"></div>
          <button class="btn block" id="obCreate">Profili oluştur</button>
          <button class="btn ghost block" style="margin-top:8px" id="obGuest">Misafir olarak devam et</button>
        </div>`}
      <p class="small muted" style="text-align:center;margin-top:14px">Misafir modu da cihazda kalıcı olarak saklanır. Birden fazla kullanıcı oluşturabilirsin.</p>
    </div>`;

    $$('[data-tab]', container).forEach((b) => { b.onclick = () => { tab = b.dataset.tab; draw(); }; });
    $$('[data-av]', container).forEach((b) => { b.onclick = () => { avatar = b.dataset.av; draw(); }; });
    $$('[data-pick]', container).forEach((b) => { b.onclick = () => { store.switchUser(b.dataset.pick); enterApp(); }; });
    const guest = $('[data-guest], #obGuest', container);
    if (guest) guest.onclick = () => { store.createUser({ name: 'Misafir Sürücü', avatar: '🚗', isGuest: true }); enterApp(); };
    const create = $('#obCreate', container);
    if (create) create.onclick = () => {
      const name = ($('#obName').value || '').trim() || 'Sürücü Adayı';
      const goal = Math.min(200, Math.max(5, Number($('#obGoal').value) || 30));
      store.createUser({ name, avatar, licenseTarget: $('#obLic').value, dailyGoal: goal, examDate: $('#obDate').value || addDays(todayStr(), 30) });
      enterApp();
    };
  }
  function enterApp() {
    if (location.hash === '#/' || location.hash === '') window.dispatchEvent(new HashChangeEvent('hashchange'));
    else location.hash = '#/';
  }
}

// ---------- PROFİL ----------
export function renderProfile(params, viewArg) {
  const view = viewArg || $('#view');
  const u = store.getActiveUser();
  const st = store.computeStats(u);
  const lvl = levelInfo(st.totalSolved);
  const users = store.listUsers();
  const earned = u.badges || [];

  view.innerHTML = `
    <section class="card hero">
      <div class="row">
        <div class="avatar lg">${esc(u.avatar)}</div>
        <div style="flex:1;min-width:0">
          <h1>${esc(u.name)}</h1>
          <div class="muted small">${esc(u.licenseTarget)} sınıfı hedef · Sınav: ${esc(u.examDate || '-')}</div>
          <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap">
            <span class="badge-pill" style="background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.2);color:#fff">Seviye ${lvl.level}: ${lvl.name}</span>
            <span class="badge-pill" style="background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.2);color:#fff">🏅 ${earned.length}/${BADGES.length} rozet</span>
          </div>
        </div>
      </div>
      <div class="row between small" style="margin-top:12px"><span>Sonraki seviyeye ilerleme</span><span>${lvl.next ? lvl.next + ' soru kaldı' : 'En üst seviye'}</span></div>
      <div class="progress green" style="background:rgba(255,255,255,.18);margin-top:6px"><span style="width:${lvl.progress}%"></span></div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Kişisel istatistikler</h2><a class="link" href="#/stats">Detaylı grafikler ›</a></div>
      <div class="grid g2">
        <div class="stat-tile"><div class="v">${st.totalSolved}</div><div class="l">Çözülen soru</div></div>
        <div class="stat-tile"><div class="v">%${st.acc}</div><div class="l">Doğru oranı</div></div>
        <div class="stat-tile"><div class="v">${st.examCount}</div><div class="l">Deneme sınavı</div></div>
        <div class="stat-tile"><div class="v">${st.bestScore}</div><div class="l">En yüksek puan</div></div>
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Rozetler</h2><span class="badge-pill">${earned.length}/${BADGES.length}</span></div>
      <div class="grid g3">
        ${BADGES.map((b) => `<div class="medal ${earned.includes(b.id) ? 'earned' : ''}"><div class="m-ico">${b.icon}</div><div class="m-t">${esc(b.title)}</div><div class="m-d">${esc(b.desc)}</div></div>`).join('')}
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Hesap ve araçlar</h2></div>
      <div class="card">
        <a class="list-item" href="#/wrong"><div class="li-ico">❌</div><div class="li-t"><b>Yanlış cevap arşivi</b><span>${st.wrongRemaining} soru tekrar bekliyor</span></div><span class="muted">›</span></a>
        <a class="list-item" href="#/favorites"><div class="li-ico">⭐</div><div class="li-t"><b>Favori sorular</b><span>${u.favorites.length} soru</span></div><span class="muted">›</span></a>
        <a class="list-item" href="#/stats"><div class="li-ico">📊</div><div class="li-t"><b>Başarı istatistikleri</b><span>Zayıf/güçlü konular ve grafikler</span></div><span class="muted">›</span></a>
        <a class="list-item" href="#/assistant"><div class="li-ico">🤖</div><div class="li-t"><b>Eğitim asistanı</b><span>Çevrimdışı açıklama ve çalışma planı</span></div><span class="muted">›</span></a>
        <a class="list-item" href="#/settings"><div class="li-ico">⚙️</div><div class="li-t"><b>Ayarlar</b><span>Tema, yazı boyutu, bildirim, yedekleme</span></div><span class="muted">›</span></a>
        <a class="list-item" href="#/about"><div class="li-ico">ℹ️</div><div class="li-t"><b>Hakkında</b><span>Kaynak politikası ve sürüm</span></div><span class="muted">›</span></a>
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Profili düzenle</h2></div>
      <div class="card">
        <div class="field"><label for="pfName">Kullanıcı adı</label><input id="pfName" value="${esc(u.name)}" maxlength="24"></div>
        <div class="field"><label>Profil simgesi</label><div class="avatars" id="pfAv">${AVATARS.map((a) => `<button data-av="${a}" class="${a === u.avatar ? 'sel' : ''}">${a}</button>`).join('')}</div></div>
        <div class="grid g2">
          <div class="field"><label for="pfLic">Ehliyet hedefi</label><select id="pfLic">${LICENSES.map((l) => `<option ${l === u.licenseTarget ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          <div class="field"><label for="pfGoal">Günlük soru hedefi</label><input id="pfGoal" type="number" min="5" max="200" value="${u.dailyGoal}"></div>
        </div>
        <div class="field"><label for="pfDate">Sınav tarihi</label><input id="pfDate" type="date" value="${esc(u.examDate || '')}"></div>
        <button class="btn block" id="pfSave">Değişiklikleri kaydet</button>
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Kullanıcılar</h2><span class="badge-pill">${users.length} profil</span></div>
      <div class="card">
        ${users.map((x) => `<div class="list-item"><div class="avatar" style="width:40px;height:40px;font-size:1.1rem">${esc(x.avatar)}</div><div class="li-t"><b>${esc(x.name)} ${x.id === u.id ? '<span class="badge-pill green">Aktif</span>' : ''}</b><span>${esc(x.licenseTarget)} · ${Object.keys(x.answers || {}).length} soru</span></div>${x.id === u.id ? '' : `<button class="btn sm ghost" data-switch="${x.id}">Geç</button>`}${users.length > 1 && x.id !== u.id ? `<button class="btn sm danger" data-del="${x.id}">Sil</button>` : ''}</div>`).join('')}
        <button class="btn ghost block" id="addUser" style="margin-top:10px">+ Yeni kullanıcı oluştur</button>
      </div>
      <p class="small muted" style="margin-top:8px">Her kullanıcının verileri birbirinden bağımsız tutulur.</p>
    </section>`;

  let avatar = u.avatar;
  $$('#pfAv [data-av]', view).forEach((b) => {
    b.onclick = () => { avatar = b.dataset.av; $$('#pfAv [data-av]', view).forEach((x) => x.classList.toggle('sel', x === b)); };
  });
  $('#pfSave', view).onclick = () => {
    store.updateUser({
      name: ($('#pfName').value || '').trim() || u.name,
      avatar,
      licenseTarget: $('#pfLic').value,
      dailyGoal: Math.min(200, Math.max(5, Number($('#pfGoal').value) || 30)),
      examDate: $('#pfDate').value || u.examDate,
    });
    toast('Profil güncellendi');
    rerender();
  };
  $$('[data-switch]', view).forEach((b) => { b.onclick = () => { store.switchUser(b.dataset.switch); toast('Kullanıcı değiştirildi'); rerender(); }; });
  $$('[data-del]', view).forEach((b) => {
    b.onclick = () => {
      if (!confirm('Bu kullanıcı ve tüm verileri silinsin mi?')) return;
      store.deleteUser(b.dataset.del);
      toast('Kullanıcı silindi');
      rerender();
    };
  });
  $('#addUser', view).onclick = () => {
    const name = prompt('Yeni kullanıcı adı:');
    if (!name || !name.trim()) return;
    const nu = store.createUser({ name: name.trim(), avatar: shuffle(AVATARS)[0] });
    toast('Yeni profil oluşturuldu: ' + nu.name);
    rerender();
  };
}

// ---------- İSTATİSTİKLER ----------
export function renderStats(params, viewArg) {
  const view = viewArg || $('#view');
  const u = store.getActiveUser();
  const st = store.computeStats(u);
  const maxSolved = Math.max(1, ...st.days.map((d) => d.solved));
  const week = st.days.slice(7).reduce((a, d) => a + (d.timeSec || 0), 0);
  const last30 = Object.keys(u.days || {}).filter((k) => k >= addDays(todayStr(), -29)).reduce((a, k) => a + (u.days[k].timeSec || 0), 0);
  const catRows = Object.entries(st.cat).map(([k, v]) => {
    const p = v.solved ? Math.round((v.correct / v.solved) * 100) : 0;
    return `<div style="margin-bottom:12px">
      <div class="row between small" style="margin-bottom:4px"><span>${CATS[k].icon} ${CATS[k].name}</span><span>${v.correct}/${v.solved} · %${p}</span></div>
      <div class="progress ${p >= 70 ? 'green' : p > 0 ? 'amber' : ''}"><span style="width:${p}%"></span></div>
    </div>`;
  }).join('');

  view.innerHTML = `
    <div class="card">
      <div class="row"><div class="ring" style="--p:${st.readiness}"><div>${st.readiness}%<small>Hazırlık</small></div></div>
      <div style="flex:1;min-width:0">
        <h1>Başarı İstatistikleri</h1>
        <p class="small muted" style="margin-top:4px">Hazır olma göstergesi; doğruluk, deneme sonuçları ve konu kapsamından hesaplanan tahmini bir değerdir.</p>
        <p class="small muted" style="margin-top:4px">Bu gün: ${Math.round((st.daily.timeSec || 0) / 60)} dk · Hafta: ${Math.round(week / 60)} dk · Ay: ${Math.round(last30 / 60)} dk · Toplam: ${Math.round(st.totalTime / 60)} dk</p>
      </div></div>
    </div>

    <div class="grid g2 section">
      <div class="stat-tile"><div class="v">${st.totalSolved}</div><div class="l">Toplam çözülen soru</div></div>
      <div class="stat-tile"><div class="v">${st.totalCorrect}/${st.totalSolved}</div><div class="l">Doğru / toplam</div></div>
      <div class="stat-tile"><div class="v">%${st.acc}</div><div class="l">Doğru cevap yüzdesi</div></div>
      <div class="stat-tile"><div class="v">%${st.totalSolved - st.totalCorrect > 0 ? Math.round(((st.totalSolved - st.totalCorrect) / Math.max(1, st.totalSolved)) * 100) : 0}</div><div class="l">Yanlış cevap yüzdesi</div></div>
      <div class="stat-tile"><div class="v">${st.examCount}</div><div class="l">Toplam sınav</div></div>
      <div class="stat-tile"><div class="v">${st.avgScore}</div><div class="l">Ortalama puan</div></div>
      <div class="stat-tile"><div class="v">${st.bestScore}</div><div class="l">En yüksek puan</div></div>
      <div class="stat-tile"><div class="v">${st.examCount ? st.lowestScore : '—'}</div><div class="l">En düşük puan</div></div>
    </div>

    <section class="section">
      <div class="section-head"><h2>Son 14 gün · çözülen soru</h2></div>
      <div class="card">
        <div class="bars">${st.days.map((d) => `<div class="b"><i style="height:${Math.round((d.solved / maxSolved) * 100)}%" title="${d.date}: ${d.solved} soru"></i><span>${d.date.slice(8)}</span></div>`).join('')}</div>
        <div class="small muted" style="margin-top:6px">En yüksek gün: ${maxSolved} soru · Çalışılan gün sayısı: ${st.days.filter((d) => d.solved > 0).length}/14</div>
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Kategori bazlı başarı</h2></div>
      <div class="card">${catRows}</div>
    </section>

    <section class="section grid g2">
      <div class="card">
        <h2>📉 En zayıf konular</h2>
        ${st.weakest.length ? st.weakest.map((t) => `<div class="row between" style="margin-top:8px"><span class="small">${esc(t.name)}</span><span class="badge-pill ${t.pct < 60 ? 'red' : 'amber'}">%${t.pct}</span></div>`).join('') : '<p class="small muted" style="margin-top:8px">Yeterli veri yok. Birkaç soru çözünce burada görünür.</p>'}
      </div>
      <div class="card">
        <h2>📈 En güçlü konular</h2>
        ${st.strongest.length ? st.strongest.map((t) => `<div class="row between" style="margin-top:8px"><span class="small">${esc(t.name)}</span><span class="badge-pill green">%${t.pct}</span></div>`).join('') : '<p class="small muted" style="margin-top:8px">Yeterli veri yok.</p>'}
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Zaman içindeki başarı değişimi</h2></div>
      <div class="card">
        ${st.exams.length ? st.exams.slice().reverse().map((e) => `<div class="row between" style="margin-bottom:8px"><span class="small">${esc(e.date)} · ${esc(e.title)}</span><span class="badge-pill ${e.passed ? 'green' : 'red'}">${e.score}</span></div>`).join('') : '<p class="small muted">Henüz deneme sınavı yok.</p>'}
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Akıllı çalışma önerisi</h2></div>
      <div class="card">
        ${st.weakest.length ? `<p class="small" style="margin-bottom:10px">En zayıf konun <b>${esc(st.weakest[0].name)}</b> (başarı %${st.weakest[0].pct}). Bu konuya çalışıp ardından ${CATS[st.weakest[0].cat].name} sınavı çöz.</p>
        <div class="row wrap" style="gap:8px"><a class="btn sm" href="#/other">Konuyu aç</a><button class="btn ghost sm" id="weakExam">🎯 ${CATS[st.weakest[0].cat].name} sınavı</button></div>` : '<p class="small muted">Öneri için birkaç soru çöz.</p>'}
        ${st.reviewsDue > 0 ? `<p class="small" style="margin-top:10px">Ayrıca ${st.reviewsDue} yanlış sorunun tekrar zamanı geldi.</p><a class="btn sm ghost" style="margin-top:8px" href="#/wrong">Yanlışları tekrar et</a>` : ''}
      </div>
    </section>`;

  const we = $('#weakExam', view);
  if (we) we.onclick = () => startExam('category', { cat: st.weakest[0].cat });
  const other = $('a[href="#/other"]', view);
  if (other) other.onclick = (e) => {
    e.preventDefault();
    const cat = st.weakest[0].cat;
    const t = TOPICS.find((x) => x.cat === cat && x.match.includes(st.weakest[0].name)) || TOPICS.find((x) => x.cat === cat);
    go('#/topic/' + t.id);
  };
}

// ---------- AYARLAR ----------
export function renderSettings(params, viewArg) {
  const view = viewArg || $('#view');
  const s = store.settings;
  view.innerHTML = `
    <div class="card">
      <div class="list-item"><div class="li-t"><b>Tema</b><span>Koyu, açık veya cihaz teması</span></div>
        <select id="stTheme" style="width:auto">${[['dark', 'Koyu'], ['light', 'Açık'], ['system', 'Cihaz']].map(([k, v]) => `<option value="${k}" ${s.theme === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      </div>
      <div class="list-item"><div class="li-t"><b>Yazı boyutu</b><span>Okunabilirlik için büyüt</span></div>
        <select id="stFont" style="width:auto">${[['normal', 'Normal'], ['large', 'Büyük'], ['xlarge', 'Çok büyük']].map(([k, v]) => `<option value="${k}" ${s.fontSize === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      </div>
      <div class="list-item"><div class="li-t"><b>Animasyonlar</b><span>Geçişleri kapat</span></div><label class="switch"><input type="checkbox" id="stAnim" ${s.anim ? 'checked' : ''}><i></i></label></div>
      <div class="list-item"><div class="li-t"><b>Ses efektleri</b><span>Düşük cihazlarda kapatılabilir</span></div><label class="switch"><input type="checkbox" id="stSound" ${s.sound ? 'checked' : ''}><i></i></label></div>
      <div class="list-item"><div class="li-t"><b>Çalışma hatırlatıcısı</b><span>Uygulama açıkken seçtiğin saatte hatırlatır</span></div><label class="switch"><input type="checkbox" id="stNotify" ${s.notify ? 'checked' : ''}><i></i></label></div>
      <div class="list-item"><div class="li-t"><b>Hatırlatma saati</b><span>Bildirim izni gerektirir</span></div><input id="stTime" type="time" value="${esc(s.notifyTime)}" style="width:auto"></div>
    </div>

    <section class="section">
      <div class="section-head"><h2>Veri yönetimi</h2></div>
      <div class="card">
        <button class="btn ghost block" id="stExport">⬇️ Verileri dışa aktar (JSON yedek)</button>
        <label class="btn ghost block" style="margin-top:8px;cursor:pointer">⬆️ Yedekten geri yükle<input id="stImport" type="file" accept="application/json,.json" hidden></label>
        <button class="btn danger block" id="stReset" style="margin-top:8px">İstatistikleri ve ilerlemeyi sıfırla</button>
        <p class="small muted" style="margin-top:8px">Tüm veriler cihazının tarayıcı depolamasında (localStorage) tutulur. Sunucuya gönderilmez. Yedek dosyasını başka cihaza taşıyabilirsin. Tarayıcı verisi silinirse kayıtlar da silinir; düzenli yedek al.</p>
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Dil</h2></div>
      <div class="card">
        <select id="stLang"><option value="tr">Türkçe (aktif)</option><option value="en" disabled>English (yakında)</option></select>
        <p class="small muted" style="margin-top:8px">Arayüz dili altyapısı genişletilebilir; şu an Türkçe aktiftir.</p>
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Lisans</h2></div>
      <div class="card" id="stLicCard">
        ${licenseInfoHtml()}
        <p class="small muted" style="margin-top:8px">Lisans bir cihaza bağlıdır. Uygulama internetsiz de lisans süresi dolana kadar çalışır. Lisans bilgileri uygulamayı kaldırınca silinir; yeniden kurulumda aynı anahtarı girmen gerekir.</p>
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Gizlilik</h2></div>
      <div class="card">
        <p class="small">Uygulama hesap açmak için internet istemez, gereksiz izin istemez ve verilerini dışarıya göndermez. Bildirim izni yalnızca hatırlatıcıyı açtığında istenir. Kamera/mikrofon/konum izni istenmez.</p>
        <a class="link" href="#/about" style="display:inline-block;margin-top:8px">Hakkında ve kaynak politikası ›</a>
      </div>
    </section>`;

  $('#stTheme', view).onchange = (e) => { store.saveSettings({ theme: e.target.value }); toast('Tema güncellendi'); };
  $('#stFont', view).onchange = (e) => { store.saveSettings({ fontSize: e.target.value }); toast('Yazı boyutu güncellendi'); };
  $('#stAnim', view).onchange = (e) => store.saveSettings({ anim: e.target.checked });
  $('#stSound', view).onchange = (e) => store.saveSettings({ sound: e.target.checked });
  $('#stTime', view).onchange = (e) => { store.saveSettings({ notifyTime: e.target.value || '20:00' }); toast('Hatırlatma saati: ' + store.settings.notifyTime); };
  $('#stNotify', view).onchange = (e) => {
    const on = e.target.checked;
    store.saveSettings({ notify: on });
    if (!on) { toast('Hatırlatıcı kapatıldı'); return; }
    if ('Notification' in window) {
      try {
        const p = Notification.requestPermission();
        if (p && typeof p.then === 'function') {
          p.then((res) => { if (res !== 'granted') toast('Bildirim izni verilmedi; uygulama içi hatırlatma kullanılacak.'); else toast('Hatırlatıcı açıldı: ' + store.settings.notifyTime); }).catch(() => {});
        } else toast('Hatırlatıcı açıldı: ' + store.settings.notifyTime);
      } catch { toast('Hatırlatıcı açıldı (uygulama içi)'); }
    } else toast('Bu tarayıcı bildirimi desteklemiyor; uygulama içi hatırlatma kullanılacak.');
  };
  $('#stLang', view).onchange = () => { $('#stLang', view).value = 'tr'; toast('Şu an yalnızca Türkçe aktiftir'); };
  const licBtn = $('#stLicCheck', view);
  if (licBtn) licBtn.onclick = async () => {
    licBtn.disabled = true;
    licBtn.textContent = 'Doğrulanıyor...';
    if (navigator.onLine === false) { toast('İnternet bağlantısı yok'); }
    else {
      const st = await refreshLicenseOnline(true);
      toast(st.ok ? 'Lisans sunucudan doğrulandı' : 'Lisans geçersiz: uygulama kilitlenecek');
    }
    rerender();
  };
  $('#stExport', view).onclick = () => {
    download(`ehliyet-akademi-yedek-${todayStr()}.json`, store.exportAll());
    toast('Yedek dosyası indirildi');
  };
  $('#stImport', view).onchange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        store.importAll(String(reader.result));
        toast('Yedek geri yüklendi');
        rerender();
      } catch (err) { toast('Yedek yüklenemedi: ' + err.message); }
    };
    reader.readAsText(f);
  };
  $('#stReset', view).onclick = () => {
    if (!confirm('Tüm soru geçmişi, sınavlar, rozetler ve istatistikler sıfırlansın mı? (Profil bilgileri kalır, yedek almadıysan geri alınamaz.)')) return;
    store.resetUserProgress();
    toast('İlerleme sıfırlandı');
    rerender();
  };
}

// ---------- EĞİTİM ASİSTANI ----------
export function renderAssistant(params, viewArg) {
  const view = viewArg || $('#view');
  const u = store.getActiveUser();
  const st = store.computeStats(u);
  const quick = ['Takip mesafesi nedir?', 'Kavşakta kim geçer?', 'Kalp masajı nasıl yapılır?', 'Buji hangi motorda?', 'Öfke kontrolü', 'Çalışma planı oluştur'];

  view.innerHTML = `
    <div class="card">
      <div class="row"><div class="li-ico" style="width:42px;height:42px;border-radius:12px;background:var(--card2);display:grid;place-items:center;font-size:1.3rem">🤖</div>
      <div><h1>Eğitim Asistanı</h1><div class="small muted">Çevrimdışı bilgi bankası · internet gerekmez</div></div></div>
      <p class="small muted" style="margin-top:8px">Trafik, ilk yardım, araç tekniği ve adap konularında kısa açıklama al; eksiklerine göre çalışma planı iste. Fotoğraftan soru sorma gibi internet gerektiren yapay zekâ özellikleri bu sürümde kapalıdır; uygulamanın diğer bölümleri internetsiz çalışmaya devam eder.</p>
      <div class="chips" style="margin-top:10px" id="aqChips">${quick.map((q) => `<button class="chip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    </div>
    <div class="card section">
      <div class="chat" id="chat"></div>
      <div class="chat-bar"><input id="aiInput" placeholder="Sorunu yaz: örn. ABS nedir?" aria-label="Asistana soru yaz"><button class="btn" id="aiSend">Gönder</button></div>
    </div>`;

  const chat = $('#chat', view);
  const history = (u.aiChat || []).slice(-10);
  const render = () => {
    chat.innerHTML = history.length ? history.map((m) => `<div class="msg ${m.role === 'user' ? 'user' : 'bot'}">${esc(m.text)}</div>`).join('') : `<div class="msg bot">Merhaba ${esc(u.name)}! Trafik kuralları, ilk yardım, motor bilgisi ve çalışma planı hakkında soru sorabilirsin. Örnek: “Kavşakta kim geçer?”</div>`;
    chat.scrollTop = chat.scrollHeight;
  };
  render();

  function replyFor(text) {
    const t = text.toLowerCase();
    if (/(plan|program|çalışma|nasıl çalış)/.test(t)) {
      const weak = st.weakest[0];
      const weakCat = weak ? CATS[weak.cat].name : (Object.entries(st.cat).sort((a, b) => (a[1].correct / Math.max(1, a[1].solved)) - (b[1].correct / Math.max(1, b[1].solved)))[0] ? CATS[Object.entries(st.cat).sort((a, b) => (a[1].correct / Math.max(1, a[1].solved)) - (b[1].correct / Math.max(1, b[1].solved)))[0][0]].name : 'Trafik ve Çevre');
      const left = st.daysLeft !== null && st.daysLeft >= 0 ? st.daysLeft : null;
      return `Kişisel çalışma planın:\n• Her gün ${u.dailyGoal} soru çöz ve günlük hedefi tamamla.\n• En zayıf alanın: ${weakCat}${weak ? ' (' + weak.name + ')' : ''}. Her gün 10 soruyu bu alana ayır.\n• Yanlışlarını “Yanlışlarım” bölümünden 1., 3. ve 7. günlerde tekrar et.\n• Haftada 2 kez 50 soruluk tam deneme sınavı yap; süre 45 dakika.\n• ${left !== null ? `Sınava ${left} gün kaldı. ` : ''}Hazırlık tahminin: %${st.readiness}. Hedef puan: en az 70 (ideal 85+).`;
    }
    for (const k of AI_KB) {
      if (k.keys.some((key) => t.includes(key))) return `${k.title}\n${k.text}`;
    }
    const words = t.split(/\s+/).filter((w) => w.length > 4);
    for (const q of QUESTIONS) {
      if (words.some((w) => q.text.toLowerCase().includes(w) || q.topicName.toLowerCase().includes(w))) {
        return `Bununla ilgili bilgi: ${q.ex}\nDaha fazlası için “${q.topicName}” konusuna bakabilirsin.`;
      }
    }
    return 'Bu soruya çevrimdışı bilgi bankamda tam bir cevap bulamadım. Şunları deneyebilirsin: takip mesafesi, hız sınırı, kavşak, kalp masajı, kanama, yanık, ABS, lastik, çalışma planı. Ya da Eğitim Merkezi’ndeki konu anlatımlarına bakabilirsin.';
  }

  function send(text) {
    const q = text.trim();
    if (!q) return;
    history.push({ role: 'user', text: q });
    const ans = replyFor(q);
    history.push({ role: 'bot', text: ans });
    store.updateUser({ aiChat: history.slice(-20) });
    render();
  }
  $('#aiSend', view).onclick = () => { const inp = $('#aiInput', view); send(inp.value); inp.value = ''; };
  $('#aiInput', view).onkeydown = (e) => { if (e.key === 'Enter') { send(e.target.value); e.target.value = ''; } };
  $$('#aqChips .chip', view).forEach((c) => { c.onclick = () => send(c.dataset.q); });
}

// ---------- GLOBAL ARAMA ----------
export function renderSearch(params, viewArg) {
  const view = viewArg || $('#view');
  view.innerHTML = `
    <div class="card">
      <input id="gq" type="search" placeholder="Levha, kural, ilk yardım, motor parçası, soru ara..." aria-label="Uygulamada ara" autofocus>
      <p class="small muted" style="margin-top:8px">Levhalar, konular, sorular, direksiyon dersleri ve motor parçalarında arar.</p>
    </div>
    <div id="gresults" class="section"></div>`;
  const results = $('#gresults', view);
  const draw = (term) => {
    const t = term.trim().toLowerCase();
    if (t.length < 2) { results.innerHTML = `<div class="empty"><div class="e-ico">🔎</div><p>En az 2 harf yaz.</p></div>`; return; }
    const signs = ALL_SIGNS.filter((s) => (s.name + ' ' + s.meaning + ' ' + s.duty + ' ' + s.scenario).toLowerCase().includes(t)).slice(0, 12);
    const topics = TOPICS.filter((x) => (x.title + ' ' + x.summary + ' ' + x.points.join(' ')).toLowerCase().includes(t)).slice(0, 8);
    const qs = QUESTIONS.filter((q) => (q.text + ' ' + q.topicName + ' ' + q.ex).toLowerCase().includes(t)).slice(0, 8);
    const lessons = DRIVING_LESSONS.filter((l) => (l.title + ' ' + l.steps.join(' ')).toLowerCase().includes(t)).slice(0, 6);
    const parts = ENGINE_PARTS.filter((p) => (p.name + ' ' + p.role + ' ' + p.principle).toLowerCase().includes(t)).slice(0, 6);
    const total = signs.length + topics.length + qs.length + lessons.length + parts.length;
    results.innerHTML = total ? `
      ${topics.length ? `<div class="section-head"><h2>Konular (${topics.length})</h2></div><div class="card">${topics.map((x) => `<a class="list-item" href="#/topic/${x.id}"><div class="li-ico">📘</div><div class="li-t"><b>${esc(x.title)}</b><span>${CATS[x.cat].name}</span></div><span class="muted">›</span></a>`).join('')}</div>` : ''}
      ${signs.length ? `<div class="section"><div class="section-head"><h2>Levhalar (${signs.length})</h2></div><div class="grid g3">${signs.map((s) => `<a class="sign-tile" href="#/sign/${s.id}">${signSVG(s, 50)}<span class="nm">${esc(s.name)}</span></a>`).join('')}</div></div>` : ''}
      ${qs.length ? `<div class="section"><div class="section-head"><h2>Sorular (${qs.length})</h2></div><div id="qres"></div></div>` : ''}
      ${lessons.length ? `<div class="section"><div class="section-head"><h2>Direksiyon dersleri (${lessons.length})</h2></div><div class="card">${lessons.map((l) => `<a class="list-item" href="#/driving/${l.id}"><div class="li-ico">${l.icon}</div><div class="li-t"><b>${esc(l.title)}</b></div><span class="muted">›</span></a>`).join('')}</div></div>` : ''}
      ${parts.length ? `<div class="section"><div class="section-head"><h2>Motor parçaları (${parts.length})</h2></div><div class="card">${parts.map((p) => `<a class="list-item" href="#/parts"><div class="li-ico">⚙️</div><div class="li-t"><b>${esc(p.name)}</b><span>${esc(p.role)}</span></div><span class="muted">›</span></a>`).join('')}</div></div>` : ''}
    ` : `<div class="empty"><div class="e-ico">🔍</div><p>“${esc(term)}” için sonuç bulunamadı.</p></div>`;
    if (qs.length) renderPracticeList($('#qres', results), qs, { showYear: true });
  };
  $('#gq', view).oninput = (e) => draw(e.target.value);
  draw('');
}

// ---------- HAKKINDA ----------
export function renderAbout(params, viewArg) {
  const view = viewArg || $('#view');
  view.innerHTML = `
    <div class="card">
      <div class="row"><div class="logo" style="width:46px;height:46px;border-radius:14px;background:linear-gradient(135deg,#2563eb,#0b1220);display:grid;place-items:center;font-size:1.4rem">🚗</div><div><h1>Ehliyet Akademi Pro</h1><div class="small muted">Sürüm 1.0.0 · Türkçe · Çevrimdışı çalışır</div></div></div>
      <p class="small" style="margin-top:10px">Türkiye’deki MEB MTSK e-Sınavı adayları için eğitim, deneme sınavı, trafik levhası, direksiyon rehberi ve simülasyon platformu. Veriler cihazda saklanır; sunucu hesabı gerekmez.</p>
    </div>
    <section class="section">
      <div class="section-head"><h2>Sınav düzeni</h2></div>
      <div class="card">
        <p class="small">2026 MEB kılavuzu esas alınarak: 50 soru, 45 dakika, 70 başarı puanı. Soru dağılımı: 12 ilk yardım, 23 trafik ve çevre, 9 araç tekniği, 6 trafik adabı. Yanlış cevaplar doğru cevapları götürmez.</p>
        <p class="small muted" style="margin-top:6px">Sınav kuralları ve soru dağılımı resmî duyurularla değişebilir; güncel kılavuzu MEB/MEB ÖDSGM kaynaklarından kontrol et.</p>
      </div>
    </section>
    <section class="section">
      <div class="section-head"><h2>Kaynak politikası</h2></div>
      <div class="card">
        <p class="small">Sorular dört etiketten biriyle gösterilir:</p>
        <div class="row wrap" style="gap:6px;margin-top:8px"><span class="badge-pill green">Resmî MEB sorusu</span><span class="badge-pill green">Resmî örnek soru</span><span class="badge-pill amber">Doğrulanmamış hatırlanan soru</span><span class="badge-pill blue">Özgün sınav sorusu</span></div>
        <ul class="small" style="margin-top:10px;padding-left:18px">
          <li>Şu anda bankadaki ve 2020–2027 arşivindeki tüm sorular <b>özgün</b> içeriktir. Resmî olduğu doğrulanmayan bir soru asla resmî olarak gösterilmez.</li>
          <li>MEB’in yayımladığı örnek sorular veya doğrulanmış yasal arşivler eklendiğinde “Resmî” etiketiyle işaretlenir.</li>
          <li>2027 için henüz yayımlanmamış sınav soruları varmış gibi davranılmaz; 2027 seti müfredata göre hazırlanmış özgün sorulardır.</li>
          <li>Hız sınırları, cezalar ve mevzuat gibi bilgiler resmî kaynaklardan doğrulanmalıdır.</li>
        </ul>
      </div>
    </section>
    <section class="section">
      <div class="section-head"><h2>Sorumluluk reddi</h2></div>
      <div class="card">
        <p class="small muted">İlk yardım içerikleri genel eğitim amaçlıdır ve güncel ilk yardım standartlarına uygun hazırlanmıştır; acil durumda 112’yi arayın. Direksiyon bölümü gerçek araç eğitimi ve yetkili eğitmen gözetiminin yerini tutmaz. Simülasyon ve konu anlatımları resmî sınavın yerine geçmez.</p>
      </div>
    </section>
    <section class="section">
      <div class="section-head"><h2>Veri kaynağı ve içerik</h2></div>
      <div class="card">
        <p class="small">Soru bankası: ${QUESTIONS.length} özgün soru · ${ALL_SIGNS.length} trafik levhası · ${TOPICS.length} konu · ${DRIVING_LESSONS.length} sürüş dersi · ${ENGINE_PARTS.length} motor parçası · 10 trafik simülasyonu.</p>
        <p class="small muted" style="margin-top:6px">Yeni soru eklemek için uygulama kodunu değiştirmek gerekmez; soru bankası veri dosyasına kayıt eklemek yeterlidir. Uygulama çevrimdışı çalışır ve verileri cihazda tutar.</p>
      </div>
    </section>`;
}
