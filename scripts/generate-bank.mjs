#!/usr/bin/env node
// 2000 soru + 1000 levha üretir ve doğrular.
// Kullanım:
//   node scripts/generate-bank.mjs          -> JSON parçalarını üretir + doğrular
//   node scripts/generate-bank.mjs --check  -> yalnızca mevcut dosyaları doğrular
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSigns } from './bank/signs-data.mjs';
import { BATTERY } from './bank/batteries.mjs';
import { POOLS } from './bank/pools.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const QDIR = path.join(root, 'src/data/questions');
const SDIR = path.join(root, 'src/data/signs');
const CATEGORIES = ['Trafik ve Çevre', 'İlk Yardım', 'Araç Tekniği ve Motor', 'Trafik Adabı'];
const CAT_KEY = { traffic: 'Trafik ve Çevre', firstaid: 'İlk Yardım', vehicle: 'Araç Tekniği ve Motor', etiquette: 'Trafik Adabı' };
const GROUPS = ['Tehlike Uyarı', 'Trafik Tanzim', 'Bilgi', 'Duraklama ve Park Etme', 'Otoyol/Yönlendirme', 'Yatay İşaretlemeler', 'Işıklı/Zabıta İşaretleri', 'Varyasyon/Ek Paneller'];
const COUNTS = { traffic: 800, firstaid: 500, vehicle: 400, etiquette: 300 };
const Q_PARTS = 4;
const S_PARTS = 4;

// Deterministik rastgele sayı üretici
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261218);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const norm = (s) => String(s).toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
const keyOf = (text, options) => norm(text) + '|' + options.map(norm).sort().join('|');

function shuffleOptions(correct, wrongs) {
  const opts = [correct, ...wrongs];
  for (let i = opts.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]];
  }
  return { options: opts, answerIndex: opts.indexOf(correct) };
}

async function main() {
  if (process.argv.includes('--check')) {
    const ok = validateOutputs();
    process.exit(ok ? 0 : 1);
  }
  fs.mkdirSync(QDIR, { recursive: true });
  fs.mkdirSync(SDIR, { recursive: true });

  // 1) LEVHALAR
  const signs = buildSigns(125);
  const signParts = Array.from({ length: S_PARTS }, () => []);
  signs.forEach((s, i) => {
    signParts[i % S_PARTS].push({
      code: s.code, name: s.name, group: s.group, description: s.description, ruleTip: s.ruleTip, imageUrl: s.imageUrl,
    });
  });
  signParts.forEach((part, i) => {
    fs.writeFileSync(path.join(SDIR, `signs-part-${i + 1}.json`), JSON.stringify(part, null, 1) + '\n');
  });

  // 2) SORULAR
  const out = { traffic: [], firstaid: [], vehicle: [], etiquette: [] };
  const seen = new Set();
  const legacy = (await import('../src/data/questions.js')).QUESTIONS.map((q) => norm(q.text));
  const legacySet = new Set(legacy);

  function push(cat, topic, text, options, answerIndex, explanation, difficulty) {
    if (!text || !explanation || options.length !== 4) return false;
    if (answerIndex < 0 || answerIndex > 3) return false;
    if (new Set(options.map(norm)).size !== 4) return false;
    const k = keyOf(text, options);
    if (seen.has(k) || legacySet.has(norm(text))) return false;
    seen.add(k);
    out[cat].push({ category: CAT_KEY[cat], topic, question: text, options, answerIndex, explanation, difficulty });
    return true;
  }
  function pushMcq(cat, topic, text, correct, wrongs, explanation, difficulty) {
    if (seen.has(keyOf(text, [correct, ...wrongs]))) return false;
    const { options, answerIndex } = shuffleOptions(correct, wrongs);
    return push(cat, topic, text, options, answerIndex, explanation, difficulty);
  }

  // 2a) Açık yazılmış sorular
  for (const [cat, topic, q, correct, wrongs, ex, diff] of BATTERY) {
    pushMcq(cat, topic, q, correct, wrongs, ex, diff);
  }

  // 2b) Levhalardan türetilen trafik soruları (anlam + davranış)
  const meaningSigns = signs.filter((_, i) => i % 5 === 0); // 200 levha
  for (const s of meaningSigns) {
    const others = [];
    while (others.length < 3) {
      const o = pick(signs);
      if (o.code !== s.code && !others.includes(o)) others.push(o);
    }
    pushMcq('traffic', 'Trafik levhaları', `“${s.name}” levhasının anlamı aşağıdakilerden hangisidir?`, s.description,
      others.map((o) => o.description), `${s.name}: ${s.ruleTip}`, 2);
  }
  const ruleSigns = signs.filter((_, i) => i % 7 === 2); // ~143 levha
  for (const s of ruleSigns) {
    const others = [];
    while (others.length < 3) {
      const o = pick(signs);
      if (o.code !== s.code && !others.includes(o)) others.push(o);
    }
    pushMcq('traffic', 'Trafik levhaları', `“${s.name}” levhasını gören sürücü nasıl davranmalıdır?`, s.ruleTip,
      others.map((o) => o.ruleTip), `${s.name}: ${s.description}`, 2);
  }

  // 2c) Davranış havuzlarından çeşitlendirilmiş sorular
  const dogruStems = [
    (t) => `“${t}” konusunda aşağıdakilerden hangisi doğru davranıştır?`,
    (t) => `“${t}” ile ilgili aşağıdaki davranışlardan hangisi doğrudur?`,
    (t) => `“${t}” konusunda sürücünün yapması gereken doğru davranış hangisidir?`,
    (t) => `Aşağıdakilerden hangisi “${t}” açısından doğru bir davranıştır?`,
  ];
  const yanlisStems = [
    (t) => `“${t}” konusunda aşağıdakilerden hangisi yanlış bir davranıştır?`,
    (t) => `“${t}” ile ilgili aşağıdaki davranışlardan hangisi yanlıştır?`,
    (t) => `Aşağıdakilerden hangisi “${t}” açısından hatalı bir davranıştır?`,
    (t) => `“${t}” konusunda yapılmaması gereken davranış hangisidir?`,
  ];
  for (const cat of Object.keys(out)) {
    const pools = POOLS[cat];
    let guard = 0;
    while (out[cat].length < COUNTS[cat] && guard < 200000) {
      guard++;
      const p = pick(pools);
      const kind = rnd() < 0.55 ? 'dogru' : 'yanlis';
      if (kind === 'dogru') {
        const correct = pick(p.c);
        const wrongs = [];
        while (wrongs.length < 3) { const w = pick(p.w); if (!wrongs.includes(w) && w !== correct) wrongs.push(w); }
        const text = pick(dogruStems)(p.topic);
        const ex = `Doğru davranış: ${correct}. Bu davranış “${p.topic}” konusunda beklenen davranıştır.`;
        pushMcq(cat, p.topic, text, correct, wrongs, ex, 2);
      } else {
        const wrong = pick(p.w);
        const goods = [];
        while (goods.length < 3) { const c = pick(p.c); if (!goods.includes(c) && c !== wrong) goods.push(c); }
        const text = pick(yanlisStems)(p.topic);
        const ex = `“${wrong}” yanlış bir davranıştır. Doğrusu: ${pick(p.c)}.`;
        pushMcq(cat, p.topic, text, wrong, goods, ex, 3);
      }
    }
    if (out[cat].length < COUNTS[cat]) {
      console.error(`HATA: ${cat} için yeterli tekil soru üretilemedi (${out[cat].length}/${COUNTS[cat]}).`);
      process.exit(1);
    }
    out[cat] = out[cat].slice(0, COUNTS[cat]);
  }

  // 2d) Kategorileri karıştır ve 4 parçaya böl
  const mixed = [];
  const idx = { traffic: 0, firstaid: 0, vehicle: 0, etiquette: 0 };
  const order = ['traffic', 'firstaid', 'vehicle', 'etiquette'];
  while (mixed.length < 2000) {
    for (const cat of order) {
      if (idx[cat] < out[cat].length) mixed.push(out[cat][idx[cat]++]);
    }
  }
  const parts = Array.from({ length: Q_PARTS }, () => []);
  mixed.forEach((q, i) => {
    q.id = 'b' + String(i + 1).padStart(4, '0');
    parts[Math.floor(i / 500)].push({
      id: q.id, category: q.category, topic: q.topic, question: q.question,
      options: q.options, answerIndex: q.answerIndex, explanation: q.explanation, difficulty: q.difficulty,
    });
  });
  parts.forEach((part, i) => {
    const fixed = part.map(({ id, category, topic, question, options, answerIndex, explanation, difficulty }) => ({
      id, category, topic, question, options, answerIndex, explanation, difficulty,
    }));
    fs.writeFileSync(path.join(QDIR, `questions-part-${i + 1}.json`), JSON.stringify(fixed, null, 1) + '\n');
  });

  console.log(`Üretildi: ${mixed.length} soru (${Q_PARTS} parça) ve ${signs.length} levha (${S_PARTS} parça).`);
  const ok = validateOutputs();
  process.exit(ok ? 0 : 1);
}

function validateOutputs() {
  const errors = [];
  let totalQ = 0;
  const ids = new Set();
  const keys = new Set();
  const stems = new Set();
  const catCount = {};
  const partCounts = [];
  for (let i = 1; i <= Q_PARTS; i++) {
    const file = path.join(QDIR, `questions-part-${i}.json`);
    if (!fs.existsSync(file)) { errors.push('Eksik dosya: ' + file); continue; }
    let arr;
    try { arr = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { errors.push(`JSON hatası ${file}: ${e.message}`); continue; }
    if (!Array.isArray(arr)) { errors.push('Dizi değil: ' + file); continue; }
    partCounts.push(arr.length);
    totalQ += arr.length;
    for (const q of arr) {
      const tag = `[${path.basename(file)}:${q && q.id}]`;
      if (!q || typeof q !== 'object') { errors.push('Geçersiz soru kaydı ' + tag); continue; }
      for (const f of ['id', 'category', 'topic', 'question', 'explanation']) {
        if (typeof q[f] !== 'string' || !q[f].trim()) errors.push(`Eksik/boş alan ${f} ${tag}`);
      }
      if (ids.has(q.id)) errors.push('ID tekrarı: ' + q.id); else ids.add(q.id);
      if (!CATEGORIES.includes(q.category)) errors.push(`Geçersiz kategori (${q.category}) ${tag}`);
      catCount[q.category] = (catCount[q.category] || 0) + 1;
      if (!Array.isArray(q.options) || q.options.length !== 4) errors.push('Şık sayısı 4 değil ' + tag);
      else {
        if (q.options.some((o) => typeof o !== 'string' || !o.trim())) errors.push('Boş şık ' + tag);
        if (new Set(q.options.map((o) => norm(o))).size !== 4) errors.push('Aynı şık tekrarı ' + tag);
      }
      if (!Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex > 3) errors.push('answerIndex 0-3 dışında ' + tag);
      if (!Number.isInteger(q.difficulty) || q.difficulty < 1 || q.difficulty > 5) errors.push('difficulty 1-5 dışında ' + tag);
      const k = keyOf(q.question || '', q.options || []);
      if (keys.has(k)) errors.push('Aynı soru+şık tekrarı ' + tag); else keys.add(k);
      stems.add(norm(q.question || ''));
    }
  }
  if (totalQ !== 2000) errors.push(`Toplam soru 2000 değil: ${totalQ}`);
  if (partCounts.some((n) => n !== 500)) errors.push('Her soru parçası 500 olmalı: ' + partCounts.join(','));
  for (const c of CATEGORIES) if (!catCount[c]) errors.push('Kategoride soru yok: ' + c);

  let totalS = 0;
  const codes = new Set();
  const names = new Set();
  const groups = {};
  const sPartCounts = [];
  for (let i = 1; i <= S_PARTS; i++) {
    const file = path.join(SDIR, `signs-part-${i}.json`);
    if (!fs.existsSync(file)) { errors.push('Eksik dosya: ' + file); continue; }
    let arr;
    try { arr = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { errors.push(`JSON hatası ${file}: ${e.message}`); continue; }
    if (!Array.isArray(arr)) { errors.push('Dizi değil: ' + file); continue; }
    sPartCounts.push(arr.length);
    totalS += arr.length;
    for (const s of arr) {
      const tag = `[${path.basename(file)}:${s && s.code}]`;
      for (const f of ['code', 'name', 'group', 'description', 'ruleTip', 'imageUrl']) {
        if (typeof s[f] !== 'string' || !s[f].trim()) errors.push(`Eksik/boş alan ${f} ${tag}`);
      }
      if (codes.has(s.code)) errors.push('Levha kodu tekrarı: ' + s.code); else codes.add(s.code);
      if (names.has(s.name)) errors.push('Levha adı tekrarı: ' + s.name); else names.add(s.name);
      if (!GROUPS.includes(s.group)) errors.push(`Geçersiz levha grubu (${s.group}) ${tag}`);
      groups[s.group] = (groups[s.group] || 0) + 1;
      if (!fs.existsSync(path.join(root, s.imageUrl))) errors.push(`Levha görseli yok (${s.imageUrl}) ${tag}`);
    }
  }
  if (totalS !== 1000) errors.push(`Toplam levha 1000 değil: ${totalS}`);
  if (sPartCounts.some((n) => n !== 250)) errors.push('Her levha parçası 250 olmalı: ' + sPartCounts.join(','));
  for (const g of GROUPS) if (groups[g] !== 125) errors.push(`Grup 125 kayıt olmalı (${g}: ${groups[g] || 0})`);

  console.log('--- Doğrulama raporu ---');
  console.log(`Sorular: ${totalQ} | benzersiz ID: ${ids.size} | benzersiz soru+şık: ${keys.size} | farklı soru metni: ${stems.size}`);
  console.log('Kategoriler: ' + Object.entries(catCount).map(([k, v]) => `${k}=${v}`).join(' | '));
  console.log(`Levhalar: ${totalS} | grup dağılımı: ` + Object.entries(groups).map(([k, v]) => `${k}=${v}`).join(' | '));
  if (errors.length) {
    console.error(`HATA: ${errors.length} doğrulama sorunu bulundu:`);
    errors.slice(0, 40).forEach((e) => console.error(' - ' + e));
    if (errors.length > 40) console.error(` ... ve ${errors.length - 40} hata daha`);
    return false;
  }
  console.log('Doğrulama BAŞARILI: ID tekrarı yok, tüm sorularda 4 şık ve answerIndex 0-3 geçerli.');
  return true;
}

await main();
