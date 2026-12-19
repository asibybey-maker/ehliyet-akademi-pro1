import { esc, toast } from '../util.js';
import {
  getLicenseState, activateLicense, refreshLicenseOnline, requestDeviceChange,
  formatLicenseDate, licenseKeyOf, clearCertOnly, ERROR_MESSAGES,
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

export function renderLicenseGate(container, state, onChanged) {
  let busy = false;

  if (!state || state.code === 'none') {
    drawActivation('');
    return null;
  }
  drawLock(state);
  return null;

  // ---------- ilk aktivasyon ekranı ----------
  function drawActivation(initialErr, keyValue = '') {
    container.innerHTML = `
      <div class="lic-wrap">
        <div class="lic-card">
          <div class="lic-logo">🔐</div>
          <h1>Lisans Aktivasyonu</h1>
          <p class="small muted">Ehliyet Akademi Pro’yu kullanmak için lisans anahtarını gir. İlk aktivasyon için internet gerekir. Anahtar bu cihaza bağlanır.</p>
          <div class="field" style="margin-top:16px">
            <label for="licKey">Lisans anahtarı</label>
            <input id="licKey" placeholder="KRM-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(keyValue)}">
          </div>
          <button class="btn block" id="licAct">Lisansı Etkinleştir</button>
          <div class="lic-msg ${initialErr ? 'err' : ''}" id="licMsg">${esc(initialErr || '')}</div>
          <p class="small muted" style="margin-top:14px">Anahtarın yoksa veya hata alırsan: <a class="link" href="mailto:${LICENSE_CONTACT_EMAIL}?subject=Ehliyet%20Akademi%20Pro%20Lisans">${LICENSE_CONTACT_EMAIL}</a></p>
          <p class="small muted" style="margin-top:8px">Not: İnternet kesildiğinde uygulama, lisans süresi dolana kadar çevrimdışı çalışmaya devam eder.</p>
        </div>
      </div>`;

    const inp = container.querySelector('#licKey');
    const btn = container.querySelector('#licAct');
    const msg = container.querySelector('#licMsg');
    const submit = async () => {
      if (busy) return;
      const key = inp.value.trim();
      if (!key) { msg.textContent = 'Lisans anahtarını gir.'; msg.className = 'lic-msg err'; return; }
      busy = true;
      btn.disabled = true;
      btn.textContent = 'Doğrulanıyor...';
      msg.textContent = navigator.onLine === false ? ERROR_MESSAGES.offline : 'Sunucuya bağlanılıyor...';
      msg.className = 'lic-msg';
      const res = await activateLicense(key);
      busy = false;
      btn.disabled = false;
      btn.textContent = 'Lisansı Etkinleştir';
      if (res.ok) {
        toast('Lisans etkinleştirildi');
        onChanged(res);
      } else {
        msg.textContent = res.message || ERROR_MESSAGES.server_error;
        msg.className = 'lic-msg err';
      }
    };
    btn.onclick = submit;
    inp.onkeydown = (e) => { if (e.key === 'Enter') submit(); };
  }

  // ---------- kilit / hata ekranı ----------
  function drawLock(st) {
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
      if (!confirm('Bu cihazdaki lisans belgesi kaldırılsın ve yeni anahtar girilsin mi?')) return;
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
