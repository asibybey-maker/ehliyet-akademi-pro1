// KARA-MOD lisans istemcisi: çevrimiçi aktivasyon, dijital imzalı belge doğrulama,
// çevrimdışı kullanım, süre takibi, saat geri alma koruması ve cihaz kilidi.
import {
  LICENSE_SERVER, LICENSE_PUBLIC_KEY_PEM, CLOCK_TOLERANCE_MS, ONLINE_CHECK_INTERVAL_MS,
} from './data/license-config.js';

const LS = window.localStorage;
const K_CERT = 'ea_lic_cert';
const K_CLOCK = 'ea_lic_clock';
const K_SERVER = 'ea_lic_server';
const K_ONLINE = 'ea_lic_online_at';
const K_DEVICE = 'ea_lic_device';

const read = (k, def) => { try { const v = LS.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } };
const write = (k, v) => { try { LS.setItem(k, JSON.stringify(v)); } catch { /* dolu */ } };

let mem = { sig: null, verified: null };
let keyPromise = null;
let refreshPromise = null;
let onInvalid = null;

export function setLicenseInvalidHandler(fn) { onInvalid = fn; }

// ---------- cihaz kimliği ----------
export function getDeviceId() {
  let id = LS.getItem(K_DEVICE);
  if (!id || !/^dev_[a-f0-9]{32}$/.test(id)) {
    const b = new Uint8Array(16);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(b);
    else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
    id = 'dev_' + [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
    LS.setItem(K_DEVICE, id);
  }
  return id;
}

function deviceInfo() {
  const ua = navigator.userAgent || '';
  let model = '';
  const m = ua.match(/;\s*([^;)]+?)\s+Build\//);
  if (m) model = m[1];
  return {
    model: model || navigator.platform || 'Bilinmeyen cihaz',
    platform: navigator.platform || '',
    screen: `${window.screen ? screen.width : 0}x${window.screen ? screen.height : 0}`,
    ua: ua.slice(0, 180),
    app: 'Ehliyet Akademi Pro',
  };
}

// ---------- imza doğrulama ----------
function pemToBuf(pem) {
  const b64 = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const bin = atob(b64);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return buf.buffer;
}

function canon(obj) {
  return JSON.stringify(Object.keys(obj).sort().reduce((a, k) => { a[k] = obj[k]; return a; }, {}));
}

function getKey() {
  if (!keyPromise) {
    if (!(window.crypto && crypto.subtle)) {
      keyPromise = Promise.reject(new Error('Bu cihaz güvenli imza doğrulamasını desteklemiyor.'));
    } else {
      keyPromise = crypto.subtle.importKey(
        'spki', pemToBuf(LICENSE_PUBLIC_KEY_PEM),
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'],
      );
    }
  }
  return keyPromise;
}

async function verifyCert(cert) {
  if (!cert || typeof cert !== 'object' || !cert.payload || typeof cert.sig !== 'string') return false;
  try {
    const key = await getKey();
    const data = new TextEncoder().encode(canon(cert.payload));
    const bin = atob(cert.sig);
    const sig = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) sig[i] = bin.charCodeAt(i);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig, data);
  } catch {
    return false;
  }
}

// ---------- sunucu çağrısı ----------
function netError(kind, detail) {
  const e = new Error(detail || kind);
  e.kind = kind;
  return e;
}

async function callServer(payload, timeoutMs = 20000) {
  if (!LICENSE_SERVER) throw netError('config', 'Sunucu adresi yapılandırılmamış.');
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(LICENSE_SERVER, {
      method: 'POST',
      // text/plain kullanıyoruz: tarayıcı ön kontrol (CORS preflight) gerekmez.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
      redirect: 'follow',
      cache: 'no-store',
    });
    const text = await res.text();
    if (!res.ok) throw netError('http', 'Sunucu HTTP ' + res.status + ' yanıtı döndürdü.');
    let data;
    try { data = JSON.parse(text); } catch {
      throw netError('parse', 'Sunucu JSON yerine beklenmeyen bir yanıt döndürdü.');
    }
    if (!data || typeof data !== 'object') throw netError('parse', 'Sunucu yanıtı beklenen biçimde değil.');
    return data;
  } catch (err) {
    if (err && err.kind) throw err;
    if (err && err.name === 'AbortError') throw netError('timeout', 'Sunucu 20 saniye içinde yanıt vermedi.');
    throw netError('network', 'Lisans sunucusuna ulaşılamadı. İnternet bağlantını kontrol et.');
  } finally {
    clearTimeout(t);
  }
}

function callErrorText(err) {
  if (err && err.kind === 'timeout') return 'Sunucu 20 saniye içinde yanıt vermedi. Biraz sonra tekrar dene.';
  if (err && err.kind === 'config') return 'Sunucu adresi yapılandırılmamış. Uygulamayı güncelle.';
  if (err && (err.kind === 'http' || err.kind === 'parse')) return err.message;
  return 'Lisans sunucusuna ulaşılamadı. İnternet bağlantını kontrol et veya biraz sonra tekrar dene.';
}

export const ERROR_MESSAGES = {
  offline: 'İnternet bağlantısı yok. İlk aktivasyon için internete bağlan.',
  bad_email: 'Geçerli bir e-posta adresi gir.',
  invalid_key: 'Lisans anahtarı geçersiz. Anahtarı kontrol et.',
  frozen: 'Bu lisans yönetici tarafından donduruldu.',
  blocked: 'Bu lisans anahtarı yönetici tarafından engellendi.',
  cancelled: 'Bu lisans iptal edilmiş.',
  pending: 'Lisansın yönetici onayı bekliyor. Onaylandıktan sonra tekrar dene.',
  rejected: 'Lisans talebin yönetici tarafından reddedildi.',
  expired: 'Lisans süresi dolmuş.',
  device_mismatch: 'Bu lisans anahtarı başka bir cihaza bağlı. Cihaz değişikliği için yönetici izni gerekir.',
  bad_request: 'İstek geçersiz. Lisans anahtarını kontrol et.',
  server_error: 'Sunucu şu an yanıt vermiyor. Biraz sonra tekrar dene.',
  bad_cert: 'Sunucudan gelen lisans belgesi doğrulanamadı.',
  unsupported: 'Bu cihaz güvenli lisans doğrulamasını desteklemiyor.',
};

function errText(code, fallback) {
  const detail = fallback ? String(fallback).trim() : '';
  if (code === 'server_error') {
    return detail ? (detail.startsWith('Sunucu') ? detail : 'Sunucu hatası: ' + detail) : ERROR_MESSAGES.server_error;
  }
  if (ERROR_MESSAGES[code]) return ERROR_MESSAGES[code];
  if (detail) return detail;
  return code ? `Sunucu beklenmeyen bir yanıt döndürdü (kod: ${code}).` : ERROR_MESSAGES.server_error;
}

// ---------- durum değerlendirme ----------
function getCert() { return read(K_CERT, null); }

function advanceClock(now) {
  const last = Number(LS.getItem(K_CLOCK) || 0) || 0;
  if (now < last - CLOCK_TOLERANCE_MS) return false; // geri alınmış
  if (now > last) LS.setItem(K_CLOCK, String(now));
  return true;
}

function evaluate() {
  const cert = getCert();
  if (!cert) return { ok: false, code: 'none' };
  if (mem.sig !== cert.sig || mem.verified === null) {
    // İmza henüz doğrulanmadı; güvenli tarafta kal.
    return { ok: false, code: 'none', pending: true };
  }
  if (mem.verified !== true) return { ok: false, code: 'tampered', cert };

  const p = cert.payload;
  if (p.deviceId !== getDeviceId()) return { ok: false, code: 'device_mismatch', cert, payload: p };

  const srv = read(K_SERVER, null);
  if (srv && srv.active === false && ['frozen', 'cancelled', 'rejected', 'pending', 'blocked'].includes(srv.code)) {
    return { ok: false, code: srv.code, cert, payload: p, message: srv.message };
  }

  const now = Date.now();
  if (!advanceClock(now)) return { ok: false, code: 'rollback', cert, payload: p };

  if (p.end) {
    const endMs = Date.parse(p.end);
    if (!Number.isFinite(endMs) || now > endMs) return { ok: false, code: 'expired', cert, payload: p };
  }
  return { ok: true, code: 'ok', cert, payload: p };
}

export function getLicenseState() { return evaluate(); }

export function formatLicenseDate(iso) {
  if (!iso) return 'Ömür boyu';
  try {
    return new Date(iso).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });
  } catch { return iso; }
}

// ---------- başlatma ----------
export async function initLicense() {
  const cert = getCert();
  if (!cert) return evaluate();
  let ok = false;
  if (cert.sig !== mem.sig) {
    ok = await verifyCert(cert);
    mem = { sig: cert.sig, verified: ok };
  }
  const st = evaluate();
  // Çevrimiçiyse ve süresi geçmişse sunucu durumunu arka planda tazele.
  return st;
}

// ---------- aktivasyon ----------
export async function activateLicense(rawKey) {
  const key = String(rawKey || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!key) return { ok: false, code: 'bad_request', message: 'Lisans anahtarını gir.' };
  if (!/^[A-Z0-9-]{6,40}$/.test(key)) return { ok: false, code: 'invalid_key', message: ERROR_MESSAGES.invalid_key };
  if (navigator.onLine === false) return { ok: false, code: 'offline', message: ERROR_MESSAGES.offline };

  let resp;
  try {
    resp = await callServer({ action: 'activate', key, deviceId: getDeviceId(), deviceInfo: deviceInfo() });
  } catch (err) {
    return { ok: false, code: err && err.kind === 'http' || err && err.kind === 'parse' ? 'server_error' : 'offline', message: callErrorText(err) };
  }
  if (!resp || resp.ok !== true) {
    const code = (resp && resp.code) || 'server_error';
    return { ok: false, code, message: errText(code, resp && resp.message) };
  }
  return acceptCert(resp.cert);
}

// Sunucudan gelen imzalı belgeyi doğrular ve cihaza kaydeder.
async function acceptCert(cert) {
  if (!cert || !cert.payload || !cert.sig) return { ok: false, code: 'bad_cert', message: ERROR_MESSAGES.bad_cert };
  const valid = await verifyCert(cert);
  if (!valid) return { ok: false, code: 'bad_cert', message: ERROR_MESSAGES.bad_cert };
  if (cert.payload.deviceId !== getDeviceId()) return { ok: false, code: 'device_mismatch', message: ERROR_MESSAGES.device_mismatch };

  write(K_CERT, cert);
  mem = { sig: cert.sig, verified: true };
  LS.removeItem(K_SERVER);
  const now = Date.now();
  const last = Number(LS.getItem(K_CLOCK) || 0) || 0;
  LS.setItem(K_CLOCK, String(Math.max(now, last)));
  LS.setItem(K_ONLINE, String(now));
  return evaluate();
}

// ---------- e-posta başvurusu ----------
export function normalizeEmail(v) {
  return String(v || '').trim().toLowerCase();
}

// E-posta ile lisans başvurusu gönder (yönetici paneline düşer, yöneticiye e-posta gider).
export async function requestLicenseAccess(rawEmail) {
  const email = normalizeEmail(rawEmail);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) {
    return { ok: false, code: 'bad_email', message: ERROR_MESSAGES.bad_email };
  }
  if (navigator.onLine === false) return { ok: false, code: 'offline', message: ERROR_MESSAGES.offline };
  let resp;
  try {
    resp = await callServer({ action: 'request_access', email, deviceId: getDeviceId(), deviceInfo: deviceInfo() });
  } catch (err) {
    return { ok: false, code: err && err.kind === 'http' || err && err.kind === 'parse' ? 'server_error' : 'offline', message: callErrorText(err) };
  }
  if (!resp || resp.ok !== true) {
    const code = (resp && resp.code) || 'server_error';
    return { ok: false, code, message: errText(code, resp && resp.message) };
  }
  return { ok: true, status: resp.status || 'pending', key: resp.key || '' };
}

// Gönderilen e-posta başvurusunun durumunu sorar. Onaylandıysa imzalı belgeyi alır.
export async function checkLicenseAccess(rawEmail) {
  const email = normalizeEmail(rawEmail);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { ok: false, code: 'bad_email', message: ERROR_MESSAGES.bad_email };
  }
  if (navigator.onLine === false) return { ok: false, code: 'offline', message: ERROR_MESSAGES.offline };
  let resp;
  try {
    resp = await callServer({ action: 'request_status', email, deviceId: getDeviceId(), deviceInfo: deviceInfo() });
  } catch (err) {
    return { ok: false, code: err && err.kind === 'http' || err && err.kind === 'parse' ? 'server_error' : 'offline', message: callErrorText(err) };
  }
  if (!resp || resp.ok !== true) {
    const code = (resp && resp.code) || 'server_error';
    return { ok: false, code, message: errText(code, resp && resp.message) };
  }
  if (resp.status === 'approved' && resp.cert) {
    const res = await acceptCert(resp.cert);
    if (!res.ok) return { ok: false, code: res.code, message: res.message || errText(res.code) };
    return { ok: true, status: 'approved' };
  }
  return { ok: true, status: resp.status || 'pending', key: resp.key || '' };
}

// Sunucuya lisansın hâlâ etkin olup olmadığını sor (dondurma/iptal/cihaz değişikliği için).
export async function refreshLicenseOnline(force = false) {
  const cert = getCert();
  if (!cert || mem.verified !== true) return evaluate();
  if (navigator.onLine === false) return evaluate();
  const last = Number(LS.getItem(K_ONLINE) || 0) || 0;
  if (!force && Date.now() - last < ONLINE_CHECK_INTERVAL_MS) return evaluate();
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const resp = await callServer({
        action: 'status', key: cert.payload.key, deviceId: getDeviceId(), deviceInfo: deviceInfo(),
      });
      if (resp && resp.ok === true) {
        if (resp.active === true) {
          LS.removeItem(K_SERVER);
          LS.setItem(K_ONLINE, String(Date.now()));
          // Sunucu güncel bir belge verdiyse ve imzası doğruysa yenile.
          if (resp.cert && resp.cert.sig && resp.cert.payload && resp.cert.payload.deviceId === getDeviceId()) {
            const valid = await verifyCert(resp.cert);
            if (valid) {
              write(K_CERT, resp.cert);
              mem = { sig: resp.cert.sig, verified: true };
            }
          }
        } else {
          const code = resp.code || 'server_error';
          write(K_SERVER, { active: false, code, message: errText(code, resp.message), at: Date.now() });
        }
      }
    } catch { /* çevrimdışı: imzalı belge süresi dolana kadar geçerli */ }
  })();

  try {
    await refreshPromise;
  } finally {
    refreshPromise = null;
  }
  const st = evaluate();
  if (!st.ok && onInvalid) { try { onInvalid(st); } catch { /* yok */ } }
  return st;
}

// Cihaz değişikliği talebi gönder (yönetici paneline düşer).
export async function requestDeviceChange() {
  const cert = getCert();
  if (!cert) return { ok: false, code: 'none' };
  if (navigator.onLine === false) return { ok: false, code: 'offline', message: ERROR_MESSAGES.offline };
  try {
    const resp = await callServer({
      action: 'request_device_reset', key: cert.payload.key, deviceId: getDeviceId(), deviceInfo: deviceInfo(),
    });
    return resp && resp.ok ? { ok: true } : { ok: false, code: (resp && resp.code) || 'server_error', message: errText(resp && resp.code, resp && resp.message) };
  } catch {
    return { ok: false, code: 'offline', message: ERROR_MESSAGES.offline };
  }
}

export function licenseKeyOf() {
  const cert = getCert();
  return cert && cert.payload ? cert.payload.key : '';
}

export function clearLicenseLocal() {
  [K_CERT, K_CLOCK, K_SERVER, K_ONLINE].forEach((k) => LS.removeItem(k));
  mem = { sig: null, verified: null };
}

// Yalnızca belgeyi kaldırır; saat korumasını korur.
export function clearCertOnly() {
  [K_CERT, K_SERVER, K_ONLINE].forEach((k) => LS.removeItem(k));
  mem = { sig: null, verified: null };
}
