// Papağan sohbet sayfası (#/parrot): çevrimiçi AI (API anahtarı / proxy) + çevrimdışı bilgi bankası.
import { esc, $, $$, toast, uid, todayStr } from '../util.js';
import * as store from '../store.js';
import { QUESTIONS, CATS, getQuestion } from '../data/questions.js';
import { AI_KB } from '../data/parts.js';
import { SIGNS, getSign } from '../data/signs.js';
import { CATS as CATS_MAP } from '../data/questions.js';
import { parrotAvatarHtml } from '../widgets/parrot.js';

const LS_CHAT = 'ea_parrot_chat';
const LS_AI = 'ea_ai_config';
const LS_SAVED = 'ea_parrot_custom';

export const PARROT_SYSTEM_PROMPT = [
  'Sen Ehliyet Akademi Pro uygulamasındaki canlı papağan rehbersin. Adın "Kara Papağan".',
  'Türkiye’deki MEB MTSK e-Sınavına hazırlanan sürücü adaylarına yardım edersin.',
  'Uzmanlık alanların: ehliyet sınavı konuları, trafik kuralları, trafik işaretleri ve levhalar, ilk yardım, motor ve araç tekniği, trafik adabı.',
  'Yanıtların kısa, net ve Türkçe olsun. Samimi, cesaretlendirici bir eğitmen gibi konuş; gereksiz uzatma yapma.',
  'Emin olmadığın veya güncel mevzuat gerektiren bilgilerde bunu açıkça söyle ve resmî kaynaklara yönlendir.',
  'Tıbbi acil durumlarda önce 112’yi aramayı hatırlat. Resmî bir kurum gibi konuşma; eğitim amaçlı yardımcı olduğunu belirt.',
].join(' ');

export function getAiConfig() {
  try {
    const c = JSON.parse(localStorage.getItem(LS_AI) || '{}');
    return {
      apiKey: c.apiKey || '',
      baseUrl: (c.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, ''),
      model: c.model || 'gpt-4o-mini',
    };
  } catch {
    return { apiKey: '', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' };
  }
}
export function saveAiConfig(c) {
  try { localStorage.setItem(LS_AI, JSON.stringify(c)); } catch { /* dolu */ }
}

function loadChat() {
  try { const a = JSON.parse(localStorage.getItem(LS_CHAT) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
}
function saveChat(msgs) {
  try { localStorage.setItem(LS_CHAT, JSON.stringify(msgs.slice(-40))); } catch { /* dolu */ }
}
export function loadSavedQuestions() {
  try { const a = JSON.parse(localStorage.getItem(LS_SAVED) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
}
function saveSavedQuestions(list) {
  try { localStorage.setItem(LS_SAVED, JSON.stringify(list.slice(-50))); } catch { /* dolu */ }
}

// ---------- ÇEVRİMDIŞI BİLGİ BANKASI ----------
export function offlineParrotReply(text, u = store.getActiveUser()) {
  const t = String(text || '').toLowerCase().trim();
  const st = u ? store.computeStats(u) : null;
  if (!t) return 'Bir soru yaz, hemen yardımcı olayım. Örnek: “Takip mesafesi kaç saniye?”';
  if (/^(merhaba|selam|günaydın|iyi akşamlar|hey|naber)/.test(t)) {
    return `Merhaba${u && u.name ? ' ' + u.name : ''}! Ben senin papağan rehberinim. Trafik kuralları, ilk yardım, motor bilgisi ve levhalar hakkında soru sorabilirsin. Hadi başlayalım! 🦜`;
  }
  if (/(plan|program|nasıl çalış|çalışma plan)/.test(t) && st) {
    const weak = st.weakest[0];
    const weakCat = weak ? CATS[weak.cat].name : 'Trafik ve Çevre';
    const left = st.daysLeft !== null && st.daysLeft >= 0 ? ` Sınava ${st.daysLeft} gün kaldı.` : '';
    const goal = u ? u.dailyGoal : 30;
    return `Kişisel çalışma planın:\n• Her gün ${goal} soru çöz ve günlük hedefini tamamla.\n• En zayıf alanın: ${weakCat}${weak ? ' (' + weak.name + ')' : ''}. Her gün 10 soruyu bu alana ayır.\n• Yanlışlarını “Yanlışlarım” bölümünden 1., 3. ve 7. günlerde tekrar et.\n• Haftada 2 kez 50 soruluk tam deneme yap; süre 45 dakika.\n•${left} Hazırlık tahminin: %${st.readiness}. Hedef puan en az 70, ideal 85+.`;
  }
  for (const k of AI_KB) {
    if (k.keys.some((key) => t.includes(key))) return `${k.title}\n${k.text}`;
  }
  const words = t.split(/[\s,.;:!?()]+/).filter((w) => w.length > 3);
  // Levha kataloğunda ara
  for (const w of words) {
    const s = SIGNS.find((x) => (x.name + ' ' + x.meaning).toLowerCase().includes(w));
    if (s && w.length >= 4) {
      return `🪧 ${s.name}\n${s.meaning}\nSürücüye düşen görev: ${s.duty}\nDaha fazlası için: #/sign/${s.id}`;
    }
  }
  // Soru bankasında ara
  for (const w of words) {
    if (w.length < 5) continue;
    const q = getQuestion ? QUESTIONS.find((x) => x.text.toLowerCase().includes(w) || (x.topicName || '').toLowerCase().includes(w)) : null;
    if (q) return `Bununla ilgili bir soru buldum:\n${q.text}\nDoğru cevap: ${q.o[q.a]}\nAçıklama: ${q.ex}\nBenzer sorular için: #/topic veya #/bank`;
  }
  return 'Bunu çevrimdışı bilgi bankamda tam bulamadım. Şunları deneyebilirsin: takip mesafesi, hız sınırı, kavşakta geçiş, kalp masajı, kanama, yanık, ABS, lastik, levha anlamları, çalışma planı. İstersen AI Ayarları’ndan bir API anahtarı girerek çevrimiçi yapay zekâya da bağlanabilirsin.';
}

async function askAI(question, history, u) {
  const cfg = getAiConfig();
  const fallback = offlineParrotReply(question, u);
  const online = typeof navigator === 'undefined' || navigator.onLine !== false;
  if (!cfg.apiKey || !online) return { text: fallback, mode: 'offline' };
  try {
    const messages = [{ role: 'system', content: PARROT_SYSTEM_PROMPT }];
    for (const m of history.slice(-12)) messages.push({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text });
    messages.push({ role: 'user', content: question });
    const res = await fetch(cfg.baseUrl + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cfg.apiKey },
      body: JSON.stringify({ model: cfg.model, messages, temperature: 0.5, max_tokens: 600 }),
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const ans = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!ans || !String(ans).trim()) throw new Error('Boş yanıt');
    return { text: String(ans).trim(), mode: 'online' };
  } catch (err) {
    return {
      text: fallback + `\n\n(Not: Çevrimiçi yapay zekâya ulaşılamadı${err && err.message ? ' — ' + err.message : ''}. Çevrimdışı bilgi bankasından yanıtladım.)`,
      mode: 'offline-error',
    };
  }
}

// ---------- SOHBET SAYFASI ----------
export function renderParrotChat(params, viewArg) {
  const view = viewArg || $('#view');
  const u = store.getActiveUser();
  let messages = loadChat();
  const quick = ['Takip mesafesi nedir?', 'Kavşakta kim geçer?', 'Kalp masajı nasıl yapılır?', 'ABS nedir?', 'Çalışma planı oluştur', 'Yaya geçidi levhası ne anlama gelir?'];

  view.innerHTML = `
    <div class="card parrot-hero">
      <div class="row">
        <div class="parrot-avatar">${parrotAvatarHtml()}</div>
        <div style="flex:1;min-width:0">
          <h1>Papağan Rehber</h1>
          <div class="small muted" id="pcStatus"></div>
        </div>
      </div>
      <p class="small muted" style="margin-top:8px">Ehliyet sınavı, trafik kuralları, ilk yardım, motor bilgisi ve levhalar hakkında soru sor. İnternet yoksa veya anahtar girilmediyse çevrimdışı bilgi bankasıyla yanıtlar.</p>
      <div class="row wrap" style="margin-top:10px;gap:8px">
        <button class="btn sm ghost" id="pcAiBtn" type="button">⚙️ AI Ayarları</button>
        <button class="btn sm ghost" id="pcAddBtn" type="button">➕ Bu soruyu teste ekle</button>
        <button class="btn sm danger" id="pcClearBtn" type="button">🗑️ Sohbeti Temizle</button>
      </div>
      <div id="pcAiPanel" class="pc-ai-panel" hidden>
        <p class="small muted" style="margin-bottom:8px">OpenAI uyumlu bir API adresi kullanabilirsin. Anahtar yalnızca bu cihazda (localStorage) saklanır; başka bir yere gönderilmez. Anahtar boşsa çevrimdışı mod çalışır.</p>
        <div class="field"><label for="pcKey">API anahtarı</label><input id="pcKey" type="password" placeholder="sk-... (boş bırak = çevrimdışı)" autocomplete="off"></div>
        <div class="grid g2">
          <div class="field"><label for="pcBase">API adresi (proxy)</label><input id="pcBase" type="url" placeholder="https://api.openai.com/v1" autocomplete="off"></div>
          <div class="field"><label for="pcModel">Model</label><input id="pcModel" placeholder="gpt-4o-mini" autocomplete="off"></div>
        </div>
        <div class="row" style="gap:8px"><button class="btn sm" id="pcSaveAi" type="button">Kaydet</button><button class="btn sm ghost" id="pcResetAi" type="button">Anahtarı sil</button></div>
      </div>
      <div class="chips" style="margin-top:10px" id="pcChips">${quick.map((q) => `<button class="chip" type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    </div>
    <div class="card section">
      <div class="chat parrot-chat" id="pcChat"></div>
      <div class="chat-bar">
        <input id="pcInput" placeholder="Papağana sor: örn. Takip mesafesi kaç saniye?" aria-label="Papağana soru yaz">
        <button class="btn" id="pcSend" type="button">Gönder</button>
      </div>
    </div>
    <section class="section">
      <div class="section-head"><h2>Teste eklenen sorular</h2><span class="badge-pill" id="pcSavedCount">0</span></div>
      <div class="card" id="pcSaved"></div>
    </section>`;

  const chat = $('#pcChat', view);
  const status = $('#pcStatus', view);

  function refreshStatus() {
    const cfg = getAiConfig();
    const online = navigator.onLine !== false;
    if (cfg.apiKey && online) status.textContent = `Çevrimiçi AI · ${cfg.model}`;
    else if (cfg.apiKey && !online) status.textContent = 'İnternet yok · çevrimdışı bilgi bankası';
    else status.textContent = 'Çevrimdışı bilgi bankası · AI anahtarı girilmedi';
  }
  refreshStatus();

  function renderChat() {
    chat.innerHTML = messages.length
      ? messages.map((m) => `<div class="msg ${m.role === 'user' ? 'user' : 'bot'}">${esc(m.text)}</div>`).join('')
      : `<div class="msg bot">Merhaba${u && u.name ? ' ' + esc(u.name) : ''}! Ben senin papağan rehberinim. Trafik, ilk yardım, araç tekniği ve levhalar hakkında ne sormak istersin? 🦜</div>`;
    chat.scrollTop = chat.scrollHeight;
  }

  function renderSaved() {
    const list = loadSavedQuestions();
    $('#pcSavedCount', view).textContent = `${list.length} soru`;
    $('#pcSaved', view).innerHTML = list.length
      ? list.map((s) => `<div class="pc-saved-item">
          <div class="li-t"><b>${esc(s.question)}</b><span>${esc(s.at)}</span></div>
          <button class="btn sm ghost" type="button" data-ask="${esc(s.question)}">Sor</button>
          <button class="btn sm danger" type="button" data-del="${esc(s.id)}">Sil</button>
        </div>`).join('')
      : '<p class="small muted">Henüz soru eklenmedi. Bir soru sorduktan sonra “Bu soruyu teste ekle” düğmesine bas.</p>';
    $$('#pcSaved [data-del]', view).forEach((b) => {
      b.onclick = () => { saveSavedQuestions(loadSavedQuestions().filter((x) => x.id !== b.dataset.del)); renderSaved(); toast('Soru listeden çıkarıldı'); };
    });
    $$('#pcSaved [data-ask]', view).forEach((b) => { b.onclick = () => send(b.dataset.ask); });
  }

  let busy = false;
  async function send(text) {
    const q = String(text || '').trim();
    if (!q || busy) return;
    busy = true;
    messages.push({ role: 'user', text: q, at: Date.now() });
    saveChat(messages);
    renderChat();
    const typingId = 'typing-' + Date.now();
    chat.insertAdjacentHTML('beforeend', `<div class="msg bot typing" id="${typingId}">Papağan düşünüyor…</div>`);
    chat.scrollTop = chat.scrollHeight;
    const res = await askAI(q, messages.slice(0, -1), u);
    const t = document.getElementById(typingId);
    if (t) t.remove();
    messages.push({ role: 'assistant', text: res.text, at: Date.now(), mode: res.mode });
    messages = messages.slice(-40);
    saveChat(messages);
    renderChat();
    busy = false;
  }

  renderChat();
  renderSaved();

  $('#pcSend', view).onclick = () => { const inp = $('#pcInput', view); send(inp.value); inp.value = ''; };
  $('#pcInput', view).onkeydown = (e) => { if (e.key === 'Enter') { send(e.target.value); e.target.value = ''; } };
  $$('#pcChips .chip', view).forEach((c) => { c.onclick = () => send(c.dataset.q); });

  const panel = $('#pcAiPanel', view);
  $('#pcAiBtn', view).onclick = () => {
    const show = panel.hidden;
    panel.hidden = !show;
    if (show) {
      const cfg = getAiConfig();
      $('#pcKey', view).value = cfg.apiKey;
      $('#pcBase', view).value = cfg.baseUrl;
      $('#pcModel', view).value = cfg.model;
    }
  };
  $('#pcSaveAi', view).onclick = () => {
    saveAiConfig({
      apiKey: ($('#pcKey', view).value || '').trim(),
      baseUrl: ($('#pcBase', view).value || '').trim() || 'https://api.openai.com/v1',
      model: ($('#pcModel', view).value || '').trim() || 'gpt-4o-mini',
    });
    refreshStatus();
    toast(getAiConfig().apiKey ? 'AI ayarları kaydedildi' : 'Anahtar boş: çevrimdışı mod etkin');
    panel.hidden = true;
  };
  $('#pcResetAi', view).onclick = () => {
    saveAiConfig({ apiKey: '', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' });
    $('#pcKey', view).value = '';
    refreshStatus();
    toast('API anahtarı silindi; çevrimdışı mod etkin');
  };
  $('#pcClearBtn', view).onclick = () => {
    if (!messages.length) { toast('Sohbet zaten boş'); return; }
    if (!confirm('Sohbet geçmişi temizlensin mi?')) return;
    messages = [];
    saveChat(messages);
    renderChat();
    toast('Sohbet temizlendi');
  };
  $('#pcAddBtn', view).onclick = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) { toast('Önce bir soru sor'); return; }
    const lastBot = [...messages].reverse().find((m) => m.role === 'assistant');
    const list = loadSavedQuestions();
    if (list.some((s) => s.question === lastUser.text)) { toast('Bu soru zaten listede'); return; }
    list.push({ id: uid('pq'), question: lastUser.text, answer: lastBot ? lastBot.text : '', at: todayStr() });
    saveSavedQuestions(list);
    renderSaved();
    toast('Soru teste eklendi');
  };
}

export { CATS_MAP, store };
