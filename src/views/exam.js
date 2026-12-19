import { esc, $, $$, go, toast, fmtTime, shuffle, uid, todayStr } from '../util.js';
import * as store from '../store.js';
import { QUESTIONS, CATS, SOURCES, DIFFS, getQuestion, questionsByCat } from '../data/questions.js';

export const MODES = {
  full: { title: 'Tam Sınav (50 Soru)', desc: 'MEB e-Sınav düzeni: 12 ilk yardım, 23 trafik, 9 araç tekniği, 6 adap', minutes: 45, pass: 70, icon: '🎓' },
  mini: { title: 'Mini Sınav (20 Soru)', desc: 'Kısa deneme: 5 ilk yardım, 9 trafik, 4 araç tekniği, 2 adap', minutes: 20, pass: 70, icon: '⚡' },
  marathon: { title: 'Maraton Sınavı', desc: 'Bankadaki tüm sorularla uzun deneme', minutes: 0, pass: 70, icon: '🏃' },
  category: { title: 'Kategori Sınavı', desc: 'Seçtiğin kategoriden 20 soru', minutes: 0, pass: 70, icon: '🎯' },
  random: { title: 'Rastgele Sınav', desc: 'Karışık 50 soru', minutes: 45, pass: 70, icon: '🎲' },
  hard: { title: 'Zor Sorular Sınavı', desc: 'Orta-zor ve uzman seviyesi sorular', minutes: 0, pass: 70, icon: '🔥' },
  review: { title: 'Son Tekrar Sınavı', desc: 'Tekrar zamanı gelen yanlışlar ve son hatalar', minutes: 0, pass: 70, icon: '🔁' },
  archive: { title: 'Yıl Arşivi Sınavı', desc: 'Seçilen yılın soruları', minutes: 0, pass: 70, icon: '🗓️' },
  wrong: { title: 'Yanlışlar Sınavı', desc: 'Yanlış yaptığın sorular', minutes: 0, pass: 70, icon: '❌' },
  favorite: { title: 'Favoriler Sınavı', desc: 'Favori soruların', minutes: 0, pass: 70, icon: '⭐' },
  topic: { title: 'Konu Testi', desc: 'Konu sonu testi', minutes: 0, pass: 60, icon: '📘' },
};

function pickByCounts(counts) {
  let out = [];
  for (const [cat, n] of Object.entries(counts)) {
    out = out.concat(shuffle(questionsByCat(cat)).slice(0, n).map((q) => q.id));
  }
  return shuffle(out);
}

/**
 * Sınav başlatır ve sınav ekranına gider.
 * mode: full | mini | marathon | category | random | hard | review | archive | wrong | favorite | topic
 */
export function startExam(mode, opts = {}) {
  const u = store.getActiveUser();
  if (!u) return;
  const st = store.computeStats(u);
  const def = MODES[mode];
  if (!def) return;
  let qids = [];
  let title = def.title;
  let minutes = def.minutes;
  let wrongReview = false;

  if (mode === 'full') qids = pickByCounts({ firstaid: 12, traffic: 23, vehicle: 9, etiquette: 6 });
  else if (mode === 'mini') qids = pickByCounts({ firstaid: 5, traffic: 9, vehicle: 4, etiquette: 2 });
  else if (mode === 'marathon') qids = shuffle(QUESTIONS.map((q) => q.id));
  else if (mode === 'random') qids = shuffle(QUESTIONS.map((q) => q.id)).slice(0, 50);
  else if (mode === 'hard') qids = shuffle(QUESTIONS.filter((q) => q.d >= 3).map((q) => q.id)).slice(0, 20);
  else if (mode === 'category') {
    const cat = opts.cat;
    if (!CATS[cat]) return;
    qids = shuffle(questionsByCat(cat).map((q) => q.id)).slice(0, 20);
    title = CATS[cat].name + ' Sınavı';
  } else if (mode === 'archive') {
    qids = shuffle(QUESTIONS.filter((q) => q.year === Number(opts.year)).map((q) => q.id));
    title = opts.year + ' Yılı Soruları';
  } else if (mode === 'wrong' || mode === 'review') {
    const pool = mode === 'review'
      ? QUESTIONS.filter((q) => u.wrongSrs[q.id] && u.wrongSrs[q.id].due <= todayStr()).map((q) => q.id)
      : [];
    const wrongIds = Object.entries(u.answers || {}).filter(([, a]) => a.wrong > 0 && (!a.lastCorrectAt || (a.lastWrongAt && a.lastWrongAt >= a.lastCorrectAt))).map(([id]) => id);
    qids = shuffle(mode === 'review' ? (pool.length ? pool.concat(wrongIds) : wrongIds) : wrongIds);
    qids = [...new Set(qids)].slice(0, 50);
    if (!qids.length) { toast('Tekrar edilecek yanlış soru yok. Önce bir sınav çöz.'); return; }
    title = def.title;
    wrongReview = true;
  } else if (mode === 'favorite') {
    qids = [...u.favorites].filter((id) => getQuestion(id)).slice(0, 50);
    if (!qids.length) { toast('Önce soruları favorilere ekle.'); return; }
  } else if (mode === 'topic') {
    qids = opts.qids || [];
    title = opts.title || 'Konu Testi';
    minutes = Math.max(1, Math.ceil(qids.length * 1.2));
  }
  if (!qids.length) { toast('Bu sınav için uygun soru bulunamadı.'); return; }

  const n = qids.length;
  if (!minutes) minutes = Math.max(2, Math.ceil(n * 0.9));
  const exam = {
    id: uid('exam'), mode, title, qids, answers: Array(n).fill(null), flags: Array(n).fill(false),
    current: 0, startedAt: Date.now(), endsAt: Date.now() + minutes * 60000,
    passScore: def.pass, wrongReview, plannedSec: minutes * 60,
  };
  store.saveActiveExam(exam);
  if (location.hash === '#/exam/run') window.dispatchEvent(new HashChangeEvent('hashchange'));
  else go('#/exam/run');
}

export function renderExamRun(params, viewArg) {
  const view = viewArg || $('#view');
  const u = store.getActiveUser();
  const exam = u && u.activeExam;
  if (!exam) { go('#/exams'); return; }

  view.innerHTML = `
    <div class="exam-top">
      <button class="btn ghost sm" id="saveExit" title="Sınavı kaydet ve çık">⏸ Kaydet & çık</button>
      <div class="muted small" id="qcount"></div>
      <div class="timer" id="timer">--:--</div>
    </div>
    <div class="card" id="qcard"></div>
    <div class="exam-actions">
      <button class="btn ghost" id="prev">‹ Önceki</button>
      <button class="btn ghost" id="flagBtn">⚑ İşaretle</button>
      <button class="btn" id="next">Sonraki ›</button>
    </div>
    <div class="row" style="margin-top:12px;gap:10px">
      <button class="btn ghost" id="openNav" style="flex:1">☰ Soru paneli</button>
      <button class="btn success" id="finish" style="flex:1">Sınavı bitir</button>
    </div>
    <div id="sheetHost"></div>
    <div id="modalHost"></div>`;

  const save = () => store.saveActiveExam(exam);

  function renderQ() {
    const i = exam.current;
    const q = getQuestion(exam.qids[i]);
    $('#qcount', view).textContent = `${exam.title} · Soru ${i + 1}/${exam.qids.length}`;
    const sel = exam.answers[i];
    $('#qcard', view).innerHTML = `
      <div class="qmeta">
        <span class="badge-pill blue">${CATS[q.cat].name}</span>
        <span class="badge-pill">${esc(q.topicName || '')}</span>
        <span class="badge-pill ${q.d >= 4 ? 'red' : q.d >= 3 ? 'amber' : 'green'}">${DIFFS[q.d]}</span>
        ${exam.flags[i] ? '<span class="badge-pill amber">⚑ İşaretli</span>' : ''}
      </div>
      <div class="qtext">${esc(q.text)}</div>
      <div id="opts">${q.o.map((o, k) => `<button class="opt ${sel === k ? 'sel' : ''}" data-i="${k}"><span class="k">${'ABCD'[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>`;
    $$('#opts .opt', view).forEach((b) => {
      b.onclick = () => {
        exam.answers[i] = Number(b.dataset.i);
        save();
        renderQ();
      };
    });
    $('#prev', view).disabled = i === 0;
    $('#next', view).disabled = i === exam.qids.length - 1;
    $('#flagBtn', view).textContent = exam.flags[i] ? '⚑ İşareti kaldır' : '⚑ İşaretle';
  }

  let sheetOpen = false;
  function openSheet() {
    sheetOpen = true;
    const host = $('#sheetHost', view);
    const done = exam.answers.filter((x) => x !== null).length;
    host.innerHTML = `
      <div class="sheet-bg" id="sheetBg">
        <div class="sheet">
          <div class="row between" style="margin-bottom:8px"><h2>Soru paneli</h2><button class="icon-btn" id="closeSheet">✕</button></div>
          <div class="small muted" style="margin-bottom:8px">Cevaplanan: ${done}/${exam.qids.length} · Sınav bitiminde doğru cevaplar gösterilir.</div>
          <div class="qnav">${exam.qids.map((_, k) => `<button class="n ${exam.answers[k] !== null ? 'done' : ''} ${k === exam.current ? 'cur' : ''} ${exam.flags[k] ? 'flag' : ''}" data-k="${k}">${k + 1}</button>`).join('')}</div>
          <div class="legend"><span><i style="background:rgba(59,130,246,.5)"></i>Cevaplandı</span><span><i style="background:var(--card);border:1px solid var(--line)"></i>Boş</span><span><i style="background:var(--warn)"></i>İşaretli</span></div>
          <button class="btn block" id="sheetFinish" style="margin-top:10px">Sınavı bitir</button>
        </div>
      </div>`;
    $('#closeSheet', host).onclick = closeSheet;
    $('#sheetBg', host).onclick = (e) => { if (e.target.id === 'sheetBg') closeSheet(); };
    $$('.qnav .n', host).forEach((b) => {
      b.onclick = () => { exam.current = Number(b.dataset.k); save(); closeSheet(); renderQ(); };
    });
    $('#sheetFinish', host).onclick = () => { closeSheet(); confirmFinish(); };
  }
  function closeSheet() { sheetOpen = false; $('#sheetHost', view).innerHTML = ''; }

  function confirmFinish() {
    const blank = exam.answers.filter((x) => x === null).length;
    const host = $('#modalHost', view);
    host.innerHTML = `
      <div class="modal-bg" id="mbg">
        <div class="modal">
          <h2>Sınavı bitir?</h2>
          <p class="small muted" style="margin-top:6px">${blank > 0 ? `${blank} soru boş bırakıldı. ` : ''}Bitirdikten sonra cevapları değiştiremezsin.</p>
          <div class="row" style="margin-top:14px">
            <button class="btn ghost" id="cancelFinish" style="flex:1">Devam et</button>
            <button class="btn success" id="okFinish" style="flex:1">Sınavı bitir</button>
          </div>
        </div>
      </div>`;
    $('#cancelFinish', host).onclick = () => { host.innerHTML = ''; };
    $('#mbg', host).onclick = (e) => { if (e.target.id === 'mbg') host.innerHTML = ''; };
    $('#okFinish', host).onclick = () => submit();
  }

  function submit(auto = false) {
    if (submitted) return;
    submitted = true;
    clearInterval(timerId);
    const n = exam.qids.length;
    let correct = 0, wrong = 0, blank = 0;
    const cats = {};
    Object.keys(CATS).forEach((c) => { cats[c] = { correct: 0, total: 0 }; });
    exam.qids.forEach((qid, i) => {
      const q = getQuestion(qid);
      const sel = exam.answers[i];
      if (q) cats[q.cat].total += 1;
      if (sel === null || sel === undefined) { blank += 1; return; }
      const ok = q && sel === q.a;
      if (ok) { correct += 1; if (q) cats[q.cat].correct += 1; } else wrong += 1;
      store.recordAnswer(qid, ok, 0, { exam: true, wrongReview: !!exam.wrongReview });
    });
    const total = n;
    const score = total ? Math.round((correct / total) * 100) : 0;
    const passed = score >= exam.passScore;
    const durationSec = Math.min(exam.plannedSec, Math.max(1, Math.round((Date.now() - exam.startedAt) / 1000)));
    store.addStudyTime(durationSec);
    const newly = store.finishExam({
      mode: exam.mode, title: exam.title, date: todayStr(), total, correct, wrong, blank, score, passed,
      durationSec, cats, qids: exam.qids, answers: exam.answers, timedOut: auto,
    });
    if (newly && newly.length) toast('Yeni rozet: ' + newly.map((b) => b.title).join(', '));
    go('#/exam/result');
  }

  let submitted = false;
  $('#saveExit', view).onclick = () => { save(); toast('Sınav kaydedildi. Daha sonra kaldığın yerden devam edebilirsin.'); go('#/exams'); };
  $('#prev', view).onclick = () => { if (exam.current > 0) { exam.current--; save(); renderQ(); } };
  $('#next', view).onclick = () => { if (exam.current < exam.qids.length - 1) { exam.current++; save(); renderQ(); } };
  $('#flagBtn', view).onclick = () => { exam.flags[exam.current] = !exam.flags[exam.current]; save(); renderQ(); };
  $('#openNav', view).onclick = openSheet;
  $('#finish', view).onclick = confirmFinish;

  // süre
  const timerEl = $('#timer', view);
  function tick() {
    const left = Math.max(0, Math.round((exam.endsAt - Date.now()) / 1000));
    timerEl.textContent = '⏱ ' + fmtTime(left);
    timerEl.classList.toggle('low', left <= 300);
    if (left <= 0) submit(true);
  }
  tick();
  const timerId = setInterval(tick, 1000);
  renderQ();
  return () => clearInterval(timerId);
}

export function renderExamResult(params, viewArg) {
  const view = viewArg || $('#view');
  const u = store.getActiveUser();
  const r = u && u.examHistory && u.examHistory[0];
  if (!r) { go('#/exams'); return; }

  const catRows = Object.entries(r.cats || {}).map(([k, v]) => {
    if (!v.total) return '';
    const p = Math.round((v.correct / v.total) * 100);
    return `<div style="margin-bottom:10px">
      <div class="row between small" style="margin-bottom:4px"><span>${CATS[k].icon} ${CATS[k].name}</span><span>${v.correct}/${v.total} · %${p}</span></div>
      <div class="progress ${p >= 70 ? 'green' : 'amber'}"><span style="width:${p}%"></span></div>
    </div>`;
  }).join('');

  const reviewHtml = (r.qids || []).map((qid, i) => {
    const q = getQuestion(qid);
    if (!q) return '';
    const sel = r.answers[i];
    const blank = sel === null || sel === undefined;
    const ok = sel === q.a;
    const isFav = u.favorites.includes(q.id);
    return `<div class="card flat" style="margin-bottom:10px" data-rq="${q.id}">
      <div class="qmeta">
        <span class="badge-pill">Soru ${i + 1}</span>
        <span class="badge-pill blue">${CATS[q.cat].name}</span>
        ${blank ? '<span class="badge-pill">Boş</span>' : ok ? '<span class="badge-pill green">Doğru</span>' : '<span class="badge-pill red">Yanlış</span>'}
        <button class="badge-pill ${isFav ? 'amber' : ''}" data-fav="${q.id}" style="margin-left:auto">${isFav ? '★ Favoride' : '☆ Favori'}</button>
      </div>
      <div class="qtext" style="font-size:.95rem">${esc(q.text)}</div>
      ${q.o.map((o, k) => `<div class="opt ${k === q.a ? 'ok' : (k === sel && !ok ? 'bad' : '')}" style="cursor:default"><span class="k">${'ABCD'[k]}</span><span>${esc(o)}</span></div>`).join('')}
      <div class="explain ${ok ? 'ok' : 'bad'}"><b>Açıklama:</b> ${esc(q.ex)}</div>
    </div>`;
  }).join('');

  view.innerHTML = `
    <div class="card ${r.passed ? '' : ''}" style="text-align:center">
      <div class="ring" style="--p:${r.score};margin:6px auto 12px;width:132px;height:132px"><div style="width:104px;height:104px;font-size:1.7rem">${r.score}<small>${r.passed ? 'BAŞARILI' : 'BAŞARISIZ'}</small></div></div>
      <h1>${esc(r.title)}</h1>
      <p class="small muted" style="margin-top:4px">${esc(r.date)} · ${Math.floor(r.durationSec / 60)} dk ${r.durationSec % 60} sn · Başarı puanı ${store.computeStats(u).exams[0] ? r.passScore || 70 : 70}${r.timedOut ? ' · Süre doldu' : ''}</p>
      <div class="grid g3" style="margin-top:14px">
        <div class="stat-tile"><div class="v" style="color:var(--accent)">${r.correct}</div><div class="l">Doğru</div></div>
        <div class="stat-tile"><div class="v" style="color:var(--danger)">${r.wrong}</div><div class="l">Yanlış</div></div>
        <div class="stat-tile"><div class="v">${r.blank}</div><div class="l">Boş</div></div>
      </div>
      <p class="small" style="margin-top:12px">Yanlış cevaplar doğru cevapları götürmez. Puan = doğru sayısı / soru sayısı.</p>
    </div>

    <section class="section">
      <div class="section-head"><h2>Kategori başarıları</h2></div>
      <div class="card">${catRows || '<span class="muted small">Veri yok</span>'}</div>
    </section>

    <section class="section">
      <div class="row wrap" style="gap:10px">
        ${r.wrong > 0 ? '<button class="btn" id="retryWrong">❌ Yanlışları tekrar çöz</button>' : ''}
        <a class="btn ghost" href="#/exams">Yeni sınav</a>
        <a class="btn ghost" href="#/">Ana sayfa</a>
        ${r.qids ? `<button class="btn ghost" id="toggleReview">📖 Cevapları incele</button>` : ''}
      </div>
    </section>

    <section class="section" id="reviewSection" hidden>
      <div class="section-head"><h2>Soru incelemesi (${r.total})</h2></div>
      ${reviewHtml}
    </section>
  `;

  const rw = $('#retryWrong', view);
  if (rw) rw.onclick = () => startExam('wrong');
  const tr = $('#toggleReview', view);
  if (tr) tr.onclick = () => {
    const sec = $('#reviewSection', view);
    sec.hidden = !sec.hidden;
    tr.textContent = sec.hidden ? '📖 Cevapları incele' : '🔼 İncelemeyi kapat';
  };
  $$('[data-fav]', view).forEach((b) => {
    b.onclick = () => {
      const on = store.toggleFavorite(b.dataset.fav);
      b.textContent = on ? '★ Favoride' : '☆ Favori';
      b.classList.toggle('amber', on);
      toast(on ? 'Favorilere eklendi' : 'Favoriden çıkarıldı');
    };
  });
}
