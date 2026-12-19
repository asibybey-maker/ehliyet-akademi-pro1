// Simülasyon sekmesi: Canvas Trafik Oyunu (#/sim/trafik-oyunu)
// 3 şerit, gaz/fren/şerit, trafik ışığı, yaya geçidi, hız sınırı levhası, ceza + açıklama.
import { $, esc } from '../util.js';
import * as store from '../store.js';

const W = 360;
const H = 520;
const ROAD_X = 40;
const ROAD_W = 280;
const LANE_W = ROAD_W / 3;
const LANE_X = [ROAD_X + LANE_W * 0.5, ROAD_X + LANE_W * 1.5, ROAD_X + LANE_W * 2.5];
const PY = H - 86;
const PX_PER_M = 10;
const LS_HIGH = 'ea_traffic_highscore';
const LS_HELP = 'ea_traffic_seen_help';

const CAR_COLORS = ['#ef4444', '#f59e0b', '#a855f7', '#14b8a6', '#f472b6', '#eab308', '#64748b'];

const EXPLAIN = {
  red: 'Kırmızı ışıkta durmak zorunludur. Sarı ışıkta güvenle duramıyorsan yavaşlayıp durmaya hazırlanmalısın; kırmızıda geçmek kavşak kazalarının en büyük nedenidir.',
  ped: 'Yaya geçidinde yayaya yol vermek zorunludur. Işık kırmızıyken yaya geçidine yaklaşırken stop çizgisinde durup yayanın geçmesini beklemelisin.',
  speed: 'Hız sınırı levhasındaki değer aşılmamalıdır. Yüksek hız fren mesafesini uzatır, görüş alanını daraltır ve kaza şiddetini artırır. Levhayı görünce gazdan çekip yavaşla.',
  crash: 'Öndeki araçla çarpıştın. Normal havada en az 2 saniyelik takip mesafesi bırak, şerit değiştirmeden önce ayna ve sinyal kontrolü yap; ani manevra yerine hızını düşür.',
};

function getHigh() { try { return Number(localStorage.getItem(LS_HIGH) || 0) || 0; } catch { return 0; } }
function setHigh(v) { try { localStorage.setItem(LS_HIGH, String(v)); } catch { /* dolu */ } }

export function renderTrafficGame(params, viewArg) {
  const view = viewArg || $('#view');
  let high = getHigh();

  view.innerHTML = `
    <div class="card tg-hero">
      <div class="row between">
        <div><h1>🚗 Trafik Oyunu</h1><div class="small muted">3 şerit · ışık · yaya geçidi · hız sınırı</div></div>
        <div class="row" style="gap:6px"><span class="badge-pill amber" id="tgHigh">🏆 ${high}</span><button type="button" class="btn sm ghost" id="tgPauseBtn" aria-label="Duraklat">⏸</button></div>
      </div>
      <div class="tg-hud">
        <div class="tg-stat"><span>Puan</span><b id="tgScore">0</b></div>
        <div class="tg-stat"><span>Can</span><b id="tgLives">❤️❤️❤️</b></div>
        <div class="tg-stat"><span>Seviye</span><b id="tgLevel">1</b></div>
        <div class="tg-stat"><span>Hız</span><b id="tgSpeed">0 km/s</b></div>
        <div class="tg-stat"><span>Sınır</span><b id="tgLimit">50</b></div>
      </div>
    </div>
    <div class="tg-wrap section">
      <div class="tg-stage">
        <canvas id="tgCanvas" width="${W}" height="${H}" aria-label="Trafik oyunu alanı"></canvas>
        <div class="tg-overlay" id="tgOverlay"></div>
      </div>
      <div class="tg-controls">
        <button type="button" class="tg-btn" id="tgLeft" aria-label="Sola şeride geç">◀</button>
        <button type="button" class="tg-btn tg-gas" id="tgGas" aria-label="Gaz ver">▲ GAZ</button>
        <button type="button" class="tg-btn tg-brake" id="tgBrake" aria-label="Fren yap">▼ FREN</button>
        <button type="button" class="tg-btn" id="tgRight" aria-label="Sağa şeride geç">▶</button>
      </div>
      <p class="small muted" style="margin-top:8px">Dokunmatik: butonlar veya oyun alanında parmağını sağa/sola kaydır. Klavye: ← → şerit, ↑ gaz, ↓ fren, P duraklat.</p>
    </div>
    <div class="fb ${'tg-fb'}" id="tgFb" style="margin-top:10px"><b>İpucu:</b> Kırmızı ışıkta stop çizgisinde dur, yeşilde geç. Hız sınırı levhasına dikkat et.</div>`;

  const canvas = $('#tgCanvas', view);
  const ctx = canvas.getContext('2d');
  const overlay = $('#tgOverlay', view);
  const fb = $('#tgFb', view);

  const S = {
    running: false, over: false, paused: false, t: 0,
    speed: 0, limit: 50, lane: 1, px: LANE_X[1], score: 0, lives: 3, distance: 0,
    objects: [], spawnAt: 0, lightAt: 0, limitAt: 0, nextLimitIdx: 0,
    overspeedT: 0, overspeedPenalized: false, invincible: 0,
    gas: false, brake: false, lastT: 0, raf: 0, best: high,
  };
  const LIMITS = [50, 70, 90, 110, 70, 50];
  let cleanupFns = [];

  function reset() {
    Object.assign(S, {
      running: true, over: false, paused: false, t: 0,
      speed: 0, limit: 50, lane: 1, px: LANE_X[1], score: 0, lives: 3, distance: 0,
      objects: [], spawnAt: 3, lightAt: 1.6, limitAt: 4.5, nextLimitIdx: 0,
      overspeedT: 0, overspeedPenalized: false, invincible: 0, gas: false, brake: false, lastT: 0,
    });
    fb.className = 'fb tg-fb';
    fb.innerHTML = '<b>İpucu:</b> Kırmızı ışıkta stop çizgisinde dur, yeşilde geç. Hız sınırı levhasına dikkat et.';
    overlay.innerHTML = '';
    overlay.classList.remove('show');
    updateHud();
  }

  function updateHud() {
    const sc = $('#tgScore', view); if (sc) sc.textContent = Math.max(0, Math.round(S.score));
    const lv = $('#tgLives', view); if (lv) lv.textContent = '❤️'.repeat(Math.max(0, S.lives)) || '💔';
    const lg = $('#tgLevel', view); if (lg) lg.textContent = String(1 + Math.floor(S.distance / 320));
    const sp = $('#tgSpeed', view); if (sp) sp.textContent = Math.round(S.speed) + ' km/s';
    const lm = $('#tgLimit', view); if (lm) lm.textContent = String(S.limit);
  }

  function showFeedback(kind, title, detail) {
    const cls = kind === 'ok' ? 'ok' : 'bad';
    fb.className = 'fb tg-fb ' + cls;
    fb.innerHTML = `<b>${esc(title)}</b> ${esc(detail)}${EXPLAIN[kind] ? `<div class="tg-why"><b>Neden hatalı?</b> ${esc(EXPLAIN[kind])}</div>` : ''}`;
  }

  function penalty(kind, title, points, loseLife) {
    if (S.over) return;
    S.score = Math.max(0, S.score - points);
    if (loseLife) S.lives -= 1;
    showFeedback(kind, title, `Ceza: −${points} puan${loseLife ? ' · 1 can gitti' : ''}.`);
    updateHud();
    if (S.lives <= 0) endGame();
  }

  function endGame() {
    S.running = false;
    S.over = true;
    const score = Math.max(0, Math.round(S.score));
    if (score > S.best) { S.best = score; setHigh(score); high = score; }
    const hEl = $('#tgHigh', view); if (hEl) hEl.textContent = `🏆 ${S.best}`;
    overlay.innerHTML = `<div class="tg-card">
      <h2>Oyun bitti</h2>
      <p class="small muted">Puanın: <b>${score}</b> · Seviye: ${1 + Math.floor(S.distance / 320)} · En yüksek: ${S.best}</p>
      <div class="row" style="justify-content:center;margin-top:12px"><button type="button" class="btn" id="tgAgain">↻ Tekrar oyna</button></div>
    </div>`;
    overlay.classList.add('show');
    const again = $('#tgAgain', overlay);
    if (again) again.onclick = () => reset();
  }

  function spawnCar(lane, isOncoming) {
    const carSpeed = isOncoming ? 45 + Math.random() * 20 : 25 + Math.random() * 35;
    S.objects.push({
      type: isOncoming ? 'oncoming' : 'car', lane, x: LANE_X[lane], y: -70 - Math.random() * 60,
      speed: carSpeed, color: CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)], hit: false,
    });
  }

  function spawnTraffic() {
    const level = 1 + Math.floor(S.distance / 320);
    const free = [0, 1, 2].filter((l) => !S.objects.some((o) => (o.type === 'car' || o.type === 'oncoming') && o.lane === l && o.y > -160 && o.y < 120));
    if (!free.length) return;
    const lane = free[Math.floor(Math.random() * free.length)];
    const oncomingChance = level >= 2 && lane === 0 ? 0.35 : 0;
    spawnCar(lane, Math.random() < oncomingChance);
    // Bazen ikinci araç başka şeritte
    if (level >= 2 && Math.random() < 0.35) {
      const others = free.filter((l) => l !== lane);
      if (others.length) spawnCar(others[Math.floor(Math.random() * others.length)], false);
    }
    S.spawnAt = S.t + Math.max(0.75, 1.7 - level * 0.11) + Math.random() * 0.7;
  }

  function spawnLight() {
    S.objects.push({ type: 'light', y: -150, red: true, phaseEnd: S.t + 4.5, checked: false, peds: Math.random() < 0.7 });
    S.lightAt = S.t + 13 - Math.min(5, Math.floor(S.distance / 500) * 0.8);
  }

  function spawnLimit() {
    const limit = LIMITS[S.nextLimitIdx % LIMITS.length];
    S.nextLimitIdx++;
    S.objects.push({ type: 'limit', y: -80, limit });
    S.limitAt = S.t + 15;
  }

  function setLane(dir) {
    if (!S.running || S.paused) return;
    const next = Math.min(2, Math.max(0, S.lane + dir));
    if (next === S.lane) return;
    S.lane = next;
    S.px = LANE_X[S.lane];
  }

  function update(dt) {
    S.t += dt;
    // Hız
    if (S.gas) S.speed += 38 * dt;
    if (S.brake) S.speed -= 75 * dt;
    if (!S.gas && !S.brake) S.speed -= 12 * dt;
    S.speed = Math.max(0, Math.min(140, S.speed));
    const mps = S.speed / 3.6;
    const scroll = mps * PX_PER_M * dt;
    S.distance += mps * dt;
    S.score += mps * dt * 0.7 * (1 + Math.floor(S.distance / 320) * 0.12);
    if (S.invincible > 0) S.invincible -= dt;

    // Şerit yumuşatma
    S.px += (LANE_X[S.lane] - S.px) * Math.min(1, dt * 14);

    // Hız sınırı aşımı
    if (S.speed > S.limit + 4) {
      S.overspeedT += dt;
      if (S.overspeedT > 1.3 && !S.overspeedPenalized) {
        S.overspeedPenalized = true;
        penalty('speed', `Hız sınırı aşıldı (${S.limit} km/s)`, 30, false);
      }
    } else {
      S.overspeedT = Math.max(0, S.overspeedT - dt * 2);
    }

    // Spawn
    if (S.t >= S.spawnAt) spawnTraffic();
    if (S.t >= S.lightAt) spawnLight();
    if (S.t >= S.limitAt) spawnLimit();

    // Nesneleri hareket ettir
    for (const o of S.objects) {
      if (o.type === 'car') o.y += (S.speed - o.speed) / 3.6 * PX_PER_M * dt;
      else if (o.type === 'oncoming') o.y += (S.speed + o.speed) / 3.6 * PX_PER_M * dt;
      else o.y += scroll;

      if (o.type === 'light') {
        if (S.t >= o.phaseEnd) {
          o.red = !o.red;
          o.phaseEnd = S.t + (o.red ? 4 : 6);
        }
        const stopLine = o.y + 58;
        if (!o.checked && stopLine >= PY - 34 && stopLine <= PY + 16) {
          o.checked = true;
          if (o.red) {
            const pedsCrossing = o.peds && (o.phaseEnd - S.t) > 0.6;
            penalty(pedsCrossing ? 'ped' : 'red', pedsCrossing ? 'Yaya geçidinde yayaya yol vermedin' : 'Kırmızı ışıkta geçtin', 50, true);
          } else {
            S.score += 15;
            showFeedback('ok', 'Yeşil ışık', 'Işığa uydun, +15 puan.');
          }
        }
      }
      if (o.type === 'limit' && !o.applied && o.y >= PY - 10) {
        o.applied = true;
        S.limit = o.limit;
        S.overspeedT = 0;
        S.overspeedPenalized = false;
        showFeedback('ok', `Yeni hız sınırı: ${o.limit} km/s`, 'Sınırı aşmamak için hızını ayarla.');
      }
      if ((o.type === 'car' || o.type === 'oncoming') && !o.hit && S.invincible <= 0) {
        if (Math.abs(o.y - PY) < 54 && Math.abs(o.x - S.px) < 44) {
          o.hit = true;
          S.invincible = 1.6;
          S.speed = Math.min(S.speed, 25);
          penalty('crash', 'Çarpışma!', 40, true);
        }
      }
    }

    // Ekran dışına çıkanları temizle
    S.objects = S.objects.filter((o) => o.y < H + 120);

    updateHud();
  }

  // ---------- ÇİZİM ----------
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCar(cx, cy, w, h, color, isPlayer, isOncoming) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    roundRect(cx - w / 2 + 3, cy - h / 2 + 4, w, h, 9); ctx.fill();
    ctx.fillStyle = color;
    roundRect(cx - w / 2, cy - h / 2, w, h, 9); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    if (isOncoming) roundRect(cx - w / 2 + 7, cy - h / 2 + 8, w - 14, h * 0.25, 5);
    else roundRect(cx - w / 2 + 7, cy + h * 0.08, w - 14, h * 0.24, 5);
    ctx.fill();
    ctx.fillStyle = isOncoming ? '#fef08a' : '#fca5a5';
    ctx.fillRect(cx - w / 2 + 6, isOncoming ? cy + h / 2 - 7 : cy - h / 2 + 3, 11, 4);
    ctx.fillRect(cx + w / 2 - 17, isOncoming ? cy + h / 2 - 7 : cy - h / 2 + 3, 11, 4);
    if (isPlayer) {
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      ctx.fillRect(cx - 6, cy + h / 2 - 4, 4, 6);
      ctx.fillRect(cx + 2, cy + h / 2 - 4, 4, 6);
    }
    ctx.restore();
  }

  function drawPed(y, crossing) {
    const t = crossing ? crossing : 0;
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.9 + i * 0.31) % 1;
      const dir = i % 2 === 0 ? 1 : -1;
      const px = dir === 1 ? ROAD_X + 14 + p * (ROAD_W - 28) : ROAD_X + ROAD_W - 14 - p * (ROAD_W - 28);
      const py = y + 12 + (i * 13) % 30;
      ctx.fillStyle = ['#fde047', '#f87171', '#93c5fd'][i];
      ctx.beginPath(); ctx.arc(px, py - 12, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(px - 3, py - 8, 6, 12);
      ctx.fillRect(px - 3, py + 4, 2, 8);
      ctx.fillRect(px + 1, py + 4, 2, 8);
    }
  }

  function draw() {
    // çim
    ctx.fillStyle = '#16251c';
    ctx.fillRect(0, 0, W, H);
    // yol
    ctx.fillStyle = '#3b4352';
    ctx.fillRect(ROAD_X, 0, ROAD_W, H);
    // kenar çizgileri
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(ROAD_X + 4, 0, 4, H);
    ctx.fillRect(ROAD_X + ROAD_W - 8, 0, 4, H);
    // şerit çizgileri (kayan)
    const scrollPx = (S.distance * PX_PER_M) % 44;
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    for (const lx of [ROAD_X + LANE_W, ROAD_X + LANE_W * 2]) {
      for (let y = -44; y < H + 44; y += 44) ctx.fillRect(lx - 2, y + scrollPx, 4, 22);
    }

    // nesneler
    for (const o of S.objects) {
      if (o.type === 'limit') {
        // hız sınırı levhası (sağ kenar)
        const x = ROAD_X + ROAD_W + 6;
        ctx.fillStyle = '#9ca3af'; ctx.fillRect(x + 8, o.y + 18, 4, 34);
        ctx.beginPath(); ctx.arc(x + 10, o.y + 16, 20, 0, Math.PI * 2);
        ctx.fillStyle = '#fff'; ctx.fill();
        ctx.lineWidth = 5; ctx.strokeStyle = '#dc2626'; ctx.stroke();
        ctx.fillStyle = '#111827'; ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(o.limit), x + 10, o.y + 17);
        continue;
      }
      if (o.type === 'light') {
        // yaya geçidi
        for (let i = 0; i < 7; i++) {
          ctx.fillStyle = 'rgba(255,255,255,.85)';
          ctx.fillRect(ROAD_X + 10 + i * 38, o.y, 24, 46);
        }
        // stop çizgisi
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(ROAD_X + 4, o.y + 56, ROAD_W - 8, 7);
        // trafik ışığı
        const lx = ROAD_X + ROAD_W + 8;
        ctx.fillStyle = '#0f172a'; roundRect(lx, o.y + 2, 26, 62, 8); ctx.fill();
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.arc(lx + 13, o.y + 15, 7, 0, Math.PI * 2); ctx.fillStyle = o.red ? '#ef4444' : '#374151'; ctx.fill();
        ctx.beginPath(); ctx.arc(lx + 13, o.y + 32, 7, 0, Math.PI * 2); ctx.fillStyle = '#374151'; ctx.fill();
        ctx.beginPath(); ctx.arc(lx + 13, o.y + 49, 7, 0, Math.PI * 2); ctx.fillStyle = o.red ? '#374151' : '#22c55e'; ctx.fill();
        if (o.red && o.peds) drawPed(o.y, S.t * 0.9);
        continue;
      }
      if (o.type === 'car' || o.type === 'oncoming') {
        if (o.hit) continue;
        drawCar(o.x, o.y, 44, 72, o.color, false, o.type === 'oncoming');
        if (o.type === 'oncoming') {
          ctx.fillStyle = '#fecaca'; ctx.font = 'bold 10px system-ui, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('KARŞI YÖN', o.x, o.y - 44);
        }
      }
    }

    // oyuncu aracı
    if (!(S.invincible > 0 && Math.floor(S.t * 10) % 2 === 0)) {
      drawCar(S.px, PY, 46, 76, '#2563eb', true, false);
    }
    // hız çizgileri efekti
    if (S.speed > 90) {
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const y = ((S.t * 600 + i * 97) % H);
        const x = ROAD_X + 18 + (i * 47) % (ROAD_W - 36);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 18); ctx.stroke();
      }
    }
    // duruş bilgisi
    if (S.speed < 1 && S.running && !S.paused && !S.over && S.t > 0.2) {
      ctx.fillStyle = 'rgba(15,23,42,.72)'; roundRect(W / 2 - 86, H / 14, 172, 30, 12); ctx.fill();
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Duruyorsun · yeşili bekle', W / 2, H / 14 + 15);
    }
  }

  function showPause() {
    if (S.over) return;
    S.paused = !S.paused;
    if (S.paused) {
      overlay.innerHTML = `<div class="tg-card"><h2>⏸ Duraklatıldı</h2><p class="small muted">Devam etmek için butona bas.</p><div class="row" style="justify-content:center;margin-top:12px"><button type="button" class="btn" id="tgResume">▶ Devam et</button></div></div>`;
      overlay.classList.add('show');
      $('#tgResume', overlay).onclick = () => { S.paused = false; overlay.classList.remove('show'); overlay.innerHTML = ''; S.lastT = 0; };
    } else {
      overlay.classList.remove('show'); overlay.innerHTML = '';
      S.lastT = 0;
    }
  }

  function loop(ts) {
    S.raf = requestAnimationFrame(loop);
    if (!S.running || S.paused) { S.lastT = ts; draw(); return; }
    const dt = Math.min(0.05, S.lastT ? (ts - S.lastT) / 1000 : 0.016);
    S.lastT = ts;
    update(dt);
    draw();
  }

  function startScreen() {
    overlay.innerHTML = `<div class="tg-card">
      <h2>🚗 Trafik Oyunu</h2>
      <p class="small muted" style="margin-top:6px">3 şeritli yolda ilerle: kırmızı ışıkta dur, yayaya yol ver, hız sınırına uy, öndeki araçlarla çarpışma. Kural ihlali ceza getirir ve “Neden hatalı?” açıklaması gösterir.</p>
      <div class="row" style="justify-content:center;margin-top:14px"><button type="button" class="btn" id="tgStart">▶ Oyuna başla</button></div>
    </div>`;
    overlay.classList.add('show');
    $('#tgStart', overlay).onclick = () => reset();
    updateHud();
    draw();
  }

  // ---------- KONTROLLER ----------
  const hold = (el, on, off) => {
    const down = (e) => { e.preventDefault(); on(); };
    const up = () => off();
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('pointercancel', up);
    cleanupFns.push(() => {
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointerup', up);
      el.removeEventListener('pointerleave', up); el.removeEventListener('pointercancel', up);
    });
  };
  hold($('#tgGas', view), () => { S.gas = true; }, () => { S.gas = false; });
  hold($('#tgBrake', view), () => { S.brake = true; }, () => { S.brake = false; });
  $('#tgLeft', view).onclick = () => setLane(-1);
  $('#tgRight', view).onclick = () => setLane(1);
  $('#tgPauseBtn', view).onclick = () => showPause();

  // kaydırma desteği
  let sx = 0, sy = 0, st = 0;
  const onTouchStart = (e) => { const t = e.touches ? e.touches[0] : e; sx = t.clientX; sy = t.clientY; st = Date.now(); };
  const onTouchEnd = (e) => {
    const t = e.changedTouches ? e.changedTouches[0] : e;
    const dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) setLane(dx < 0 ? -1 : 1);
    else if (dy < -28 && Math.abs(dy) > Math.abs(dx)) { S.gas = true; setTimeout(() => { S.gas = false; }, 900); }
    else if (dy > 28 && Math.abs(dy) > Math.abs(dx)) { S.brake = true; setTimeout(() => { S.brake = false; }, 900); }
    else if (Date.now() - st < 300) showPause();
  };
  canvas.addEventListener('touchstart', onTouchStart, { passive: true });
  canvas.addEventListener('touchend', onTouchEnd, { passive: true });
  cleanupFns.push(() => { canvas.removeEventListener('touchstart', onTouchStart); canvas.removeEventListener('touchend', onTouchEnd); });

  const onKey = (e) => {
    if (e.key === 'ArrowLeft') { setLane(-1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { setLane(1); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { S.gas = true; e.preventDefault(); }
    else if (e.key === 'ArrowDown') { S.brake = true; e.preventDefault(); }
    else if (e.key === 'p' || e.key === 'P') showPause();
  };
  const onKeyUp = (e) => {
    if (e.key === 'ArrowUp') S.gas = false;
    if (e.key === 'ArrowDown') S.brake = false;
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKeyUp);
  cleanupFns.push(() => { window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKeyUp); });

  S.running = false;
  startScreen();
  S.raf = requestAnimationFrame(loop);

  return () => {
    S.running = false;
    cancelAnimationFrame(S.raf);
    cleanupFns.forEach((f) => { try { f(); } catch { /* yok */ } });
    cleanupFns = [];
  };
}

export { store };
