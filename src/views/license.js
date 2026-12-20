import { esc, toast } from '../util.js';
import {
  getLicenseState, activateLicense, refreshLicenseOnline, requestDeviceChange,
  formatLicenseDate, licenseKeyOf, clearCertOnly, ERROR_MESSAGES,
  requestLicenseAccess, checkLicenseAccess, normalizeEmail,
} from '../license.js';
import { LICENSE_CONTACT_EMAIL } from '../data/license-config.js';

const LOCK_TITLES = {
  expired: 'Lisans süresi doldu',
  rollback: 'Tarih geri alma algılandı',
  device_mismatch: 'Cihaz uyuşmazlığı',
  frozen: 'Lisans donduruldu',
  blocked: 'Lisans engellendi',
  cancelled: 'Lisans iptal edildi',
  pending: 'Onay bekleniyor',
  rejected: 'Lisans reddedildi',
  tampered: 'Lisans belgesi geçersiz',
  unsupported: 'Güvenli doğrulama yok',
};

const LOCK_TEXTS = {
  expired: 'Lisans süreniz sona ermiştir. Uygulamayı kullanmaya devam etmek için yeni lisans edinmeniz gerekmektedir. KARA-MOD.',
  rollback: 'Telefonun tarihi geri alınmış görünüyor. Lisans süresini uzatmak için tarih değiştirmek yasaktır. Telefon tarihini otomatik (internet saati) yapıp tekrar dene.',
  device_mismatch: 'Bu lisans anahtarı bu cihazda etkin değil. Bir lisans yalnızca bir cihaza bağlanır. Cihaz değişikliği için yöneticiden izin iste.',
  frozen: 'Bu lisans yönetici tarafından geçici olarak donduruldu. Yöneticiyle iletişime geç.',
  blocked: 'Bu lisans anahtarı yönetici tarafından engellendi. Yöneticiyle iletişime geç.',
  cancelled: 'Bu lisans iptal edildi. Yeni lisans anahtarı için yöneticiyle iletişime geç.',
  pending: 'Lisansın yönetici onayı bekliyor. Onaylandıktan sonra “Sunucudan Doğrula”ya bas.',
  rejected: 'Lisans talebin reddedildi. Yöneticiyle iletişime geç.',
  tampered: 'Cihazdaki lisans belgesi doğrulanamadı. Geçerli bir lisans anahtarıyla yeniden etkinleştir.',
  unsupported: 'Bu cihaz güvenli imza doğrulamasını desteklemiyor. Güncel bir Android WebView kullan.',
};

const PENDING_TEXTS = {
  rejected: 'Başvurun yönetici tarafından reddedildi. Yöneticiyle iletişime geç.',
  cancelled: 'Lisansın iptal edilmiş. Yeni başvuru için yöneticiyle iletişime geç.',
  blocked: 'Hesabın yönetici tarafından engellendi. Yöneticiyle iletişime geç.',
  frozen: 'Lisansın geçici olarak donduruldu. Yöneticiyle iletişime geç.',
  expired: 'Lisans süreniz sona ermiştir. Uygulamayı kullanmaya devam etmek için yeni lisans edinmeniz gerekmektedir. KARA-MOD.',
  device_mismatch: 'Bu başvuru başka bir cihaza bağlı. Bir lisans yalnızca bir cihazda kullanılır.',
  none: 'Bu e-posta ile başvuru bulunamadı. Tekrar başvuru gönder.',
  bad_cert: 'Sunucudan gelen lisans belgesi doğrulanamadı.',
  offline: 'İnternet yok. Bağlantı gelince durum otomatik kontrol edilir.',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function renderLicenseGate(container, state, onChanged) {
  let busy = false;
  let pollTimer = null;
  let disposed = false;

  const stopPoll = () => { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } };
  const cleanup = () => { disposed = true; stopPoll(); };

  if (!state || state.code === 'none') {
    drawActivation('');
    return cleanup;
  }
  drawLock(state);
  return cleanup;

  function startPoll(email) {
    stopPoll();
    pollTimer = setInterval(() => { if (!disposed) checkNow(email, false); }, 8000);
  }

  async function checkNow(email, manual) {
    if (busy || disposed) return;
    const msg = container.querySelector('#licMsg');
    busy = true;
    if (manual && msg) { msg.textContent = 'Kontrol ediliyor...'; msg.className = 'lic-msg'; }
    const res = await checkLicenseAccess(email);
    busy = false;
    if (disposed) return;
    if (res.ok && res.status === 'approved') {
      stopPoll();
      toast('Lisans onaylandı');
      onChanged(getLicenseState());
      return;
    }
    const m = container.querySelector('#licMsg');
    if (!m) return;
    if (res.ok && res.status === 'pending') {
      if (manual) { m.textContent = 'Yönetici onayı bekleniyor...'; m.className = 'lic-msg'; }
      return;
    }
    // Geçici ağ/sunucu hatalarında beklemeye devam et; yönetici onayı gelince ekran kendiliğinden açılsın.
    if (res.code === 'offline' || res.code === 'server_error') {
      m.textContent = res.message || PENDING_TEXTS.offline;
      m.className = 'lic-msg err';
      return;
    }
    stopPoll();
    m.textContent = (res.ok && PENDING_TEXTS[res.status]) || res.message || PENDING_TEXTS[res.code] || 'Başvuru durumu alınamadı.';
    m.className = 'lic-msg err';
  }

  // ---------- ilk aktivasyon ekranı (e-posta başvurusu + lisans anahtarı) ----------
  function drawActivation(initialErr, tab = 'email', emailValue = '', keyValue = '') {
    stopPoll();
    container.innerHTML = `
      <div class="lic-wrap">
        <div class="lic-card">
          <div class="lic-logo">🔐</div>
          <h1>Lisans Aktivasyonu</h1>
          <p class="small muted">Ehliyet Akademi Pro’yu kullanmak için e-posta adresinle başvur. Yönetici başvurunu onaylayınca lisansın bu cihaza bağlanır.</p>
          <div class="lic-tabs">
            <button type="button" class="lic-tab ${tab === 'email' ? 'on' : ''}" id="licTabEmail">E-posta ile Başvuru</button>
            <button type="button" class="lic-tab ${tab === 'key' ? 'on' : ''}" id="licTabKey">Lisans Anahtarı</button>
          </div>
          <div id="licEmailPane" ${tab === 'email' ? '' : 'class="hidden"'}>
            <div class="field" style="margin-top:12px">
              <label for="licEmail">E-posta adresin</label>
              <input id="licEmail" class="email-input" type="email" inputmode="email" autocomplete="email" placeholder="ornek@eposta.com" spellcheck="false" value="${esc(emailValue)}">
            </div>
            <button class="btn block" id="licApply" style="margin-top:12px">Başvuru Gönder</button>
            <p class="small muted" style="margin-top:10px">Başvurun yönetici paneline düşer ve yöneticiye bildirim gider. Yönetici uygun süreyi seçip onaylayınca uygulama kendiliğinden açılır. İlk başvuru için internet gerekir.</p>
          </div>
          <div id="licKeyPane" ${tab === 'key' ? '' : 'class="hidden"'}>
            <div class="field" style="margin-top:12px">
              <label for="licKey">Lisans anahtarı</label>
              <input id="licKey" placeholder="KRM-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(keyValue)}">
            </div>
            <button class="btn block" id="licAct" style="margin-top:12px">Lisansı Etkinleştir</button>
            <p class="small muted" style="margin-top:10px">Yöneticiden aldığın anahtarı gir. İlk aktivasyon için internet gerekir. Anahtar bu cihaza bağlanır.</p>
          </div>
          <div class="lic-msg ${initialErr ? 'err' : ''}" id="licMsg">${esc(initialErr || '')}</div>
          <p class="small muted" style="margin-top:8px">Sorun olursa: <a class="link" href="mailto:${LICENSE_CONTACT_EMAIL}?subject=Ehliyet%20Akademi%20Pro%20Lisans">${LICENSE_CONTACT_EMAIL}</a></p>
          <p class="small muted" style="margin-top:6px">Not: İnternet kesildiğinde uygulama, lisans süresi dolana kadar çevrimdışı çalışmaya devam eder.</p>
        </div>
      </div>`;

    const msg = container.querySelector('#licMsg');
    const emailInp = container.querySelector('#licEmail');
    const keyInp = container.querySelector('#licKey');
    const applyBtn = container.querySelector('#licApply');
    const actBtn = container.querySelector('#licAct');

    container.querySelector('#licTabEmail').onclick = () => drawActivation('', 'email', emailInp.value, keyInp.value);
    container.querySelector('#licTabKey').onclick = () => drawActivation('', 'key', emailInp.value, keyInp.value);

    const submitEmail = async () => {
      if (busy) return;
      const email = normalizeEmail(emailInp.value);
      if (!EMAIL_RE.test(email) || email.length > 120) {
        msg.textContent = 'Geçerli bir e-posta adresi gir.'; msg.className = 'lic-msg err'; return;
      }
      busy = true;
      applyBtn.disabled = true;
      applyBtn.textContent = 'Gönderiliyor...';
      msg.textContent = navigator.onLine === false ? ERROR_MESSAGES.offline : 'Sunucuya bağlanılıyor...';
      msg.className = 'lic-msg';
      const res = await requestLicenseAccess(email);
      busy = false;
      if (disposed) return;
      applyBtn.disabled = false;
      applyBtn.textContent = 'Başvuru Gönder';
      if (res.ok && res.status === 'approved') {
        msg.textContent = 'Lisansın onaylanmış. Belge alınıyor...';
        msg.className = 'lic-msg';
        const st = await checkLicenseAccess(email);
        if (disposed) return;
        if (st.ok && st.status === 'approved') { toast('Lisans etkinleştirildi'); onChanged(getLicenseState()); return; }
        msg.textContent = st.message || PENDING_TEXTS[st.code] || ERROR_MESSAGES.server_error;
        msg.className = 'lic-msg err';
        return;
      }
      if (res.ok) { drawPending(email); return; }
      msg.textContent = res.message || ERROR_MESSAGES.server_error;
      msg.className = 'lic-msg err';
    };

    const submitKey = async () => {
      if (busy) return;
      const key = keyInp.value.trim();
      if (!key) { msg.textContent = 'Lisans anahtarını gir.'; msg.className = 'lic-msg err'; return; }
      busy = true;
      actBtn.disabled = true;
      actBtn.textContent = 'Doğrulanıyor...';
      msg.textContent = navigator.onLine === false ? ERROR_MESSAGES.offline : 'Sunucuya bağlanılıyor...';
      msg.className = 'lic-msg';
      const res = await activateLicense(key);
      busy = false;
      if (disposed) return;
      actBtn.disabled = false;
      actBtn.textContent = 'Lisansı Etkinleştir';
      if (res.ok) {
        toast('Lisans etkinleştirildi');
        onChanged(res);
      } else {
        msg.textContent = res.message || ERROR_MESSAGES.server_error;
        msg.className = 'lic-msg err';
      }
    };
    applyBtn.onclick = submitEmail;
    emailInp.onkeydown = (e) => { if (e.key === 'Enter') submitEmail(); };
    actBtn.onclick = submitKey;
    keyInp.onkeydown = (e) => { if (e.key === 'Enter') submitKey(); };
  }

  // ---------- e-posta başvurusu onay bekliyor ekranı ----------
  function drawPending(email) {
    stopPoll();
    container.innerHTML = `
      <div class="lic-wrap">
        <div class="lic-card">
          <div class="lic-logo">⏳</div>
          <h1>Onay Bekleniyor</h1>
          <p class="small muted">Başvurun yönetici paneline ulaştı. Yönetici uygun süreyi seçip onayladığında uygulama bu ekranda kendiliğinden açılır.</p>
          <div class="lic-info">
            <div><span>E-posta</span><b>${esc(email)}</b></div>
            <div><span>Durum</span><b>Onay bekliyor</b></div>
          </div>
          <div class="lic-msg" id="licMsg">Bu ekran açıkken durum her 8 saniyede bir kontrol edilir.</div>
          <div class="lic-actions">
            <button class="btn block" id="licCheck">Durumu Kontrol Et</button>
            <button class="btn ghost block" id="licBack">Farklı E-posta Gir</button>
          </div>
          <p class="small muted" style="margin-top:12px">Sorun olursa: <a class="link" href="mailto:${LICENSE_CONTACT_EMAIL}?subject=Ehliyet%20Akademi%20Pro%20Lisans">${LICENSE_CONTACT_EMAIL}</a></p>
        </div>
      </div>`;
    container.querySelector('#licCheck').onclick = () => checkNow(email, true);
    container.querySelector('#licBack').onclick = () => { stopPoll(); drawActivation('', 'email', email); };
    startPoll(email);
  }

  // ---------- kilit / hata ekranı ----------
  function drawLock(st) {
    stopPoll();
    const code = st.code || 'tampered';
    const key = (st.payload && st.payload.key) || licenseKeyOf();
    const title = LOCK_TITLES[code] || 'Lisans geçersiz';
    const text = st.message || LOCK_TEXTS[code] || 'Lisans doğrulanamadı.';
    const end = st.payload ? formatLicenseDate(st.payload.end) : null;
    container.innerHTML = `
      <div class="lic-wrap">
        <div class="lic-card">
          <div class="lic-logo">${code === 'expired' || code === 'rollback' ? '⏳' : '🔒'}</div>
          <h1>${esc(title)}</h1>
          <p class="small muted">${esc(text)}</p>
          <div class="lic-info">
            ${key ? `<div><span>Anahtar</span><b>${esc(key)}</b></div>` : ''}
            ${end ? `<div><span>Bitiş</span><b>${esc(end)}</b></div>` : ''}
            ${st.payload && st.payload.plan ? `<div><span>Paket</span><b>${esc(st.payload.plan)}</b></div>` : ''}
          </div>
          <div class="lic-msg" id="licMsg"></div>
          <div class="lic-actions">
            <button class="btn block" id="licRetry">Sunucudan Doğrula</button>
            ${code === 'device_mismatch' ? '<button class="btn ghost block" id="licReset">Cihaz Değişikliği Talebi Gönder</button>' : ''}
            <button class="btn ghost block" id="licNew">Farklı Lisans Anahtarı Gir</button>
          </div>
          <p class="small muted" style="margin-top:14px">Destek: <a class="link" href="mailto:${LICENSE_CONTACT_EMAIL}?subject=Ehliyet%20Akademi%20Pro%20Lisans">${LICENSE_CONTACT_EMAIL}</a></p>
        </div>
      </div>`;

    const msg = container.querySelector('#licMsg');
    container.querySelector('#licRetry').onclick = async (e) => {
      const b = e.currentTarget;
      if (busy) return;
      busy = true; b.disabled = true; b.textContent = 'Doğrulanıyor...';
      msg.textContent = navigator.onLine === false ? ERROR_MESSAGES.offline : 'Sunucuya bağlanılıyor...';
      msg.className = 'lic-msg';
      const res = await refreshLicenseOnline(true);
      busy = false; b.disabled = false; b.textContent = 'Sunucudan Doğrula';
      if (res.ok) { toast('Lisans doğrulandı'); onChanged(res); }
      else {
        const ns = getLicenseState();
        if (ns.code !== code) onChanged(ns);
        else { msg.textContent = (ns && ns.message) || LOCK_TEXTS[ns.code] || 'Lisans hâlâ geçersiz.'; msg.className = 'lic-msg err'; }
      }
    };
    const resetBtn = container.querySelector('#licReset');
    if (resetBtn) resetBtn.onclick = async () => {
      if (busy) return;
      busy = true; resetBtn.disabled = true;
      const r = await requestDeviceChange();
      busy = false; resetBtn.disabled = false;
      if (r.ok) { msg.textContent = 'Talep yönetici paneline gönderildi. Yönetici izin verdikten sonra “Sunucudan Doğrula”ya bas.'; msg.className = 'lic-msg ok'; }
      else { msg.textContent = r.message || ERROR_MESSAGES.offline; msg.className = 'lic-msg err'; }
    };
    container.querySelector('#licNew').onclick = () => {
      if (!confirm('Bu cihazdaki lisans belgesi kaldırılsın ve yeni başvuru yapılsın mı?')) return;
      clearCertOnly();
      drawActivation('');
    };
  }
}

function remainingText(endIso) {
  const left = Date.parse(endIso) - Date.now();
  if (!Number.isFinite(left)) return '-';
  if (left <= 0) return 'Süre doldu';
  const d = Math.floor(left / 86400000);
  const h = Math.floor((left % 86400000) / 3600000);
  return `${d} gün ${h} saat`;
}

export function licenseInfoHtml() {
  const st = getLicenseState();
  if (!st.payload) {
    return `<p class="small muted">Bu cihazda etkin lisans yok.</p>`;
  }
  const p = st.payload;
  return `
    <div class="lic-info">
      <div><span>Durum</span><b>${st.ok ? '✅ Etkin' : '⚠️ ' + esc(LOCK_TITLES[st.code] || 'Geçersiz')}</b></div>
      <div><span>Anahtar</span><b>${esc(p.key)}</b></div>
      <div><span>Paket</span><b>${esc(p.plan || 'Standart')}</b></div>
      <div><span>Başlangıç</span><b>${esc(formatLicenseDate(p.start))}</b></div>
      <div><span>Bitiş</span><b>${esc(formatLicenseDate(p.end))}</b></div>
      ${p.end ? `<div><span>Kalan süre</span><b>${esc(remainingText(p.end))}</b></div>` : ''}
      <div><span>Cihaz</span><b>${esc(p.deviceId ? p.deviceId.slice(0, 12) + '…' : '-')}</b></div>
    </div>
    <button class="btn ghost sm" id="stLicCheck" style="margin-top:8px">Sunucudan doğrula</button>`;
}
