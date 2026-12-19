import { esc, $, $$, go, toast, shuffle, pct, rerender, todayStr, fmtTime } from '../util.js';
import * as store from '../store.js';
import { CATS, QUESTIONS, SOURCES, DIFFS, getQuestion, questionsByCat } from '../data/questions.js';
import { TOPICS } from '../data/topics.js';
import { SIGNS, SIGN_CATS, signSVG, getSign } from '../data/signs.js';
import { DRIVING_LESSONS } from '../data/driving.js';
import { FIRSTAID_SIMS } from '../data/firstaid.js';
import { ENGINE_PARTS, DASH_LIGHTS } from '../data/parts.js';
import { startExam } from './exam.js';

// ---------- EĞİTİM MERKEZİ ----------
export function renderEducation(params, viewArg) {
  const view = viewArg || $('#view');
  const u = store.getActiveUser();
  const done = Object.keys(u.topicDone || {}).length;
  view.innerHTML = `
    <section class="card hero">
      <h1>Eğitim Merkezi</h1>
      <div class="muted small" style="margin-top:3px">${TOPICS.length} konu anlatımı · ${SIGNS.length} trafik levhası · ${DRIVING_LESSONS.length} sürüş dersi</div>
      <div class="row between small" style="margin-top:14px;margin-bottom:6px"><span>Tamamlanan konu</span><span>${done}/${TOPICS.length}</span></div>
      <div class="progress green" style="background:rgba(255,255,255,.18)"><span style="width:${pct(done, TOPICS.length)}%"></span></div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Dört ana kategori</h2></div>
      <div class="grid g2">
        ${Object.entries(CATS).map(([k, c]) => {
          const ts = TOPICS.filter((t) => t.cat === k);
          const dn = ts.filter((t) => u.topicDone[t.id]).length;
          return `<a class="card click" href="#/education/cat/${k}">
            <div style="font-size:1.7rem">${c.icon}</div>
            <div class="card-title" style="margin-top:6px">${c.name}</div>
            <div class="small muted">${ts.length} konu · ${questionsByCat(k).length} soru</div>
            <div class="progress" style="margin-top:10px"><span style="width:${pct(dn, ts.length)}%;background:${c.color}"></span></div>
            <div class="small muted" style="margin-top:4px">${dn}/${ts.length} konu tamam</div>
          </a>`;
        }).join('')}
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Uygulamalı bölümler</h2></div>
      <div class="card">
        ${eduLink('#/signs', '🚸', 'Trafik Levhaları ve İşaretleri', `${SIGNS.length} levha · arama · ezberleme`)}
        ${eduLink('#/games', '🎮', 'Levha Oyunları', 'Eşleştirme, süreli test, hafıza')}
        ${eduLink('#/driving', '🛞', 'Direksiyon Eğitim Merkezi', `${DRIVING_LESSONS.length} ders · aşamalı anlatım`)}
        ${eduLink('#/firstaid', '🩹', 'İlk Yardım Eğitimi', 'Senaryolu simülasyon + konular')}
        ${eduLink('#/parts', '⚙️', 'Motor ve Araç Parçaları', 'Etkileşimli parça tanıma')}
        ${eduLink('#/dashboard', '📟', 'Gösterge Paneli Simülasyonu', 'Arıza lambalarını öğren')}
        ${eduLink('#/assistant', '🤖', 'Eğitim Asistanı', 'Çevrimdışı soru-cevap desteği')}
      </div>
    </section>`;
}
function eduLink(href, ico, title, sub) {
  return `<a class="list-item" href="${href}"><div class="li-ico">${ico}</div><div class="li-t"><b>${esc(title)}</b><span>${esc(sub)}</span></div><span class="muted">›</span></a>`;
}

export function renderCategory(params, viewArg) {
  const view = viewArg || $('#view');
  const cat = params.cat;
  const c = CATS[cat];
  if (!c) { view.innerHTML = `<div class="empty">Kategori bulunamadı.</div>`; return; }
  const u = store.getActiveUser();
  const ts = TOPICS.filter((t) => t.cat === cat);
  const dn = ts.filter((t) => u.topicDone[t.id]).length;
  const qs = questionsByCat(cat);
  view.innerHTML = `
    <div class="card hero" style="background:linear-gradient(135deg, ${c.color}cc, #0b1220)">
      <div class="row"><span style="font-size:2rem">${c.icon}</span><div><h1>${c.name}</h1><div class="muted small">${ts.length} konu · ${qs.length} soru · Sınavda ${c.examCount} soru</div></div></div>
      <div class="row between small" style="margin-top:12px"><span>Konu ilerlemesi</span><span>${dn}/${ts.length}</span></div>
      <div class="progress green" style="background:rgba(255,255,255,.18)"><span style="width:${pct(dn, ts.length)}%"></span></div>
    </div>
    <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">
      <a class="btn sm" href="#/education">‹ Tüm kategoriler</a>
      <button class="btn ghost sm" id="catExam">📝 ${c.name} sınavı</button>
      <a class="btn ghost sm" href="#/bank">🗂️ Bu kategorinin soruları</a>
    </div>
    <section class="section">
      <div class="section-head"><h2>Konular</h2></div>
      ${ts.map((t) => {
        const isDone = !!u.topicDone[t.id];
        const isFav = u.favTopics.includes(t.id);
        return `<a class="card click" href="#/topic/${t.id}" style="display:block;margin-bottom:10px">
          <div class="row"><div class="li-ico" style="width:38px;height:38px;border-radius:12px;background:var(--card2);display:grid;place-items:center">${isDone ? '✅' : '📘'}</div>
          <div style="flex:1;min-width:0"><b style="font-size:.92rem">${esc(t.title)}</b><div class="small muted">${t.mins} dk okuma${isFav ? ' · ⭐ favori' : ''}</div></div><span class="muted">›</span></div>
        </a>`;
      }).join('')}
    </section>`;
  $('#catExam', view).onclick = () => startExam('category', { cat });
}

export function renderTopic(params, viewArg) {
  const view = viewArg || $('#view');
  const t = TOPICS.find((x) => x.id === params.id);
  if (!t) { view.innerHTML = `<div class="empty">Konu bulunamadı.</div>`; return; }
  const u = store.getActiveUser();
  const c = CATS[t.cat];
  const isFav = u.favTopics.includes(t.id);
  const isDone = !!u.topicDone[t.id];
  let related = QUESTIONS.filter((q) => t.match.includes(q.topicName));
  if (!related.length) related = QUESTIONS.filter((q) => q.cat === t.cat);
  related = related.slice(0, 6);
  view.innerHTML = `
    <div class="card">
      <div class="qmeta"><span class="badge-pill blue">${c.icon} ${c.name}</span><span class="badge-pill">${t.mins} dk</span></div>
      <h1 style="margin-top:4px">${esc(t.title)}</h1>
      <p style="margin-top:10px">${esc(t.summary)}</p>
      <div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">
        <button class="btn sm ${isFav ? '' : 'ghost'}" id="favTopic">${isFav ? '⭐ Favori konu' : '☆ Favorilere ekle'}</button>
        <button class="btn sm ${isDone ? 'success' : 'ghost'}" id="doneTopic">${isDone ? '✅ Tamamlandı' : 'Konuyu tamamladım'}</button>
      </div>
    </div>

    <section class="section">
      <div class="section-head"><h2>Önemli bilgiler</h2></div>
      <div class="card"><ul style="margin:0;padding-left:18px">${t.points.map((p) => `<li style="margin-bottom:8px">${esc(p)}</li>`).join('')}</ul></div>
    </section>

    <section class="section grid g2">
      <div class="info-block"><h3>Örnek olay</h3><p>${esc(t.example)}</p></div>
      <div class="info-block" style="border-color:var(--warn)"><h3>Sık yapılan hata</h3><p>${esc(t.mistake)}</p></div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Konu sonu testi</h2><span class="badge-pill">${related.length} soru</span></div>
      <p class="small muted" style="margin-bottom:10px">Test, bu konuyla ilgili sorulardan rastgele oluşturulur ve bitiminde açıklamalı sonuç gösterir.</p>
      <button class="btn block" id="topicQuiz">▶ Konu testine başla</button>
    </section>`;

  $('#favTopic', view).onclick = () => { const on = store.toggleFavTopic(t.id); toast(on ? 'Konu favorilere eklendi' : 'Favoriden çıkarıldı'); rerender(); };
  $('#doneTopic', view).onclick = () => {
    const newly = store.markTopicDone(t.id);
    toast('Konu tamamlandı olarak işaretlendi');
    if (newly && newly.length) toast('Yeni rozet: ' + newly.map((b) => b.title).join(', '));
    rerender();
  };
  $('#topicQuiz', view).onclick = () => startExam('topic', { qids: shuffle(related.map((q) => q.id)), title: t.title + ' Testi' });
}

// ---------- LEVHALAR ----------
export function renderSigns(params, viewArg) {
  const view = viewArg || $('#view');
  const u = store.getActiveUser();
  let cat = '';
  let q = '';
  let limit = 48;
  const GROUPS = [
    ['tehlike', 'Tehlike Uyarı'], ['tanzim', 'Trafik Tanzim'], ['bilgi', 'Bilgi'], ['park', 'Duraklama ve Park Etme'],
    ['otoyol', 'Otoyol/Yönlendirme'], ['yatay', 'Yatay İşaretlemeler'], ['isik', 'Işıklı/Zabıta İşaretleri'], ['panel', 'Varyasyon/Ek Paneller'],
  ];
  const ALIAS = { warning: 'tehlike', prohibit: 'tanzim', mandatory: 'tanzim', tanzim: 'tanzim', calisma: 'tehlike', bilgi: 'bilgi', info: 'bilgi', park: 'park', line: 'yatay', yatay: 'yatay', light: 'isik', isik: 'isik', otoyol: 'otoyol', panel: 'panel', tehlike: 'tehlike' };
  const groupOf = (s) => ALIAS[s.cat] || 'bilgi';
  view.innerHTML = `
    <div class="card">
      <div class="row between"><h1>Trafik Levhaları</h1><span class="badge-pill blue">${SIGNS.length} işaret</span></div>
      <p class="small muted" style="margin-top:4px">Levha adına veya anlamına göre ara; detayda anlam, sorumluluk, kullanım yeri, örnek senaryo ve sınav notu bulunur.</p>
      <input id="signQ" type="search" placeholder="Levha ara: örn. kavşak, hız, park, dur..." style="margin-top:10px" aria-label="Levha ara">
      <div class="chips" style="margin-top:10px" id="signChips">
        <button class="chip active" data-cat="">Tümü (${SIGNS.length})</button>
        ${GROUPS.map(([k, label]) => `<button class="chip" data-cat="${k}">${esc(label)} (${SIGNS.filter((s) => groupOf(s) === k).length})</button>`).join('')}
      </div>
      <div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap">
        <a class="btn sm ghost" href="#/games">🎮 Levha oyunları</a>
        <span class="small muted">Öğrenilen: ${u.knownSigns.length}/${SIGNS.length}</span>
      </div>
      <div class="small muted" id="signCount" style="margin-top:8px"></div>
    </div>
    <div class="grid g3 section" id="signGrid"></div>
    <div class="section" style="text-align:center"><button class="btn ghost" id="signMore" hidden>Daha fazla levha göster</button></div>`;

  const grid = $('#signGrid', view);
  const more = $('#signMore', view);
  function draw() {
    const term = q.trim().toLowerCase();
    const list = SIGNS.filter((s) => (!cat || groupOf(s) === cat) && (!term || s.name.toLowerCase().includes(term) || (s.code || '').toLowerCase().includes(term) || s.meaning.toLowerCase().includes(term) || s.exam.toLowerCase().includes(term) || (s.group || '').toLowerCase().includes(term)));
    const shown = list.slice(0, limit);
    const countEl = $('#signCount', view);
    if (countEl) countEl.textContent = `${list.length} levha bulundu · ${shown.length} gösteriliyor`;
    more.hidden = shown.length >= list.length;
    if (!list.length) { grid.innerHTML = `<div class="empty" style="grid-column:1/-1"><div class="e-ico">🔍</div><p>Eşleşen levha bulunamadı.</p></div>`; return; }
    grid.innerHTML = shown.map((s) => `<a class="sign-tile" href="#/sign/${s.id}">${signSVG(s, 62)}<span class="nm">${esc(s.name)}</span>${s.code ? `<span class="badge-pill tiny">${esc(s.code)}</span>` : ''}${u.favSigns.includes(s.id) ? '<span class="badge-pill amber">⭐</span>' : ''}</a>`).join('');
  }
  $('#signQ', view).oninput = (e) => { q = e.target.value; limit = 48; draw(); };
  more.onclick = () => { limit += 60; draw(); };
  $$('#signChips .chip', view).forEach((c) => {
    c.onclick = () => {
      $$('#signChips .chip', view).forEach((x) => x.classList.remove('active'));
      c.classList.add('active');
      cat = c.dataset.cat; limit = 48; draw();
    };
  });
  draw();
}

export function renderSignDetail(params, viewArg) {
  const view = viewArg || $('#view');
  const s = getSign(params.id);
  if (!s) { view.innerHTML = `<div class="empty">Levha bulunamadı.</div>`; return; }
  store.markSignViewed(s.id);
  const u = store.getActiveUser();
  const fav = u.favSigns.includes(s.id);
  const idx = SIGNS.findIndex((x) => x.id === s.id);
  const prev = SIGNS[(idx - 1 + SIGNS.length) % SIGNS.length];
  const next = SIGNS[(idx + 1) % SIGNS.length];
  view.innerHTML = `
    <div class="card">
      <div class="sign-body">
        <div class="sign-xl">${signSVG(s, 130)}</div>
        <span class="badge-pill blue">${esc(SIGN_CATS[s.cat] || '')}</span>
        <h1>${esc(s.name)}</h1>
        <div class="row" style="gap:8px">
          <button class="btn sm ${fav ? '' : 'ghost'}" id="favSign">${fav ? '⭐ Favori levha' : '☆ Favorilere ekle'}</button>
        </div>
      </div>
    </div>
    <div class="grid section" style="gap:10px">
      <div class="info-block"><h3>Anlamı</h3><p>${esc(s.meaning)}</p></div>
      <div class="info-block"><h3>Sürücüye yüklediği sorumluluk</h3><p>${esc(s.duty)}</p></div>
      <div class="info-block"><h3>Nerelerde kullanılır</h3><p>${esc(s.usage)}</p></div>
      <div class="info-block"><h3>Örnek trafik senaryosu</h3><p>${esc(s.scenario)}</p></div>
      <div class="info-block" style="border-color:var(--primary)"><h3>Sınavda nasıl sorulabilir</h3><p>${esc(s.exam)}</p></div>
    </div>
    <div class="row" style="gap:10px;margin-top:14px">
      <a class="btn ghost" style="flex:1" href="#/sign/${prev.id}">‹ ${esc(prev.name.split(' ')[0])}</a>
      <a class="btn ghost" style="flex:1" href="#/sign/${next.id}">${esc(next.name.split(' ')[0])} ›</a>
    </div>`;
  $('#favSign', view).onclick = () => { const on = store.toggleFavSign(s.id); toast(on ? 'Levha favorilere eklendi' : 'Favoriden çıkarıldı'); rerender(); };
}

// ---------- LEVHA OYUNLARI ----------
function signWrongGet() {
  try { return JSON.parse(localStorage.getItem('ea_signwrong_' + store.getActiveUser().id) || '[]'); } catch { return []; }
}
function signWrongSet(arr) { localStorage.setItem('ea_signwrong_' + store.getActiveUser().id, JSON.stringify(arr)); }
function signWrongAdd(id) { const a = signWrongGet(); if (!a.includes(id)) { a.push(id); signWrongSet(a); } }
function signWrongRemove(id) { signWrongSet(signWrongGet().filter((x) => x !== id)); }

const GAMES = [
  { id: 'match', title: 'Levha Eşleştirme', icon: '🧩', desc: 'Levhayı gör, doğru adını 10 turda eşleştir.' },
  { id: 'timed', title: 'Zamanlı Levha Testi', icon: '⏱️', desc: '60 saniyede kaç levha tanıyabildiğini gör.' },
  { id: 'memory', title: 'Hafıza Oyunu', icon: '🧠', desc: 'Levha ve ad kartlarını eşleştir.' },
  { id: 'wrong', title: 'Yanlış Bilinen Levhalar', icon: '🎯', desc: 'Oyunlarda karıştırdığın levhaları tekrar et.' },
];

export function renderGames(params, viewArg) {
  const view = viewArg || $('#view');
  const u = store.getActiveUser();
  const wrong = signWrongGet();
  view.innerHTML = `
    <div class="card">
      <h1>Levha Oyunları</h1>
      <p class="small muted" style="margin-top:4px">Oyunlarda yanlış yaptığın levhalar kaydedilir ve “Yanlış Bilinen Levhalar” modunda tekrar karşına çıkar. Öğrendiğin levha sayısı: ${u.knownSigns.length}/${SIGNS.length}.</p>
    </div>
    <div class="grid g2 section">
      ${GAMES.map((g) => `<a class="card click" href="#/game/${g.id}"><div style="font-size:1.6rem">${g.icon}</div><div class="card-title" style="margin-top:6px">${g.title}</div><div class="small muted">${g.desc}</div>${g.id === 'wrong' ? `<div class="small muted" style="margin-top:4px">Kayıtlı: ${wrong.length} levha</div>` : ''}</a>`).join('')}
    </div>`;
}

export function renderGame(params, viewArg) {
  const view = viewArg || $('#view');
  const kind = params.kind;
  if (!GAMES.find((g) => g.id === kind)) { view.innerHTML = `<div class="empty">Oyun bulunamadı.</div>`; return; }
  let cleanup = null;
  if (kind === 'match') cleanup = gameMatch(view);
  else if (kind === 'timed') cleanup = gameTimed(view);
  else if (kind === 'memory') cleanup = gameMemory(view);
  else cleanup = gameWrong(view);
  return cleanup;
}

function optionsFor(s) {
  const others = shuffle(SIGNS.filter((x) => x.id !== s.id)).slice(0, 3);
  return shuffle([s, ...others]);
}

function gameMatch(view) {
  const u = store.getActiveUser();
  const rounds = shuffle(SIGNS).slice(0, 10);
  let i = 0, score = 0, locked = false;
  function draw() {
    if (i >= rounds.length) {
      view.innerHTML = `<div class="card" style="text-align:center">
        <div style="font-size:2.4rem">${score >= 8 ? '🏆' : '🎮'}</div>
        <h1>Oyun bitti</h1><p style="margin-top:6px">Skorun: <b>${score}/${rounds.length}</b></p>
        <p class="small muted" style="margin-top:4px">Yanlış bilinen levhalar tekrar moduna eklendi.</p>
        <div class="row" style="gap:10px;margin-top:14px"><button class="btn ghost" style="flex:1" id="again">Tekrar oyna</button><a class="btn ghost" style="flex:1" href="#/games">Oyunlar</a></div>
      </div>`;
      $('#again', view).onclick = () => { i = 0; score = 0; locked = false; draw(); };
      return;
    }
    const s = rounds[i];
    const opts = optionsFor(s);
    locked = false;
    view.innerHTML = `
      <div class="game-score"><span class="badge-pill blue">Tur ${i + 1}/${rounds.length}</span><span class="badge-pill green">Skor ${score}</span></div>
      <div class="card" style="text-align:center">
        <div class="sign-xl" style="margin:0 auto 12px;width:150px;height:150px">${signSVG(s, 110)}</div>
        <h2>Bu levhanın adı nedir?</h2>
      </div>
      <div class="section" id="gopts">${opts.map((o) => `<button class="opt" data-id="${o.id}"><span class="k">?</span><span>${esc(o.name)}</span></button>`).join('')}</div>
      <div id="gfb"></div>`;
    $$('#gopts .opt', view).forEach((b) => {
      b.onclick = () => {
        if (locked) return;
        locked = true;
        const ok = b.dataset.id === s.id;
        $$('#gopts .opt', view).forEach((x) => {
          x.disabled = true;
          if (x.dataset.id === s.id) x.classList.add('ok');
          else if (x === b && !ok) x.classList.add('bad');
        });
        if (ok) { score++; signWrongRemove(s.id); }
        else signWrongAdd(s.id);
        $('#gfb', view).innerHTML = `<div class="fb ${ok ? 'ok' : 'bad'}">${ok ? 'Doğru!' : 'Yanlış. Doğru cevap: ' + esc(s.name)}<br><span class="small">${esc(s.meaning)}</span></div><button class="btn block" id="gnext" style="margin-top:10px">Devam et ›</button>`;
        $('#gnext', view).onclick = () => { i++; draw(); };
      };
    });
  }
  draw();
  return null;
}

function gameTimed(view) {
  let score = 0, wrong = 0, left = 60, cur = null, opts = [], locked = false;
  view.innerHTML = `
    <div class="game-score"><span class="badge-pill green">Skor ${score}</span><span class="timer" id="gtimer">⏱ 01:00</span></div>
    <div class="card" style="text-align:center" id="gcard"></div>
    <div class="section" id="gopts"></div>`;
  const next = () => {
    cur = shuffle(SIGNS)[0];
    opts = optionsFor(cur);
    $('#gcard', view).innerHTML = `<div class="sign-xl" style="margin:0 auto 10px;width:140px;height:140px">${signSVG(cur, 100)}</div><h2>Bu levha ne anlama gelir?</h2>`;
    $('#gopts', view).innerHTML = opts.map((o) => `<button class="opt" data-id="${o.id}"><span class="k">?</span><span>${esc(o.meaning)}</span></button>`).join('');
    $$('#gopts .opt', view).forEach((b) => {
      b.onclick = () => {
        if (locked) return;
        locked = true;
        const ok = b.dataset.id === cur.id;
        $$('#gopts .opt', view).forEach((x) => {
          x.disabled = true;
          if (x.dataset.id === cur.id) x.classList.add('ok');
          else if (x === b && !ok) x.classList.add('bad');
        });
        if (ok) { score++; signWrongRemove(cur.id); } else { wrong++; signWrongAdd(cur.id); }
        setTimeout(() => { if (left > 0) { locked = false; next(); } }, ok ? 250 : 650);
        updateScore();
      };
    });
  };
  const updateScore = () => { const el = $('.badge-pill.green', view); if (el) el.textContent = 'Skor ' + score; };
  next();
  const t = setInterval(() => {
    left--;
    const el = $('#gtimer', view);
    if (el) { el.textContent = '⏱ ' + fmtTime(left); el.classList.toggle('low', left <= 10); }
    if (left <= 0) {
      clearInterval(t);
      view.innerHTML = `<div class="card" style="text-align:center">
        <div style="font-size:2.4rem">${score >= 10 ? '🏆' : '⏱️'}</div><h1>Süre doldu!</h1>
        <p style="margin-top:6px">Skorun: <b>${score}</b> doğru · ${wrong} yanlış</p>
        <div class="row" style="gap:10px;margin-top:14px"><button class="btn ghost" style="flex:1" id="again">Tekrar dene</button><a class="btn ghost" style="flex:1" href="#/games">Oyunlar</a></div>
      </div>`;
      $('#again', view).onclick = () => rerender();
    }
  }, 1000);
  return () => clearInterval(t);
}

function gameMemory(view) {
  const picks = shuffle(SIGNS).slice(0, 6);
  const cards = shuffle(picks.flatMap((s) => [{ sid: s.id, type: 'sign' }, { sid: s.id, type: 'name' }]));
  let open = [], matched = new Set(), moves = 0, locked = false;
  const draw = () => {
    view.innerHTML = `
      <div class="game-score"><span class="badge-pill blue">Hamle: ${moves}</span><span class="badge-pill green">Eşleşen: ${matched.size / 2}/6</span></div>
      <div class="mem-grid">${cards.map((c, i) => {
        const s = getSign(c.sid);
        if (matched.has(c.sid)) return `<div class="mem-card done">${c.type === 'sign' ? signSVG(s, 44) : esc(s.name.split(' ')[0])}</div>`;
        const isOpen = open.includes(i);
        if (!isOpen) return `<button class="mem-card back" data-i="${i}">?</button>`;
        return `<div class="mem-card open">${c.type === 'sign' ? signSVG(s, 44) : `<span>${esc(s.name)}</span>`}</div>`;
      }).join('')}</div>
      <p class="small muted" style="margin-top:12px">Aynı levhanın görselini ve adını eşleştir.</p>`;
    $$('.mem-card.back', view).forEach((b) => {
      b.onclick = () => {
        if (locked) return;
        const i = Number(b.dataset.i);
        if (open.includes(i)) return;
        open.push(i);
        if (open.length === 2) {
          moves++;
          const [a, c] = open.map((k) => cards[k]);
          if (a.sid === c.sid && a.type !== c.type) {
            matched.add(a.sid);
            open = [];
            if (matched.size === picks.length) {
              setTimeout(() => {
                view.innerHTML = `<div class="card" style="text-align:center"><div style="font-size:2.4rem">🎉</div><h1>Tebrikler!</h1><p style="margin-top:6px">${moves} hamlede tamamladın.</p><div class="row" style="gap:10px;margin-top:14px"><button class="btn ghost" style="flex:1" id="again">Tekrar oyna</button><a class="btn ghost" style="flex:1" href="#/games">Oyunlar</a></div></div>`;
                $('#again', view).onclick = () => rerender();
              }, 300);
            }
            drawKeepScroll();
          } else {
            locked = true;
            setTimeout(() => { open = []; locked = false; drawKeepScroll(); }, 800);
          }
        } else drawKeepScroll();
      };
    });
  };
  let keepOpen = () => { /* noop */ };
  const drawKeepScroll = () => {
    // tam yeniden çizimde açık kartları koru
    const o = [...open];
    draw();
  };
  keepOpen = () => {};
  draw();
  return null;
}

function gameWrong(view) {
  const wrongSigns = signWrongGet().map(getSign).filter(Boolean);
  if (!wrongSigns.length) {
    view.innerHTML = `<div class="card" style="text-align:center">
      <div style="font-size:2.4rem">🎯</div><h1>Henüz yanlış bilinen levha yok</h1>
      <p class="small muted" style="margin-top:6px">Oyunlarda yanlış yaptığın levhalar burada birikir.</p>
      <a class="btn block" style="margin-top:14px" href="#/game/match">Levha Eşleştirme oyununa başla</a>
    </div>`;
    return null;
  }
  const rounds = wrongSigns.slice(0, 10);
  let i = 0, score = 0;
  function draw() {
    if (i >= rounds.length) {
      view.innerHTML = `<div class="card" style="text-align:center"><div style="font-size:2.4rem">${score === rounds.length ? '🏆' : '📚'}</div><h1>Tur bitti</h1><p style="margin-top:6px">Doğru: <b>${score}/${rounds.length}</b></p><div class="row" style="gap:10px;margin-top:14px"><button class="btn ghost" style="flex:1" id="again">Tekrar</button><a class="btn ghost" style="flex:1" href="#/games">Oyunlar</a></div></div>`;
      $('#again', view).onclick = () => rerender();
      return;
    }
    const s = rounds[i];
    const opts = optionsFor(s);
    let locked = false;
    view.innerHTML = `
      <div class="game-score"><span class="badge-pill amber">Yanlış bilinen ${i + 1}/${rounds.length}</span><span class="badge-pill green">Skor ${score}</span></div>
      <div class="card" style="text-align:center"><div class="sign-xl" style="margin:0 auto 12px;width:150px;height:150px">${signSVG(s, 110)}</div><h2>Bu levhanın anlamı nedir?</h2></div>
      <div class="section" id="gopts">${opts.map((o) => `<button class="opt" data-id="${o.id}"><span class="k">?</span><span>${esc(o.meaning)}</span></button>`).join('')}</div>
      <div id="gfb"></div>`;
    $$('#gopts .opt', view).forEach((b) => {
      b.onclick = () => {
        if (locked) return;
        locked = true;
        const ok = b.dataset.id === s.id;
        $$('#gopts .opt', view).forEach((x) => { x.disabled = true; if (x.dataset.id === s.id) x.classList.add('ok'); else if (x === b && !ok) x.classList.add('bad'); });
        if (ok) { score++; signWrongRemove(s.id); }
        $('#gfb', view).innerHTML = `<div class="fb ${ok ? 'ok' : 'bad'}">${ok ? 'Doğru! Bu levhayı artık biliyorsun.' : 'Doğru cevap: ' + esc(s.name)}<br><span class="small">${esc(s.meaning)}</span></div><button class="btn block" id="gnext" style="margin-top:10px">Devam et ›</button>`;
        $('#gnext', view).onclick = () => { i++; draw(); };
      };
    });
  }
  draw();
  return null;
}

// ---------- DİREKSİYON EĞİTİMİ ----------
export function renderDrivingList(params, viewArg) {
  const view = viewArg || $('#view');
  view.innerHTML = `
    <div class="card" style="border-color:var(--warn)">
      <b>⚠️ Önemli uyarı</b>
      <p class="small muted" style="margin-top:6px">Bu bölüm sürüşe hazırlık için bilgi rehberidir. Gerçek araç eğitiminin ve yetkili sürücü eğitmeni gözetiminin yerini tutmaz. Direksiyon sınavına hazırlıkta mutlaka yetkili bir sürücü kursu ve eğitmeniyle çalış.</p>
    </div>
    <div class="grid section" style="gap:10px">
      ${DRIVING_LESSONS.map((l, i) => `<a class="card click" href="#/driving/${l.id}" style="display:block">
        <div class="row"><div class="li-ico" style="width:40px;height:40px;border-radius:12px;background:var(--card2);display:grid;place-items:center;font-size:1.2rem">${l.icon}</div>
        <div style="flex:1;min-width:0"><b style="font-size:.93rem">${i + 1}. ${esc(l.title)}</b><div class="small muted">${l.steps.length} adım · ${l.mistakes.length} sık hata</div></div><span class="muted">›</span></div>
      </a>`).join('')}
    </div>`;
}

export function renderDrivingDetail(params, viewArg) {
  const view = viewArg || $('#view');
  const l = DRIVING_LESSONS.find((x) => x.id === params.id);
  if (!l) { view.innerHTML = `<div class="empty">Ders bulunamadı.</div>`; return; }
  const idx = DRIVING_LESSONS.indexOf(l);
  const prev = DRIVING_LESSONS[idx - 1];
  const next = DRIVING_LESSONS[idx + 1];
  view.innerHTML = `
    <div class="card">
      <div class="row"><div style="font-size:2rem">${l.icon}</div><div><h1>${esc(l.title)}</h1><div class="muted small">Adım adım uygulama rehberi</div></div></div>
    </div>
    <section class="section">
      <div class="section-head"><h2>Aşamalar</h2></div>
      <div class="card">${l.steps.map((s, i) => `<div class="list-item"><div class="li-ico" style="border-radius:50%;font-weight:800;font-size:.82rem">${i + 1}</div><div class="li-t"><b style="font-weight:600;font-size:.9rem">${esc(s)}</b></div></div>`).join('')}</div>
    </section>
    <section class="section grid" style="gap:10px">
      <div class="info-block" style="border-color:var(--warn)"><h3>Sık yapılan hatalar</h3><ul style="margin:0;padding-left:18px">${l.mistakes.map((m) => `<li style="margin-bottom:5px">${esc(m)}</li>`).join('')}</ul></div>
      <div class="info-block" style="border-color:var(--primary)"><h3>Sınavda dikkat edilecek noktalar</h3><p>${esc(l.tips.join(' '))}</p></div>
    </section>
    <div class="row" style="gap:10px;margin-top:14px">
      ${prev ? `<a class="btn ghost" style="flex:1" href="#/driving/${prev.id}">‹ Önceki</a>` : ''}
      ${next ? `<a class="btn" style="flex:1" href="#/driving/${next.id}">Sonraki ›</a>` : ''}
    </div>`;
}

// ---------- İLK YARDIM EĞİTİMİ ----------
export function renderFirstAidList(params, viewArg) {
  const view = viewArg || $('#view');
  const topics = TOPICS.filter((t) => t.cat === 'firstaid');
  view.innerHTML = `
    <div class="card hero" style="background:linear-gradient(135deg,#b91c1c,#0b1220)">
      <h1>🩹 İlk Yardım Eğitimi</h1>
      <p class="muted small" style="margin-top:4px">Senaryo tabanlı simülasyonlar ve aşamalı konu anlatımları. Acil durumda önce 112’yi ara.</p>
    </div>
    <section class="section">
      <div class="section-head"><h2>Senaryo simülasyonları</h2></div>
      <div class="grid g2">
        ${FIRSTAID_SIMS.map((f) => `<a class="card click" href="#/firstaid/sim/${f.id}"><div style="font-size:1.6rem">${f.icon}</div><div class="card-title" style="margin-top:6px">${esc(f.title)}</div><div class="small muted">${f.steps.length} aşamalı karar</div></a>`).join('')}
      </div>
    </section>
    <section class="section">
      <div class="section-head"><h2>Hızlı bilgiler</h2></div>
      <div class="card">
        <div class="info-block" style="margin-bottom:10px"><h3>Acil numara</h3><p><b>112</b> — Yer, yaralı sayısı ve durumu net anlat.</p></div>
        <div class="info-block" style="margin-bottom:10px"><h3>Temel yaşam desteği (yetişkin)</h3><p>Bilinç ve solunum yoksa 112 ara. 30 kalp masajı (100-120/dk, 5-6 cm) + 2 suni solunum.</p></div>
        <div class="info-block" style="margin-bottom:10px"><h3>Kanama</h3><p>Temiz bezle doğrudan bası. Turnike son çare.</p></div>
        <div class="info-block"><h3>Yanık</h3><p>10-20 dakika soğuk akar su. Macun/yağ sürme.</p></div>
      </div>
    </section>
    <section class="section">
      <div class="section-head"><h2>İlk yardım konuları</h2></div>
      <div class="grid" style="gap:10px">
        ${topics.map((t) => `<a class="card click" href="#/topic/${t.id}" style="display:block"><div class="row"><div class="li-ico" style="width:38px;height:38px;border-radius:12px;background:var(--card2);display:grid;place-items:center">📘</div><div style="flex:1;min-width:0"><b style="font-size:.92rem">${esc(t.title)}</b><div class="small muted">${t.mins} dk</div></div><span class="muted">›</span></div></a>`).join('')}
      </div>
    </section>`;
}

// ---------- MOTOR PARÇALARI ----------
export function renderParts(params, viewArg) {
  const view = viewArg || $('#view');
  let sel = ENGINE_PARTS[0];
  view.innerHTML = `
    <div class="card">
      <h1>⚙️ Motor ve Araç Parçaları</h1>
      <p class="small muted" style="margin-top:4px">Bir parçaya dokun; adını, görevini, çalışma prensibini, arıza belirtilerini ve bakım bilgisini gör.</p>
    </div>
    <div class="engine-map section" id="emap"></div>
    <div class="section" id="etail"></div>
    <div class="row" style="margin-top:12px"><a class="btn ghost block" href="#/dashboard">📟 Gösterge paneli simülasyonuna git</a></div>`;
  const map = $('#emap', view);
  const detail = $('#etail', view);
  const draw = () => {
    map.innerHTML = ENGINE_PARTS.map((p) => `<button class="part-btn ${p.id === sel.id ? 'active' : ''}" data-id="${p.id}">${esc(p.name)}</button>`).join('');
    $$('.part-btn', map).forEach((b) => { b.onclick = () => { sel = ENGINE_PARTS.find((p) => p.id === b.dataset.id); draw(); }; });
    detail.innerHTML = `
      <div class="card">
        <h2>${esc(sel.name)}</h2>
        <div class="info-block" style="margin-top:10px"><h3>Görevi</h3><p>${esc(sel.role)}</p></div>
        <div class="info-block" style="margin-top:10px"><h3>Çalışma prensibi</h3><p>${esc(sel.principle)}</p></div>
        <div class="info-block" style="margin-top:10px;border-color:var(--warn)"><h3>Arıza belirtileri</h3><ul style="margin:0;padding-left:18px">${sel.symptoms.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
        <div class="info-block" style="margin-top:10px;border-color:var(--accent)"><h3>Bakım bilgisi</h3><p>${esc(sel.care)}</p></div>
      </div>`;
  };
  draw();
}

export function renderDashboard(params, viewArg) {
  const view = viewArg || $('#view');
  view.innerHTML = `
    <div class="card">
      <h1>📟 Gösterge Paneli Simülasyonu</h1>
      <p class="small muted" style="margin-top:4px">Bir uyarı lambasına dokun; anlamını ve sürüş sırasında ne yapman gerektiğini öğren.</p>
    </div>
    <div class="dash-cluster section" id="dash"></div>
    <div class="section" id="dinfo"></div>`;
  const dash = $('#dash', view);
  const info = $('#dinfo', view);
  const draw = (sel) => {
    dash.innerHTML = DASH_LIGHTS.map((l) => `<button class="dash-light" data-id="${l.id}" style="${sel && sel.id === l.id ? 'border-color:' + l.color : ''}"><span class="dl-g" style="color:${l.color}">${l.glyph}</span>${esc(l.name)}</button>`).join('');
    $$('.dash-light', dash).forEach((b) => { b.onclick = () => draw(DASH_LIGHTS.find((x) => x.id === b.dataset.id)); });
    info.innerHTML = sel ? `<div class="card">
      <div class="row"><span style="font-size:1.7rem;color:${sel.color}">${sel.glyph}</span><div><h2>${esc(sel.name)}</h2></div></div>
      <div class="info-block" style="margin-top:10px"><h3>Anlamı</h3><p>${esc(sel.meaning)}</p></div>
      <div class="info-block" style="margin-top:10px;border-color:var(--warn)"><h3>Ne yapmalısın?</h3><p>${esc(sel.action)}</p></div>
    </div>` : `<div class="card"><span class="muted small">Yukarıdan bir lamba seç.</span></div>`;
  };
  draw(null);
}
