import { esc, $, go, rerender } from '../util.js';
import * as store from '../store.js';
import { QUESTIONS, CATS, getQuestion } from '../data/questions.js';
import { SIGNS, signSVG } from '../data/signs.js';
import { TOPICS } from '../data/topics.js';
import { QUESTS, BADGES, levelInfo } from '../data/gamification.js';
import { toast } from '../util.js';

function dayIndex(len) {
  const d = new Date();
  return Math.floor((d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % len);
}

export function renderHome() {
  const view = $('#view');
  const u = store.getActiveUser();
  const st = store.computeStats(u);
  const lvl = levelInfo(st.totalSolved);
  const qOfDay = QUESTIONS[dayIndex(QUESTIONS.length)];
  const signOfDay = SIGNS[dayIndex(SIGNS.length)];
  const lastExam = st.exams[0];
  const answered = u.answers[qOfDay.id] && u.answers[qOfDay.id].attempts > 0;

  // akıllı öneri: en zayıf kategori veya yanlış tekrarı
  const weakCat = Object.entries(st.cat).filter(([, v]) => v.solved >= 3).sort((a, b) => (a[1].correct / a[1].solved) - (b[1].correct / b[1].solved))[0];
  let suggest;
  if (st.reviewsDue > 0) suggest = { title: 'Tekrar zamanı gelen yanlışların var', sub: `${st.reviewsDue} soru tekrar bekliyor`, href: '#/wrong', ico: '🔁' };
  else if (weakCat && weakCat[1].correct / weakCat[1].solved < 0.8) suggest = { title: `${CATS[weakCat[0]].name} konusunda zayıfsın`, sub: 'Bu kategoriye ağırlık ver', href: '#/education/cat/' + weakCat[0], ico: '🎯' };
  else if (u.activeExam) suggest = { title: 'Devam eden sınavın var', sub: 'Kaldığın yerden devam et', href: '#/exam/run', ico: '⏯️' };
  else suggest = { title: 'Günlük hedefine devam et', sub: `${st.daily.solved}/${u.dailyGoal} soru çözüldü`, href: '#/bank', ico: '🚀' };

  const questHtml = QUESTS.map((q) => {
    const cur = Math.min(q.target, st.daily[q.metric] || 0);
    const done = cur >= q.target;
    return `<div class="row" style="margin-bottom:10px">
      <div class="li-ico" style="width:34px;height:34px;border-radius:10px;background:var(--card2);display:grid;place-items:center">${q.icon}</div>
      <div style="flex:1;min-width:0">
        <div class="row between" style="margin-bottom:4px"><span class="small" style="font-weight:600">${esc(q.title)}</span><span class="small muted">${cur}/${q.target} ${done ? '✅' : ''}</span></div>
        <div class="progress ${done ? 'green' : ''}"><span style="width:${(cur / q.target) * 100}%"></span></div>
      </div>
    </div>`;
  }).join('');

  view.innerHTML = `
    <section class="card hero">
      <div class="row">
        <div class="avatar">${esc(u.avatar)}</div>
        <div style="flex:1;min-width:0">
          <div class="row between"><b style="font-size:1.08rem">Merhaba, ${esc(u.name)}</b><span class="badge-pill" style="background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.2);color:#fff">Sv. ${lvl.level} · ${lvl.name}</span></div>
          <div class="muted small" style="margin-top:2px">${u.licenseTarget} sınıfı ehliyet hedefi · Sınava ${st.daysLeft !== null && st.daysLeft >= 0 ? st.daysLeft + ' gün' : 'tarih geçmiş'}</div>
        </div>
      </div>
      <div class="row" style="margin-top:14px;gap:16px">
        <div class="ring" style="--p:${st.readiness}"><div>${st.readiness}%<small>Hazırlık</small></div></div>
        <div style="flex:1;min-width:0">
          <div class="row between small" style="margin-bottom:6px"><span>Günlük hedef</span><span>${st.daily.solved} / ${u.dailyGoal} soru</span></div>
          <div class="progress green" style="margin-bottom:12px"><span style="width:${st.dailyPct}%"></span></div>
          <div class="row between small" style="margin-bottom:6px"><span>Günlük başarı</span><span>%${st.daily.solved ? Math.round((st.daily.correct / st.daily.solved) * 100) : 0}</span></div>
          <div class="progress" style="background:rgba(255,255,255,.18)"><span style="width:${st.daily.solved ? Math.round((st.daily.correct / st.daily.solved) * 100) : 0}%;background:linear-gradient(90deg,#22c55e,#a3e635)"></span></div>
        </div>
      </div>
    </section>

    <div class="grid g2 section">
      <div class="stat-tile"><div class="v">${st.totalSolved}</div><div class="l">Toplam çözülen soru</div></div>
      <div class="stat-tile"><div class="v">${st.daysLeft !== null ? Math.max(0, st.daysLeft) : '—'}</div><div class="l">Sınava kalan gün</div></div>
      <div class="stat-tile"><div class="v">${lastExam ? lastExam.score : '—'}</div><div class="l">Son sınav sonucu${lastExam ? (lastExam.passed ? ' · Başarılı' : ' · Başarısız') : ''}</div></div>
      <div class="stat-tile"><div class="v">${st.streak}🔥</div><div class="l">Günlük çalışma serisi</div></div>
    </div>

    ${u.activeExam ? `<div class="card click section" style="border-color:var(--warn)" onclick="location.hash='#/exam/run'"><div class="row"><span style="font-size:1.5rem">⏸️</span><div style="flex:1"><b>Devam eden sınav</b><div class="small muted">${esc(u.activeExam.title || 'Sınav')} · ${Object.values(u.activeExam.answers || {}).filter((x) => x !== null && x !== undefined).length}/${u.activeExam.qids.length} cevaplandı</div></div><span class="btn sm">Devam et</span></div></div>` : ''}

    <section class="section">
      <div class="section-head"><h2>Çalışmaya devam et</h2></div>
      <div class="card click" onclick="location.hash='${suggest.href}'">
        <div class="row"><span style="font-size:1.5rem">${suggest.ico}</span><div style="flex:1"><b>${esc(suggest.title)}</b><div class="small muted">${esc(suggest.sub)}</div></div><span class="muted">›</span></div>
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Günün sorusu</h2><a class="link" href="#/bank">Soru bankası ›</a></div>
      <div class="card" id="dailyQ">
        <div class="qmeta"><span class="badge-pill blue">${CATS[qOfDay.cat].name}</span><span class="badge-pill">${esc(qOfDay.topicName)}</span></div>
        <div class="qtext">${esc(qOfDay.text)}</div>
        <div id="dqOpts">${qOfDay.o.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${'ABCD'[i]}</span><span>${esc(o)}</span></button>`).join('')}</div>
        <div id="dqFb"></div>
        ${answered ? '<div class="small muted" style="margin-top:8px">Bu soruyu daha önce çözdün; tekrar çözerek pekiştirebilirsin.</div>' : ''}
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Günün trafik levhası</h2><a class="link" href="#/signs">Tüm levhalar ›</a></div>
      <div class="card click" onclick="location.hash='#/sign/${signOfDay.id}'">
        <div class="row">
          <div class="sign-xl" style="padding:8px">${signSVG(signOfDay, 68)}</div>
          <div style="flex:1;min-width:0"><b>${esc(signOfDay.name)}</b><div class="small muted" style="margin-top:3px">${esc(signOfDay.meaning)}</div><div class="small" style="color:var(--primary);margin-top:5px">Detayı gör ve öğren ›</div></div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Hızlı erişim</h2></div>
      <div class="grid g2">
        ${quick('#/education', '📚', 'Konu anlatımları', `${TOPICS.length} konu`)}
        ${quick('#/exams', '📝', 'Sınav merkezi', 'Deneme ve arşiv')}
        ${quick('#/bank', '🗂️', 'Soru bankası', `${QUESTIONS.length} soru`)}
        ${quick('#/signs', '🚸', 'Trafik levhaları', `${SIGNS.length} işaret`)}
        ${quick('#/sim', '🚦', 'Trafik simülatörü', 'Kavşak senaryoları')}
        ${quick('#/firstaid', '🩹', 'İlk yardım eğitimi', 'Senaryolu anlatım')}
        ${quick('#/driving', '🛞', 'Direksiyon eğitimi', 'Uygulamalı rehber')}
        ${quick('#/stats', '📊', 'Başarı istatistikleri', 'Gelişim grafikleri')}
        ${quick('#/parts', '⚙️', 'Motor ve araç parçaları', 'Etkileşimli')}
        ${quick('#/assistant', '🤖', 'Eğitim asistanı', 'Çevrimdışı destek')}
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Günlük görevler</h2><a class="link" href="#/profile">Rozetler ›</a></div>
      <div class="card">${questHtml}</div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Son denemeler</h2><a class="link" href="#/exams">Tümü ›</a></div>
      ${st.exams.length ? `<div class="card">${st.exams.slice(0, 3).map((e) => `<div class="list-item"><div class="li-ico">${e.passed ? '🏆' : '📄'}</div><div class="li-t"><b>${esc(e.title)}</b><span>${esc(e.date)} · ${e.correct}/${e.total} doğru · ${Math.floor(e.durationSec / 60)} dk</span></div><span class="badge-pill ${e.passed ? 'green' : 'red'}">${e.score}</span></div>`).join('')}</div>` : `<div class="card"><div class="empty" style="padding:18px"><div class="e-ico">📝</div><p>Henüz deneme sınavı yapmadın.</p><br><a class="btn sm" href="#/exams">Sınav merkezine git</a></div></div>`}
    </section>
  `;

  // günün sorusu etkileşimi
  const card = $('#dailyQ', view);
  card.querySelectorAll('.opt').forEach((btn) => {
    btn.onclick = () => {
      const i = Number(btn.dataset.i);
      const ok = i === qOfDay.a;
      card.querySelectorAll('.opt').forEach((b) => { b.disabled = true; b.classList.remove('sel'); });
      card.querySelectorAll('.opt')[qOfDay.a].classList.add('ok');
      if (!ok) btn.classList.add('bad');
      $('#dqFb', card).innerHTML = `<div class="explain ${ok ? 'ok' : 'bad'}"><b>${ok ? 'Doğru! ' : 'Yanlış. Doğru cevap: ' + 'ABCD'[qOfDay.a] + ') ' + esc(qOfDay.o[qOfDay.a]) + '. '}</b>${esc(qOfDay.ex)}</div>`;
      const newly = store.recordAnswer(qOfDay.id, ok, 20);
      if (newly && newly.length) toast('Yeni rozet: ' + newly.map((b) => b.title).join(', '));
    };
  });
}

function quick(href, ico, title, sub) {
  return `<a class="card click" href="${href}"><div style="font-size:1.5rem">${ico}</div><div class="card-title" style="margin-top:8px">${esc(title)}</div><div class="small muted">${esc(sub)}</div></a>`;
}
