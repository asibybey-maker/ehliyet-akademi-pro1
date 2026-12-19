import { esc, $, $$, go, toast, todayStr, pct, rerender, fmtTime } from '../util.js';
import * as store from '../store.js';
import { QUESTIONS, CATS, SOURCES, DIFFS, YEARS, getQuestion, questionsByCat, questionsByYear } from '../data/questions.js';
import { MODES, startExam } from './exam.js';

function srcBadge(q) {
  const s = SOURCES[q.source] || SOURCES.ozgun;
  return `<span class="badge-pill ${q.source === 'ozgun' ? 'blue' : q.source === 'hatirlanan' ? 'amber' : 'green'}" title="${esc(s.label)}">${esc(s.short)}</span>`;
}

/** Pratik soru listesi: her kartta anında geri bildirim ve açıklama. */
export function renderPracticeList(container, questions, opts = {}) {
  const u = store.getActiveUser();
  if (!questions.length) {
    container.innerHTML = `<div class="empty"><div class="e-ico">🔍</div><p>${esc(opts.emptyText || 'Gösterilecek soru yok.')}</p></div>`;
    return;
  }
  container.innerHTML = questions.map((q, idx) => {
    const isFav = u.favorites.includes(q.id);
    return `<div class="card flat pcard" data-qid="${q.id}" style="margin-bottom:12px">
      <div class="qmeta">
        ${opts.numbered ? `<span class="badge-pill">${idx + 1}</span>` : ''}
        <span class="badge-pill blue">${CATS[q.cat].name}</span>
        <span class="badge-pill">${esc(q.topicName || '')}</span>
        <span class="badge-pill ${q.d >= 4 ? 'red' : q.d >= 3 ? 'amber' : 'green'}">${DIFFS[q.d]}</span>
        ${srcBadge(q)}
        ${opts.showYear ? `<span class="badge-pill">${q.year}</span>` : ''}
        <button class="badge-pill ${isFav ? 'amber' : ''}" data-fav="${q.id}" style="margin-left:auto">${isFav ? '★ Favoride' : '☆ Favori'}</button>
      </div>
      <div class="qtext">${esc(q.text)}</div>
      <div class="opts">${q.o.map((o, k) => `<button class="opt" data-k="${k}"><span class="k">${'ABCD'[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>
      <div class="fbhost"></div>
      ${opts.note ? `<div class="small muted" style="margin-top:6px">${esc(opts.note)}</div>` : ''}
    </div>`;
  }).join('');

  $$('.pcard', container).forEach((card) => {
    const qid = card.dataset.qid;
    const q = getQuestion(qid);
    const optBtns = $$('.opt', card);
    let answered = false;
    optBtns.forEach((b) => {
      b.onclick = () => {
        if (answered) return;
        answered = true;
        const k = Number(b.dataset.k);
        const ok = k === q.a;
        optBtns.forEach((x) => { x.disabled = true; });
        optBtns[q.a].classList.add('ok');
        if (!ok) b.classList.add('bad');
        $('.fbhost', card).innerHTML = `<div class="explain ${ok ? 'ok' : 'bad'}">${ok ? '<b>Doğru!</b> ' : `<b>Yanlış. Doğru cevap ${'ABCD'[q.a]}) ${esc(q.o[q.a])}.</b> `}${esc(q.ex)}</div>`;
        const newly = store.recordAnswer(qid, ok, 15, { wrongReview: !!opts.wrongReview, topicId: opts.topicId });
        recordSignWrong(null);
        if (newly && newly.length) toast('Yeni rozet: ' + newly.map((b) => b.title).join(', '));
        if (opts.onAnswered) opts.onAnswered(qid, ok);
      };
    });
    const favBtn = $('[data-fav]', card);
    favBtn.onclick = () => {
      const on = store.toggleFavorite(qid);
      favBtn.textContent = on ? '★ Favoride' : '☆ Favori';
      favBtn.classList.toggle('amber', on);
      toast(on ? 'Favorilere eklendi' : 'Favoriden çıkarıldı');
      if (opts.onFavChange) opts.onFavChange();
    };
  });
}
function recordSignWrong() { /* yer tutucu */ }

// ---------- SINAV MERKEZİ ----------
export function renderExams(params, viewArg) {
  const view = viewArg || $('#view');
  const u = store.getActiveUser();
  const st = store.computeStats(u);
  const wrongCount = st.wrongRemaining;

  const modeCard = (mode, opts = {}) => {
    const d = MODES[mode];
    return `<button class="card click tap" data-mode="${mode}" ${opts.cat ? `data-cat="${opts.cat}"` : ''}>
      <div style="font-size:1.5rem">${d.icon}</div>
      <div class="card-title" style="margin-top:6px">${esc(opts.title || d.title)}</div>
      <div class="small muted" style="margin-top:2px">${esc(opts.desc || d.desc)}</div>
    </button>`;
  };

  view.innerHTML = `
    <section class="card hero">
      <div class="row between">
        <div><h1>Sınav Merkezi</h1><div class="muted small" style="margin-top:2px">2026 MEB e-Sınav düzeni: 50 soru · 45 dk · 70 puan</div></div>
        <div class="ring" style="--p:${st.readiness};width:72px;height:72px"><div style="width:56px;height:56px;font-size:.9rem">${st.readiness}%<small>Hazırlık</small></div></div>
      </div>
      <div class="row" style="margin-top:12px;gap:8px;flex-wrap:wrap">
        <span class="badge-pill" style="background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.2);color:#fff">🩹 İlk yardım 12</span>
        <span class="badge-pill" style="background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.2);color:#fff">🚦 Trafik 23</span>
        <span class="badge-pill" style="background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.2);color:#fff">⚙️ Araç 9</span>
        <span class="badge-pill" style="background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.2);color:#fff">🤝 Adap 6</span>
      </div>
    </section>

    ${u.activeExam ? `<div class="card click section" style="border-color:var(--warn)" data-go="#/exam/run">
      <div class="row"><span style="font-size:1.5rem">⏸️</span><div style="flex:1"><b>Devam eden sınav</b><div class="small muted">${esc(u.activeExam.title)} · ${Object.values(u.activeExam.answers || {}).filter((x) => x !== null).length}/${u.activeExam.qids.length} cevap</div></div><span class="btn sm">Devam et</span></div>
    </div>` : ''}

    <section class="section">
      <div class="section-head"><h2>Deneme sınavları</h2></div>
      <div class="grid g2">
        ${modeCard('full')}
        ${modeCard('mini')}
        ${modeCard('marathon', { desc: `Bankadaki ${QUESTIONS.length} soru · süre otomatik` })}
        ${modeCard('random')}
        ${modeCard('hard')}
        ${modeCard('review', { desc: `Tekrar zamanı gelen ${st.reviewsDue} soru + son yanlışlar` })}
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Kategori sınavı</h2></div>
      <div class="grid g2">
        ${Object.entries(CATS).map(([k, c]) => `<button class="card click tap" data-mode="category" data-cat="${k}"><div class="row"><span style="font-size:1.4rem">${c.icon}</span><div><b>${c.name}</b><div class="small muted">Bu kategoriden 20 soru</div></div></div></button>`).join('')}
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Soru kaynakları</h2></div>
      <div class="card">
        <a class="list-item" href="#/archive"><div class="li-ico">🗓️</div><div class="li-t"><b>2020–2027 Sınav Arşivi</b><span>Yıllara göre sorular ve kaynak etiketleri</span></div><span>›</span></a>
        <a class="list-item" href="#/bank"><div class="li-ico">🗂️</div><div class="li-t"><b>Soru Bankası</b><span>${QUESTIONS.length} soru · filtrele ve çöz</span></div><span>›</span></a>
        <a class="list-item" href="#/wrong"><div class="li-ico">❌</div><div class="li-t"><b>Yanlışlarım</b><span>${wrongCount} soru tekrar bekliyor</span></div><span>›</span></a>
        <a class="list-item" href="#/favorites"><div class="li-ico">⭐</div><div class="li-t"><b>Favorilerim</b><span>${u.favorites.length} favori soru</span></div><span>›</span></a>
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Sınav geçmişi</h2></div>
      ${st.exams.length ? `<div class="card">${st.exams.slice(0, 10).map((e) => `<div class="list-item"><div class="li-ico">${e.passed ? '🏆' : '📄'}</div><div class="li-t"><b>${esc(e.title)}</b><span>${esc(e.date)} · ${e.correct}D ${e.wrong}Y ${e.blank}B · ${Math.floor(e.durationSec / 60)} dk</span></div><span class="badge-pill ${e.passed ? 'green' : 'red'}">${e.score}</span></div>`).join('')}</div>` : `<div class="card"><div class="empty" style="padding:18px"><div class="e-ico">📊</div><p>Henüz sınav geçmişin yok.</p></div></div>`}
    </section>
  `;

  $$('[data-mode]', view).forEach((b) => {
    b.onclick = () => startExam(b.dataset.mode, b.dataset.cat ? { cat: b.dataset.cat } : {});
  });
  $$('[data-go]', view).forEach((b) => { b.onclick = () => go(b.dataset.go); });
}

// ---------- 2020–2027 ARŞİVİ ----------
export function renderArchive(params, viewArg) {
  const view = viewArg || $('#view');
  const u = store.getActiveUser();
  view.innerHTML = `
    <div class="card" style="border-color:var(--warn)">
      <b>⚠️ Kaynak bilgisi</b>
      <p class="small muted" style="margin-top:6px">Bu arşivdeki soruların tamamı <b>özgün eğitim sorularıdır</b>; yıllara göre çalışma için ayrılmıştır. MEB tarafından yayımlanmış resmî soru veya resmî örnek soru olduğu doğrulanmamış hiçbir soru resmî olarak etiketlenmez. 2027 için henüz yayımlanmamış sınav soruları yoktur; 2027 başlığındaki sorular 2027 müfredatına göre hazırlanmış özgün sorulardır.</p>
      <div class="row wrap" style="margin-top:8px">${Object.entries(SOURCES).map(([, s]) => `<span class="badge-pill ${s.cls}">${s.short}</span>`).join('')}</div>
    </div>
    <div class="grid g2 section">
      ${YEARS.map((y) => {
        const qs = questionsByYear(y);
        const solved = qs.filter((q) => u.answers[q.id] && u.answers[q.id].attempts > 0).length;
        return `<a class="card click" href="#/archive/${y}">
          <div class="row between"><b style="font-size:1.25rem">${y}</b><span class="badge-pill blue">${qs.length} soru</span></div>
          <div class="small muted" style="margin-top:2px">${y === 2027 ? '2027 müfredatına göre özgün' : y === 2026 ? '2026 düzeni · özgün' : 'Özgün arşiv soruları'}</div>
          <div class="progress" style="margin-top:10px"><span style="width:${pct(solved, qs.length)}%"></span></div>
          <div class="small muted" style="margin-top:4px">${solved}/${qs.length} çözüldü</div>
        </a>`;
      }).join('')}
    </div>`;
}

export function renderArchiveYear(params, viewArg) {
  const view = viewArg || $('#view');
  const year = Number(params.year);
  const qs = questionsByYear(year);
  if (!qs.length) { view.innerHTML = `<div class="empty">Bu yıl için soru yok.</div>`; return; }
  view.innerHTML = `
    <div class="card">
      <div class="row between"><h1>${year} Arşivi</h1><span class="badge-pill blue">${qs.length} soru</span></div>
      <p class="small muted" style="margin-top:6px">${year === 2027 ? '2027 için resmî sınav soruları henüz yayımlanmadı. Buradaki sorular özgün eğitim sorularıdır.' : `${year} yılı çalışma seti. Sorular özgün içeriktir; resmî MEB sorusu değildir.`}</p>
      <div class="row wrap" style="margin-top:10px;gap:8px">
        <button class="btn sm" id="yearExam">▶ Bu yılın sorularıyla sınav ol</button>
      </div>
      <div class="chips" style="margin-top:12px" id="catChips">
        <button class="chip active" data-cat="">Tümü</button>
        ${Object.entries(CATS).map(([k, c]) => `<button class="chip" data-cat="${k}">${c.icon} ${c.name}</button>`).join('')}
      </div>
    </div>
    <div class="section" id="list"></div>`;

  const list = $('#list', view);
  const draw = (cat) => {
    const filtered = cat ? qs.filter((q) => q.cat === cat) : qs;
    renderPracticeList(list, filtered, { numbered: true, showYear: true });
  };
  draw('');
  $$('#catChips .chip', view).forEach((c) => {
    c.onclick = () => {
      $$('#catChips .chip', view).forEach((x) => x.classList.remove('active'));
      c.classList.add('active');
      draw(c.dataset.cat);
    };
  });
  $('#yearExam', view).onclick = () => startExam('archive', { year });
}

// ---------- SORU BANKASI ----------
export function renderBank(params, viewArg) {
  const view = viewArg || $('#view');
  const u = store.getActiveUser();
  let page = 1;
  const filters = { q: '', cat: '', diff: '', source: '', year: '', status: '' };

  view.innerHTML = `
    <div class="card">
      <input id="fq" type="search" placeholder="Soru metni veya konu ara..." aria-label="Soru ara">
      <div class="chips" style="margin-top:10px" id="fcat">
        <button class="chip active" data-v="">Tüm kategoriler</button>
        ${Object.entries(CATS).map(([k, c]) => `<button class="chip" data-v="${k}">${c.icon} ${c.name}</button>`).join('')}
      </div>
      <div class="grid g2" style="margin-top:10px">
        <select id="fdiff" aria-label="Zorluk"><option value="">Tüm zorluklar</option>${Object.entries(DIFFS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
        <select id="fsrc" aria-label="Kaynak"><option value="">Tüm kaynaklar</option>${Object.entries(SOURCES).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select>
        <select id="fyear" aria-label="Yıl"><option value="">Tüm yıllar</option>${YEARS.map((y) => `<option value="${y}">${y}</option>`).join('')}</select>
        <select id="fstatus" aria-label="Durum"><option value="">Tüm sorular</option><option value="solved">Çözdüklerim</option><option value="unsolved">Çözmediklerim</option><option value="wrong">Yanlışlarım</option><option value="fav">Favorilerim</option></select>
      </div>
      <div class="row between" style="margin-top:10px"><span class="small muted" id="count"></span><button class="link" id="resetF">Filtreleri sıfırla</button></div>
    </div>
    <div class="section" id="list"></div>
    <div class="section" style="text-align:center"><button class="btn ghost" id="more" hidden>Daha fazla soru göster</button></div>`;

  const list = $('#list', view);
  const more = $('#more', view);

  function filtered() {
    const q = filters.q.trim().toLowerCase();
    return QUESTIONS.filter((x) => {
      if (q && !(x.text.toLowerCase().includes(q) || (x.topicName || '').toLowerCase().includes(q) || x.ex.toLowerCase().includes(q))) return false;
      if (filters.cat && x.cat !== filters.cat) return false;
      if (filters.diff && String(x.d) !== filters.diff) return false;
      if (filters.source && x.source !== filters.source) return false;
      if (filters.year && String(x.year) !== filters.year) return false;
      const a = u.answers[x.id];
      if (filters.status === 'solved' && !(a && a.attempts > 0)) return false;
      if (filters.status === 'unsolved' && (a && a.attempts > 0)) return false;
      if (filters.status === 'wrong' && !(a && a.wrong > 0)) return false;
      if (filters.status === 'fav' && !u.favorites.includes(x.id)) return false;
      return true;
    });
  }

  function draw() {
    const all = filtered();
    const shown = all.slice(0, page * 20);
    $('#count', view).textContent = `${all.length} soru bulundu · ${shown.length} gösteriliyor`;
    more.hidden = shown.length >= all.length;
    renderPracticeList(list, shown, { numbered: true, showYear: true, emptyText: 'Bu filtrelerle eşleşen soru yok.' });
  }

  $('#fq', view).oninput = (e) => { filters.q = e.target.value; page = 1; draw(); };
  $$('#fcat .chip', view).forEach((c) => {
    c.onclick = () => {
      $$('#fcat .chip', view).forEach((x) => x.classList.remove('active'));
      c.classList.add('active');
      filters.cat = c.dataset.v; page = 1; draw();
    };
  });
  $('#fdiff', view).onchange = (e) => { filters.diff = e.target.value; page = 1; draw(); };
  $('#fsrc', view).onchange = (e) => { filters.source = e.target.value; page = 1; draw(); };
  $('#fyear', view).onchange = (e) => { filters.year = e.target.value; page = 1; draw(); };
  $('#fstatus', view).onchange = (e) => { filters.status = e.target.value; page = 1; draw(); };
  more.onclick = () => { page++; draw(); };
  $('#resetF', view).onclick = () => {
    Object.assign(filters, { q: '', cat: '', diff: '', source: '', year: '', status: '' });
    $('#fq', view).value = '';
    ['fdiff', 'fsrc', 'fyear', 'fstatus'].forEach((id) => { $('#' + id, view).value = ''; });
    $$('#fcat .chip', view).forEach((x, i) => x.classList.toggle('active', i === 0));
    page = 1; draw();
  };
  draw();
}

// ---------- YANLIŞLAR ----------
export function renderWrong(params, viewArg) {
  const view = viewArg || $('#view');
  const u = store.getActiveUser();
  const wrongIds = Object.entries(u.answers || {})
    .filter(([, a]) => a.wrong > 0)
    .sort((a, b) => String(b[1].lastWrongAt || '').localeCompare(String(a[1].lastWrongAt || '')))
    .map(([id]) => id);
  const qs = wrongIds.map(getQuestion).filter(Boolean);
  const remaining = qs.filter((q) => { const a = u.answers[q.id]; return !a.lastCorrectAt || a.lastWrongAt >= a.lastCorrectAt; });

  view.innerHTML = `
    <div class="card">
      <div class="row between"><h1>Yanlışlarım</h1><span class="badge-pill red">${remaining.length} tekrar bekliyor</span></div>
      <p class="small muted" style="margin-top:6px">Yanlış yaptığın sorular burada birikir. Soruyu doğru çözünce hata durumu güncellenir; bu sorular aralıklı tekrar planına alınır.</p>
      <div class="row" style="margin-top:10px;gap:8px">
        <button class="btn sm" id="wrongExam">📝 Yanlışlardan sınav oluştur</button>
        <a class="btn ghost sm" href="#/exams">Sınav merkezi</a>
      </div>
      <div class="chips" style="margin-top:12px" id="wChips">
        <button class="chip active" data-cat="">Tümü (${qs.length})</button>
        ${Object.entries(CATS).map(([k, c]) => { const n = qs.filter((q) => q.cat === k).length; return `<button class="chip" data-cat="${k}">${c.icon} ${c.name} (${n})</button>`; }).join('')}
      </div>
    </div>
    <div class="section" id="list"></div>`;

  const list = $('#list', view);
  const draw = (cat) => {
    const arr = cat ? qs.filter((q) => q.cat === cat) : qs;
    // tekrar bekleyenler üstte
    arr.sort((a, b) => {
      const ra = remaining.includes(a) ? 0 : 1, rb = remaining.includes(b) ? 0 : 1;
      return ra - rb;
    });
    list.innerHTML = '';
    if (!arr.length) {
      list.innerHTML = `<div class="empty"><div class="e-ico">🎉</div><p>${qs.length ? 'Bu kategoride yanlış sorun yok.' : 'Henüz yanlış sorun yok. Bir sınav veya soru çözerek başla.'}</p></div>`;
      return;
    }
    const host = document.createElement('div');
    list.appendChild(host);
    renderPracticeList(host, arr, { wrongReview: true, showYear: true, emptyText: 'Yanlış soru yok.' });
    // her kartın altına yanlış bilgisi ekle
    $$('.pcard', host).forEach((card) => {
      const qid = card.dataset.qid;
      const a = u.answers[qid];
      if (!a) return;
      const info = document.createElement('div');
      info.className = 'small muted';
      info.style.marginTop = '6px';
      info.textContent = `Toplam ${a.wrong} yanlış · son yanlış: ${a.lastWrongAt || '-'}${a.lastCorrectAt ? ' · son doğru: ' + a.lastCorrectAt : ''}${a.lastWrongAt && a.lastCorrectAt && a.lastCorrectAt >= a.lastWrongAt ? ' · düzeltildi ✅' : ''}`;
      card.appendChild(info);
    });
  };
  draw('');
  $$('#wChips .chip', view).forEach((c) => {
    c.onclick = () => {
      $$('#wChips .chip', view).forEach((x) => x.classList.remove('active'));
      c.classList.add('active');
      draw(c.dataset.cat);
    };
  });
  $('#wrongExam', view).onclick = () => startExam('wrong');
}

// ---------- FAVORİLER ----------
export function renderFavorites(params, viewArg) {
  const view = viewArg || $('#view');
  const u = store.getActiveUser();
  const qs = u.favorites.map(getQuestion).filter(Boolean);
  view.innerHTML = `
    <div class="card">
      <div class="row between"><h1>Favorilerim</h1><span class="badge-pill amber">${qs.length} soru</span></div>
      <p class="small muted" style="margin-top:6px">Favori sorularından sınav oluşturabilir, dilediğin zaman tekrar çözebilirsin.</p>
      <div class="row" style="margin-top:10px"><button class="btn sm" id="favExam">⭐ Favorilerden sınav oluştur</button></div>
    </div>
    <div class="section" id="list"></div>`;
  $('#favExam', view).onclick = () => startExam('favorite');
  renderPracticeList($('#list', view), qs, { emptyText: 'Henüz favori sorun yok. Sorulardaki ☆ Favori düğmesine basarak ekle.' });
}
