// Ekranda gezinen canlı papağan widget'ı.
// Görsel: assets/parrot-live.png varsa kullanılır; yoksa aynı boyutta SVG papağana düşer.
// Papağana dokununca #/parrot sohbet sayfası açılır.
const LS_STATE = 'ea_parrot_state';
const LS_CHAT_OPENED = 'ea_parrot_seen';

const state = (() => {
  try { return { hidden: false, x: null, y: null, ...JSON.parse(localStorage.getItem(LS_STATE) || '{}') }; }
  catch { return { hidden: false, x: null, y: null }; }
})();
const saveState = () => { try { localStorage.setItem(LS_STATE, JSON.stringify(state)); } catch { /* dolu */ } };

const SVG_PARROT = `
<svg class="parrot-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Papağan">
  <defs>
    <linearGradient id="pgBody" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ef4444"/><stop offset="0.55" stop-color="#dc2626"/><stop offset="1" stop-color="#b91c1c"/>
    </linearGradient>
    <linearGradient id="pgBelly" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fde047"/><stop offset="1" stop-color="#f59e0b"/>
    </linearGradient>
    <linearGradient id="pgWing" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#22c55e"/><stop offset="0.6" stop-color="#16a34a"/><stop offset="1" stop-color="#2563eb"/>
    </linearGradient>
    <linearGradient id="pgTail" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2563eb"/><stop offset="1" stop-color="#1d4ed8"/>
    </linearGradient>
  </defs>
  <g class="parrot-tail">
    <path d="M62 78 C70 96 74 108 72 116 C64 112 58 102 56 90 Z" fill="url(#pgTail)"/>
    <path d="M54 80 C50 96 46 106 44 114 C52 110 58 100 60 88 Z" fill="#3b82f6"/>
  </g>
  <ellipse cx="62" cy="62" rx="27" ry="30" fill="url(#pgBody)"/>
  <ellipse cx="68" cy="66" rx="16" ry="22" fill="url(#pgBelly)" opacity="0.95"/>
  <g class="parrot-wing">
    <path d="M48 50 C32 56 26 78 34 94 C46 90 56 76 58 58 Z" fill="url(#pgWing)"/>
    <path d="M40 68 C38 78 36 86 36 90 M46 62 C46 74 44 82 42 88" stroke="#0f172a" stroke-width="1.6" stroke-linecap="round" opacity=".35" fill="none"/>
  </g>
  <circle cx="68" cy="38" r="21" fill="#ef4444"/>
  <path d="M60 24 C66 16 76 14 82 18 C78 22 72 24 66 28 Z" fill="#facc15"/>
  <path d="M84 36 C96 36 104 44 104 50 C96 50 88 48 82 44 Z" fill="#0f172a"/>
  <path d="M84 44 C92 46 96 50 96 54 C90 54 84 50 82 46 Z" fill="#f59e0b"/>
  <circle cx="75" cy="34" r="5" fill="#fff"/>
  <circle cx="76" cy="34" r="2.6" fill="#0f172a"/>
  <circle cx="77" cy="33" r="0.9" fill="#fff"/>
  <path d="M58 24 C62 28 66 30 70 30 C64 32 58 32 54 28 Z" fill="#dc2626"/>
  <g class="parrot-feet">
    <path d="M58 92 L54 100 M62 92 L60 100 M68 92 L70 100" stroke="#f59e0b" stroke-width="3.4" stroke-linecap="round"/>
  </g>
</svg>`;

const AVATAR_PARROT = `
<svg viewBox="0 0 120 120" class="parrot-avatar-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="68" cy="46" r="30" fill="#ef4444"/>
  <path d="M58 26 C66 16 78 14 88 18 C82 24 74 28 64 32 Z" fill="#facc15"/>
  <path d="M92 44 C104 44 110 52 110 58 C102 58 94 56 88 52 Z" fill="#0f172a"/>
  <circle cx="80" cy="42" r="6" fill="#fff"/><circle cx="81" cy="42" r="3" fill="#0f172a"/>
  <path d="M56 62 C68 60 82 66 86 80 C84 98 68 108 52 102 C40 92 42 72 56 62 Z" fill="#16a34a"/>
  <path d="M44 78 C34 86 32 100 40 108 C50 104 56 94 58 82 Z" fill="#2563eb"/>
</svg>`;

export function parrotAvatarHtml() { return AVATAR_PARROT; }

let rootEl = null;
let toggleEl = null;
let pos = { x: state.x, y: state.y };
let target = null;
let nextTargetAt = 0;
let zTop = 45;
let rafId = 0;
let running = false;
let dragging = false;
let dragStart = null;
let moved = 0;
let lastHopAt = 0;

function bounds() {
  const size = 64;
  const topbar = document.querySelector('.topbar');
  const nav = document.querySelector('.bottom-nav');
  const minX = 6;
  const maxX = Math.max(minX, window.innerWidth - size - 6);
  const minY = Math.max(8, topbar ? topbar.getBoundingClientRect().bottom + 4 : 70);
  const maxY = Math.max(minY, (nav ? nav.getBoundingClientRect().top : window.innerHeight) - size - 6);
  return { minX, maxX, minY, maxY, size };
}

function clampPos() {
  const b = bounds();
  pos.x = Math.min(b.maxX, Math.max(b.minX, Number.isFinite(pos.x) ? pos.x : b.maxX));
  pos.y = Math.min(b.maxY, Math.max(b.minY, Number.isFinite(pos.y) ? pos.y : b.maxY - 120));
  const el = rootEl && rootEl.querySelector('.parrot');
  if (el) {
    el.style.transform = `translate3d(${Math.round(pos.x)}px, ${Math.round(pos.y)}px, 0)`;
  }
}

function direction(dx) {
  const el = rootEl && rootEl.querySelector('.parrot');
  if (!el || Math.abs(dx) < 0.05) return;
  el.classList.toggle('flip', dx < 0);
}

function pickTarget(now) {
  const b = bounds();
  const nx = b.minX + Math.random() * (b.maxX - b.minX);
  const ny = b.minY + Math.random() * (b.maxY - b.minY);
  target = { x: nx, y: ny };
  nextTargetAt = now + 2200 + Math.random() * 3200;
}

function frame(now) {
  if (!running) return;
  rafId = requestAnimationFrame(frame);
  if (state.hidden || document.body.classList.contains('on-parrot-route') || !rootEl) return;
  const el = rootEl.querySelector('.parrot');
  if (!el) return;
  if (!dragging) {
    if (!target || now > nextTargetAt) pickTarget(now);
    const dx = target.x - pos.x;
    const dy = target.y - pos.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 1.5) {
      const speed = 0.9;
      pos.x += (dx / dist) * speed;
      pos.y += (dy / dist) * speed;
      direction(dx);
      el.classList.add('walking');
      if (now - lastHopAt > 2600) {
        lastHopAt = now;
        el.classList.add('hop');
        setTimeout(() => el && el.classList.remove('hop'), 420);
      }
    } else {
      el.classList.remove('walking');
    }
    clampPos();
  }
}

function showHiddenUi(hidden) {
  if (!rootEl) return;
  rootEl.querySelector('.parrot').style.display = hidden ? 'none' : '';
  if (toggleEl) {
    toggleEl.classList.toggle('parrot-call', hidden);
    toggleEl.textContent = hidden ? '🦜 Papağanı Çağır' : '🦜 Gizle';
    toggleEl.setAttribute('aria-label', hidden ? 'Papağanı çağır' : 'Papağanı gizle');
  }
}

function openChat() {
  if (location.hash === '#/parrot') return;
  location.hash = '#/parrot';
}

function mountParrot() {
  rootEl = document.createElement('div');
  rootEl.id = 'parrotRoot';
  rootEl.className = 'parrot-root';
  rootEl.innerHTML = `
    <button type="button" class="parrot" aria-label="Papağan ile sohbet et">
      <span class="parrot-inner">
        <span class="parrot-fallback">${SVG_PARROT}</span>
      </span>
      <span class="parrot-tip">Sohbet için dokun</span>
    </button>`;
  document.body.appendChild(rootEl);

  // PNG varsa kullan, yoksa SVG zaten görünür kalır (kırık resim gösterilmez).
  const probe = new Image();
  probe.onload = () => {
    if (!rootEl) return;
    const inner = rootEl.querySelector('.parrot-inner');
    if (!inner) return;
    inner.innerHTML = `<img class="parrot-png" src="/assets/parrot-live.png" alt="Papağan" draggable="false"><span class="parrot-wings-overlay"></span>`;
    inner.classList.add('has-png');
  };
  probe.onerror = () => { /* SVG fallback kalır */ };
  probe.src = '/assets/parrot-live.png';

  toggleEl = document.createElement('button');
  toggleEl.type = 'button';
  toggleEl.className = 'parrot-toggle';
  toggleEl.id = 'parrotToggle';
  document.body.appendChild(toggleEl);

  const parrot = rootEl.querySelector('.parrot');
  const onDown = (e) => {
    if (state.hidden) return;
    dragging = true;
    moved = 0;
    dragStart = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y, t: Date.now(), id: e.pointerId };
    try { parrot.setPointerCapture(e.pointerId); } catch { /* yok */ }
    parrot.classList.add('dragging');
    e.preventDefault();
  };
  const onMove = (e) => {
    if (!dragging || !dragStart || e.pointerId !== dragStart.id) return;
    const dx = e.clientX - dragStart.px;
    const dy = e.clientY - dragStart.py;
    moved = Math.max(moved, Math.hypot(dx, dy));
    pos.x = dragStart.x + dx;
    pos.y = dragStart.y + dy;
    target = null;
    direction(dx);
    clampPos();
  };
  const onUp = (e) => {
    if (!dragging || !dragStart) return;
    dragging = false;
    parrot.classList.remove('dragging');
    const quickTap = moved < 8 && Date.now() - dragStart.t < 600;
    dragStart = null;
    if (quickTap) { openChat(); return; }
    state.x = pos.x; state.y = pos.y; saveState();
    parrot.classList.add('hop');
    setTimeout(() => parrot.classList.remove('hop'), 420);
  };
  parrot.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove, { passive: false });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  parrot.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openChat(); } });

  toggleEl.onclick = () => {
    state.hidden = !state.hidden;
    saveState();
    showHiddenUi(state.hidden);
    if (!state.hidden) {
      target = null;
      parrot.classList.add('hop');
      setTimeout(() => parrot.classList.remove('hop'), 420);
    }
  };
  window.addEventListener('resize', () => clampPos());

  showHiddenUi(state.hidden);
  clampPos();
  if (!running) { running = true; rafId = requestAnimationFrame(frame); }
}

export function initParrot() {
  if (rootEl) return;
  mountParrot();
}

export function refreshParrotVisibility() {
  if (!rootEl) return;
  // Sohbet sayfasında widget gizlenir (sayfanın kendi papağan avatarı vardır).
  const onChat = document.body.classList.contains('on-parrot-route');
  rootEl.classList.toggle('route-hidden', onChat);
  if (toggleEl) toggleEl.classList.toggle('route-hidden', onChat);
}

export function openParrotChatOnce() {
  if (localStorage.getItem(LS_CHAT_OPENED)) return;
  localStorage.setItem(LS_CHAT_OPENED, '1');
}
