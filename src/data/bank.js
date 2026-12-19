// 2000 soruluk banka ve 1000 levhalık katalog yükleyicisi.
// IndexedDB + bellek önbelleği kullanır; UI'ı kilitlememek için arka planda yüklenir.
import { QUESTIONS } from './questions.js';
import { SIGNS } from './signs.js';

const Q_PARTS = 4;
const S_PARTS = 4;
const VERSION = 1;
const DB_NAME = 'ea-bank';
const STORE = 'parts';
const CACHE_KEY = 'bank-v' + VERSION;

export const TR2KEY = {
  'Trafik ve Çevre': 'traffic',
  'İlk Yardım': 'firstaid',
  'Araç Tekniği ve Motor': 'vehicle',
  'Trafik Adabı': 'etiquette',
};

export const SIGN_GROUP_MAP = {
  'Tehlike Uyarı': { cat: 'tehlike', ptype: 'warning' },
  'Trafik Tanzim': { cat: 'tanzim', ptype: 'prohibit' },
  'Bilgi': { cat: 'bilgi', ptype: 'info' },
  'Duraklama ve Park Etme': { cat: 'park', ptype: 'park' },
  'Otoyol/Yönlendirme': { cat: 'otoyol', ptype: 'info' },
  'Yatay İşaretlemeler': { cat: 'yatay', ptype: 'line' },
  'Işıklı/Zabıta İşaretleri': { cat: 'isik', ptype: 'light' },
  'Varyasyon/Ek Paneller': { cat: 'panel', ptype: 'info' },
};

export const bankState = { loaded: false, ok: false, questions: 0, signs: 0, error: null };

function slug(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) { reject(new Error('IndexedDB yok')); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB açılamadı'));
  });
}

async function idbGet(key) {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch { return null; }
}

async function idbSet(key, value) {
  try {
    const db = await openDb();
    await new Promise((resolve) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch { /* önbellek yoksa sorun değil */ }
}

async function fetchJson(url) {
  const res = await fetch(url, { cache: 'force-cache' });
  if (!res.ok) throw new Error(url + ' → HTTP ' + res.status);
  return res.json();
}

function mergeBank(qParts, sParts) {
  const existingQ = new Set(QUESTIONS.map((q) => q.id));
  const existingS = new Set(SIGNS.map((s) => s.id));
  let qCount = 0;
  let sCount = 0;
  for (const part of qParts) {
    for (const raw of part) {
      if (!raw || existingQ.has(raw.id)) continue;
      existingQ.add(raw.id);
      QUESTIONS.push({
        id: raw.id,
        cat: TR2KEY[raw.category] || 'traffic',
        topic: slug(raw.topic),
        topicName: raw.topic,
        d: Number(raw.difficulty) || 2,
        year: undefined,
        text: raw.question,
        o: raw.options,
        a: raw.answerIndex,
        ex: raw.explanation,
        source: 'ozgun',
        bank: true,
        updated: '2026-12-18',
      });
      if (!bankState._bankIds) bankState._bankIds = new Set();
      bankState._bankIds.add(raw.id);
      qCount++;
    }
  }
  let idx = 0;
  for (const part of sParts) {
    for (const raw of part) {
      idx++;
      const id = 'sg' + idx;
      if (!raw || existingS.has(id)) continue;
      existingS.add(id);
      const meta = SIGN_GROUP_MAP[raw.group] || { cat: 'bilgi', ptype: 'info' };
      SIGNS.push({
        id,
        code: raw.code,
        name: raw.name,
        group: raw.group,
        description: raw.description,
        ruleTip: raw.ruleTip,
        imageUrl: raw.imageUrl,
        catalog: true,
        cat: meta.cat,
        ptype: meta.ptype,
        glyph: raw.code,
        meaning: raw.description,
        duty: raw.ruleTip,
        usage: `“${raw.group}” grubunda yer alan bu levha yol kullanıcılarını bilgilendirir.`,
        scenario: `“${raw.name}” levhasını gören sürücü şunu yapar: ${raw.ruleTip}`,
        exam: `Sınavda “${raw.name}” levhasının anlamı veya gerektirdiği davranış sorulabilir.`,
      });
      sCount++;
    }
  }
  bankState.questions = qCount;
  bankState.signs = sCount;
  bankState._signStartIdx = bankState._signStartIdx || 1;
}

let loading = null;

export function loadBank() {
  if (loading) return loading;
  loading = (async () => {
    try {
      let cached = await idbGet(CACHE_KEY);
      if (!cached || !Array.isArray(cached.q) || cached.q.length !== Q_PARTS || !Array.isArray(cached.s) || cached.s.length !== S_PARTS) {
        const qUrls = Array.from({ length: Q_PARTS }, (_, i) => `/src/data/questions/questions-part-${i + 1}.json`);
        const sUrls = Array.from({ length: S_PARTS }, (_, i) => `/src/data/signs/signs-part-${i + 1}.json`);
        const all = await Promise.all([...qUrls, ...sUrls].map(fetchJson));
        cached = { q: all.slice(0, Q_PARTS), s: all.slice(Q_PARTS) };
        idbSet(CACHE_KEY, cached);
      }
      mergeBank(cached.q, cached.s);
      bankState.loaded = true;
      bankState.ok = true;
    } catch (err) {
      console.error('Banka yüklenemedi:', err);
      bankState.loaded = true;
      bankState.ok = false;
      bankState.error = String(err && err.message ? err.message : err);
    }
    window.dispatchEvent(new CustomEvent('ea-bank-ready', { detail: { ...bankState } }));
    return bankState;
  })();
  return loading;
}

export const isBankQuestion = (id) => !!(bankState._bankIds && bankState._bankIds.has(id));
