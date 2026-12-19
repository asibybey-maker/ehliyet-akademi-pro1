import { esc, $, $$, go, toast, rerender } from '../util.js';
import * as store from '../store.js';
import { SIM_SCENARIOS } from '../data/sim.js';
import { FIRSTAID_SIMS } from '../data/firstaid.js';

export function renderSimHub(params, viewArg) {
  const view = viewArg || $('#view');
  const u = store.getActiveUser();
  const done = u.simDone || [];
  view.innerHTML = `
    <div class="card hero" style="background:linear-gradient(135deg,#0f766e,#0b1220)">
      <h1>🚦 Trafik Simülatörü</h1>
      <p class="muted small" style="margin-top:4px">Kavşak, yaya, acil araç ve şerit senaryolarında doğru kararı seç. Her seçim için trafik kuralına dayalı açıklama alırsın.</p>
      <div class="row between small" style="margin-top:12px"><span>Tamamlanan senaryo</span><span>${done.length}/${SIM_SCENARIOS.length}</span></div>
      <div class="progress green" style="background:rgba(255,255,255,.18)"><span style="width:${Math.round((done.length / SIM_SCENARIOS.length) * 100)}%"></span></div>
    </div>
    <section class="section">
      <a class="card click tg-entry" href="#/sim/trafik-oyunu">
        <div class="row">
          <span style="font-size:2rem">🚗</span>
          <div style="flex:1;min-width:0">
            <b>Canvas Trafik Oyunu</b>
            <div class="small muted">3 şerit · trafik ışığı · yaya geçidi · hız sınırı · anlık ceza ve “Neden hatalı?” açıklaması</div>
          </div>
          <span class="btn sm">Oyna</span>
        </div>
      </a>
    </section>
    <div class="grid g2 section">
      ${SIM_SCENARIOS.map((s, i) => `<a class="card click" href="#/sim/${s.id}">
        <div class="row between"><span class="badge-pill">${i + 1}</span>${done.includes(s.id) ? '<span class="badge-pill green">✓ Tamamlandı</span>' : ''}</div>
        <div class="card-title" style="margin-top:8px">${esc(s.title)}</div>
        <div class="small muted" style="margin-top:2px">${esc(s.desc)}</div>
      </a>`).join('')}
    </div>
    <section class="section">
      <div class="section-head"><h2>Diğer simülasyonlar</h2></div>
      <div class="card">
        <a class="list-item" href="#/firstaid"><div class="li-ico">🩹</div><div class="li-t"><b>İlk Yardım Simülasyonu</b><span>Kaza yerinde aşamalı kararlar</span></div><span class="muted">›</span></a>
        <a class="list-item" href="#/dashboard"><div class="li-ico">📟</div><div class="li-t"><b>Gösterge Paneli Simülasyonu</b><span>Arıza lambalarını öğren</span></div><span class="muted">›</span></a>
        <a class="list-item" href="#/parts"><div class="li-ico">⚙️</div><div class="li-t"><b>Motor Parçaları</b><span>Etkileşimli parça tanıma</span></div><span class="muted">›</span></a>
      </div>
    </section>`;
}

// ---------- 2D SAHNE ÇİZİMİ ----------
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function car(ctx, x, y, w, h, color, label, vertical = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  roundRect(ctx, -w / 2 + 3, -h / 2 + 4, w, h, 7); ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, -w / 2, -h / 2, w, h, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.28)';
  if (vertical) roundRect(ctx, -w / 2 + 5, -h / 2 + 8, w - 10, h * 0.26, 4);
  else roundRect(ctx, -w / 2 + 8, -h / 2 + 5, w * 0.26, h - 10, 4);
  ctx.fill();
  if (label) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 2);
  }
  ctx.restore();
}

function roadBase(ctx, W, H) {
  ctx.fillStyle = '#16251c';
  ctx.fillRect(0, 0, W, H);
  // çim dokusu noktaları
  ctx.fillStyle = 'rgba(255,255,255,.03)';
  for (let i = 0; i < 40; i++) ctx.fillRect((i * 97) % W, (i * 53) % H, 3, 3);
}

function hRoad(ctx, W, y, h) {
  ctx.fillStyle = '#3b4352';
  ctx.fillRect(0, y, W, h);
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 12]);
  ctx.beginPath(); ctx.moveTo(0, y + h / 2); ctx.lineTo(W, y + h / 2); ctx.stroke();
  ctx.setLineDash([]);
}
function vRoad(ctx, x, w, H) {
  ctx.fillStyle = '#3b4352';
  ctx.fillRect(x, 0, w, H);
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 12]);
  ctx.beginPath(); ctx.moveTo(x + w / 2, 0); ctx.lineTo(x + w / 2, H); ctx.stroke();
  ctx.setLineDash([]);
}
function cross(ctx, W, H) {
  hRoad(ctx, W, H / 2 - 48, 96);
  vRoad(ctx, W / 2 - 48, 96, H);
}
function zebra(ctx, x, y, w, h, horizontal = true) {
  ctx.fillStyle = '#e5e7eb';
  if (horizontal) {
    for (let i = 0; i < 8; i++) ctx.fillRect(x + i * (w / 8) + 3, y, w / 16, h);
  } else {
    for (let i = 0; i < 8; i++) ctx.fillRect(x, y + i * (h / 8) + 3, w, h / 16);
  }
}
function person(ctx, x, y, color = '#fbbf24') {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y - 9, 6, 0, Math.PI * 2); ctx.fill();
  roundRect(ctx, x - 5, y - 2, 10, 16, 4); ctx.fill();
  ctx.fillRect(x - 5, y + 12, 4, 9); ctx.fillRect(x + 1, y + 12, 4, 9);
}
function trafficLight(ctx, x, y, on = 'red') {
  ctx.fillStyle = '#0f172a';
  roundRect(ctx, x - 13, y - 42, 26, 66, 7); ctx.fill();
  const cols = [['red', '#ef4444', 0], ['yellow', '#facc15', 1], ['green', '#22c55e', 2]];
  cols.forEach(([k, c, i]) => {
    ctx.beginPath(); ctx.arc(x, y - 28 + i * 20, 7, 0, Math.PI * 2);
    ctx.fillStyle = on === k ? c : '#334155'; ctx.fill();
  });
  ctx.fillStyle = '#0f172a'; ctx.fillRect(x - 3, y + 22, 6, 46);
}

function drawScene(canvas, kind, key) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = 640, H = 360;
  canvas.width = W * dpr; canvas.height = H * dpr;
  canvas.style.aspectRatio = '16 / 9';
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  roadBase(ctx, W, H);

  if (kind === 'right') {
    cross(ctx, W, H);
    car(ctx, W / 2 - 24, H - 60, 36, 62, '#3b82f6', 'SEN');
    car(ctx, W - 70, H / 2 - 24, 62, 36, '#ef4444', 'A', false);
    ctx.fillStyle = 'rgba(239,68,68,.25)';
    ctx.beginPath(); ctx.arc(W - 70, H / 2, 46, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'roundabout') {
    ctx.fillStyle = '#3b4352';
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 118, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 64, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16251c';
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 52, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.setLineDash([12, 10]);
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 91, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    vRoad(ctx, W / 2 - 44, 88, H);
    hRoad(ctx, W, 0, 0);
    ctx.fillStyle = '#16251c'; ctx.fillRect(0, H / 2 - 40, W / 2 - 70, 80); ctx.fillRect(W / 2 + 70, H / 2 - 40, W / 2 - 70, 80);
    car(ctx, W / 2 + 24, H - 64, 36, 60, '#3b82f6', 'SEN');
    car(ctx, W / 2 + 4, H / 2 + 78, 38, 58, '#ef4444', 'A');
  } else if (kind === 'light') {
    cross(ctx, W, H);
    zebra(ctx, W / 2 - 54, H / 2 - 78, 108, 22, true);
    trafficLight(ctx, W / 2 + 72, H / 2 - 66, key === 'q2' ? 'green' : 'red');
    car(ctx, W / 2 - 24, H - 58, 36, 60, '#3b82f6', 'SEN');
    car(ctx, W / 2 + 20, H / 2 - 70, 30, 48, '#f59e0b', '');
    car(ctx, W / 2 - 84, H / 2 + 6, 46, 30, '#a855f7', '', false);
  } else if (kind === 'pedestrian') {
    hRoad(ctx, W, H / 2 - 60, 120);
    zebra(ctx, W / 2 - 40, H / 2 - 60, 80, 120, false);
    ctx.fillStyle = '#9ca3af'; roundRect(ctx, W / 2 + 60, H / 2 + 72, 70, 14, 4); ctx.fill();
    person(ctx, W / 2 + 66, H / 2 + 52);
    car(ctx, W / 2 - 110, H / 2 + 10, 40, 66, '#3b82f6', 'SEN', false);
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'left';
    ctx.fillText('Yaya geçmek üzere', W / 2 - 150, H / 2 + 100);
  } else if (kind === 'school') {
    hRoad(ctx, W, H / 2 - 55, 110);
    zebra(ctx, W / 2 - 46, H / 2 - 55, 92, 110, false);
    ctx.fillStyle = '#334155'; roundRect(ctx, W / 2 + 80, H / 2 + 74, 140, 62, 6); ctx.fill();
    ctx.fillStyle = '#fde68a'; ctx.fillRect(W / 2 + 110, H / 2 + 88, 22, 22); ctx.fillRect(W / 2 + 150, H / 2 + 88, 22, 22);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(W / 2 + 130, H / 2 + 72, 42, 8);
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('OKUL', W / 2 + 150, H / 2 + 128);
    person(ctx, W / 2 + 54, H / 2 + 58, '#f59e0b');
    person(ctx, W / 2 + 70, H / 2 + 66, '#fbbf24');
    car(ctx, W / 2 - 130, H / 2 + 4, 40, 64, '#3b82f6', 'SEN', false);
  } else if (kind === 'emergency') {
    hRoad(ctx, W, H / 2 - 75, 150);
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W / 2, H / 2 - 75); ctx.lineTo(W / 2, H / 2 + 75); ctx.stroke();
    car(ctx, 200, H / 2 - 38, 40, 70, '#3b82f6', 'SEN', false);
    ctx.fillStyle = '#f8fafc'; roundRect(ctx, 76, H / 2 + 12, 74, 32, 8); ctx.fill();
    ctx.fillStyle = '#ef4444'; ctx.fillRect(92, H / 2 + 6, 12, 8); ctx.fillRect(120, H / 2 + 6, 12, 8);
    ctx.fillStyle = '#ef4444'; ctx.font = 'bold 16px system-ui'; ctx.textAlign = 'center'; ctx.fillText('+', 113, H / 2 + 34);
    ctx.strokeStyle = 'rgba(239,68,68,.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(113, H / 2 + 4, 24, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    car(ctx, 330, H / 2 - 34, 38, 66, '#94a3b8', '', false);
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'left';
    ctx.fillText('Ambulans sirenle yaklaşıyor', 30, 34);
  } else if (kind === 'lane') {
    // 3 şeritli yol
    ctx.fillStyle = '#3b4352'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.setLineDash([22, 18]);
    [120, 180, 240].forEach((y) => { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); });
    ctx.setLineDash([]);
    car(ctx, 210, 150, 68, 38, '#3b82f6', 'SEN');
    car(ctx, 300, 210, 68, 38, '#ef4444', 'B');
    car(ctx, 440, 90, 68, 38, '#f59e0b', 'C');
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(250, 172); ctx.quadraticCurveTo(285, 175, 285, 196); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(285, 196); ctx.lineTo(276, 188); ctx.moveTo(285, 196); ctx.lineTo(276, 200); ctx.stroke();
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'left';
    ctx.fillText('Şerit değiştirmek istiyorsun', 20, 34);
  } else if (kind === 'overtake') {
    // iki yönlü yol, devamlı sarı çizgi
    ctx.fillStyle = '#3b4352'; ctx.fillRect(0, H / 2 - 88, W, 176);
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
    ctx.fillStyle = '#16251c';
    ctx.beginPath(); ctx.moveTo(0, H / 2 - 88); ctx.quadraticCurveTo(W / 2, H / 2 - 190, W, H / 2 - 88); ctx.fill();
    ctx.beginPath(); ctx.moveTo(W / 2, H / 2 - 70); ctx.quadraticCurveTo(W / 2 + 40, H / 2 - 115, W / 2 + 90, H / 2 - 70); ctx.fill();
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('▲ tepe üstü', W / 2 + 20, H / 2 - 82);
    car(ctx, 160, H / 2 + 42, 66, 38, '#3b82f6', 'SEN');
    car(ctx, 300, H / 2 + 42, 66, 38, '#94a3b8', 'ÖN');
    car(ctx, 500, H / 2 - 42, 66, 38, '#ef4444', 'A');
  } else if (kind === 'rail') {
    hRoad(ctx, W, H / 2 - 55, 110);
    ctx.fillStyle = '#1f2937'; ctx.fillRect(W / 2 - 32, 0, 64, H);
    ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = 5;
    [W / 2 - 16, W / 2 + 16].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); });
    ctx.strokeStyle = '#6b7280'; ctx.lineWidth = 4;
    for (let y = 14; y < H; y += 26) { ctx.beginPath(); ctx.moveTo(W / 2 - 30, y); ctx.lineTo(W / 2 + 30, y); ctx.stroke(); }
    trafficLight(ctx, W / 2 + 52, H / 2 - 76, 'red');
    car(ctx, W / 2 - 150, H / 2 - 18, 40, 64, '#3b82f6', 'SEN', false);
  } else if (kind === 'narrow') {
    hRoad(ctx, W, H / 2 - 55, 110);
    for (let i = 0; i < 5; i++) {
      const x = 190 + i * 60;
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.moveTo(x, H / 2 - 46); ctx.lineTo(x + 16, H / 2 - 46); ctx.lineTo(x + 8, H / 2 - 72); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e5e7eb'; ctx.fillRect(x + 3, H / 2 - 62, 10, 7);
    }
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('YOL ÇALIŞMASI', 330, H / 2 + 84);
    car(ctx, 110, H / 2 + 62, 66, 36, '#3b82f6', 'SEN');
    car(ctx, 540, H / 2 - 62, 66, 36, '#ef4444', 'A');
  }
}

export function renderSimPlayer(params, viewArg) {
  const view = viewArg || $('#view');
  const sc = SIM_SCENARIOS.find((x) => x.id === params.id);
  if (!sc) { view.innerHTML = `<div class="empty">Senaryo bulunamadı.</div>`; return; }
  const u = store.getActiveUser();
  let step = 0;
  let mistakes = 0;

  function draw() {
    if (step >= sc.steps.length) {
      const done = new Set(u.simDone || []); done.add(sc.id);
      store.saveSimProgress({ simDone: [...done] });
      view.innerHTML = `
        <div class="card" style="text-align:center">
          <div style="font-size:2.6rem">${mistakes === 0 ? '🏆' : '✅'}</div>
          <h1>Senaryo tamamlandı</h1>
          <p style="margin-top:6px">${esc(sc.title)}</p>
          <p class="small muted" style="margin-top:4px">${mistakes === 0 ? 'Hiç hata yapmadan tamamladın.' : `${mistakes} hatalı deneme yaptın; açıklamaları gözden geçirmeyi unutma.`}</p>
          <div class="row" style="gap:10px;margin-top:14px">
            <button class="btn ghost" style="flex:1" id="again">Tekrar dene</button>
            <a class="btn" style="flex:1" href="#/sim">Diğer senaryolar</a>
          </div>
        </div>`;
      $('#again', view).onclick = () => { step = 0; mistakes = 0; draw(); };
      return;
    }
    const s = sc.steps[step];
    const key = 'q' + (step + 1);
    view.innerHTML = `
      <div class="row between" style="margin-bottom:10px">
        <span class="badge-pill blue">${esc(sc.title)}</span>
        <div class="steps-dots">${sc.steps.map((_, i) => `<i class="${i === step ? 'on' : i < step ? 'done' : ''}"></i>`).join('')}</div>
      </div>
      <div class="scene-wrap"><canvas id="scene" aria-label="Trafik sahnesi"></canvas><div class="scene-cap">${esc(sc.desc)}</div></div>
      <div class="card" style="margin-top:12px">
        <div class="qtext">${esc(s.q)}</div>
        <div id="sopts">${s.options.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${'ABCD'[i]}</span><span>${esc(o.t)}</span></button>`).join('')}</div>
        <div id="sfb"></div>
      </div>`;
    drawScene($('#scene', view), sc.scene, key);
    $$('#sopts .opt', view).forEach((b) => {
      b.onclick = () => {
        const o = s.options[Number(b.dataset.i)];
        if (!o.ok) {
          mistakes++;
          b.classList.add('bad');
          b.disabled = true;
          $('#sfb', view).innerHTML = `<div class="fb bad">${esc(o.fb)}</div>`;
        } else {
          b.classList.add('ok');
          $$('#sopts .opt', view).forEach((x) => { x.disabled = true; });
          $('#sfb', view).innerHTML = `<div class="fb ok"><b>Doğru davranış.</b> ${esc(o.fb)}</div><button class="btn block" id="snext" style="margin-top:10px">${step + 1 < sc.steps.length ? 'Sonraki aşama ›' : 'Senaryoyu bitir ›'}</button>`;
          $('#snext', view).onclick = () => { step++; draw(); };
        }
      };
    });
  }
  draw();
}

// ---------- İLK YARDIM SİMÜLASYONU ----------
export function renderFirstAidSim(params, viewArg) {
  const view = viewArg || $('#view');
  const sc = FIRSTAID_SIMS.find((x) => x.id === params.id);
  if (!sc) { view.innerHTML = `<div class="empty">Senaryo bulunamadı.</div>`; return; }
  let step = 0, mistakes = 0;
  const u = store.getActiveUser();

  function draw() {
    if (step >= sc.steps.length) {
      const done = new Set(u.faSimDone || []); done.add(sc.id);
      store.saveSimProgress({ faSimDone: [...done] });
      view.innerHTML = `
        <div class="card" style="text-align:center">
          <div style="font-size:2.6rem">${mistakes === 0 ? '🏆' : '✅'}</div>
          <h1>Simülasyon tamamlandı</h1>
          <p style="margin-top:6px">${esc(sc.title)}</p>
          <p class="small muted" style="margin-top:4px">${mistakes === 0 ? 'Tüm aşamaları doğru tamamladın.' : `${mistakes} hatalı deneme yaptın. Açıklamaları tekrar oku.`}</p>
          <div class="row" style="gap:10px;margin-top:14px">
            <button class="btn ghost" style="flex:1" id="again">Tekrar dene</button>
            <a class="btn" style="flex:1" href="#/firstaid">İlk yardım bölümü</a>
          </div>
        </div>`;
      $('#again', view).onclick = () => { step = 0; mistakes = 0; draw(); };
      return;
    }
    const s = sc.steps[step];
    view.innerHTML = `
      <div class="row between" style="margin-bottom:10px">
        <span class="badge-pill red">${sc.icon} ${esc(sc.title)}</span>
        <div class="steps-dots">${sc.steps.map((_, i) => `<i class="${i === step ? 'on' : i < step ? 'done' : ''}"></i>`).join('')}</div>
      </div>
      <div class="card hero" style="background:linear-gradient(135deg,#991b1b,#0b1220);text-align:center;padding:20px 14px">
        <div style="font-size:2rem">${step === 0 ? '🚨' : step === 1 ? '🧑‍🦱' : step === 2 ? '🫁' : '🚑'}</div>
        <div class="small" style="margin-top:6px;opacity:.9">Aşama ${step + 1}/${sc.steps.length}</div>
      </div>
      <div class="card" style="margin-top:12px">
        <div class="qtext">${esc(s.q)}</div>
        <div id="fopts">${s.options.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${'ABCD'[i]}</span><span>${esc(o.t)}</span></button>`).join('')}</div>
        <div id="ffb"></div>
      </div>`;
    $$('#fopts .opt', view).forEach((b) => {
      b.onclick = () => {
        const o = s.options[Number(b.dataset.i)];
        if (!o.ok) {
          mistakes++;
          b.classList.add('bad');
          b.disabled = true;
          $('#ffb', view).innerHTML = `<div class="fb bad">${esc(o.fb)}</div>`;
        } else {
          b.classList.add('ok');
          $$('#fopts .opt', view).forEach((x) => { x.disabled = true; });
          $('#ffb', view).innerHTML = `<div class="fb ok"><b>Doğru.</b> ${esc(o.fb)}</div><button class="btn block" id="fnext" style="margin-top:10px">${step + 1 < sc.steps.length ? 'Sonraki aşama ›' : 'Simülasyonu bitir ›'}</button>`;
          $('#fnext', view).onclick = () => { step++; draw(); };
        }
      };
    });
  }
  draw();
}
