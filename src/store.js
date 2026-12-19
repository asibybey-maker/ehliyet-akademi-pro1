import { todayStr, addDays, uid } from './util.js';
import { QUESTIONS, CATS } from './data/questions.js';
import { BADGES } from './data/gamification.js';

const LS = window.localStorage;
const K_USERS = 'ea_users';
const K_ACTIVE = 'ea_active';
const K_SETTINGS = 'ea_settings';
const UKEY = (id) => 'ea_u_' + id;

const read = (k, def) => {
  try { const v = LS.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; }
};
const write = (k, v) => { try { LS.setItem(k, JSON.stringify(v)); } catch { /* dolu */ } };

const DEFAULT_SETTINGS = {
  theme: 'dark', fontSize: 'normal', sound: true, anim: true,
  notify: false, notifyTime: '20:00', lang: 'tr',
};

export let settings = { ...DEFAULT_SETTINGS, ...read(K_SETTINGS, {}) };
export function saveSettings(patch) {
  settings = { ...settings, ...patch };
  write(K_SETTINGS, settings);
  applySettings();
}
export function applySettings() {
  const root = document.documentElement;
  const theme = settings.theme === 'system'
    ? (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
    : settings.theme;
  root.dataset.theme = theme;
  root.dataset.font = settings.fontSize;
  root.dataset.anim = settings.anim ? 'on' : 'off';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'light' ? '#f4f7fb' : '#0b1220');
}

function defaultDaily() {
  return { date: todayStr(), solved: 0, correct: 0, timeSec: 0, cat_traffic: 0, cat_firstaid: 0, cat_vehicle: 0, cat_etiquette: 0, quests: {}, signs_viewed: 0, topic_done: 0, exam_done: 0, wrong_reviewed: 0, wrong_review_ids: [] };
}

function defaultUser(id, data = {}) {
  return {
    id,
    name: data.name || 'Sürücü Adayı',
    avatar: data.avatar || '🚗',
    licenseTarget: data.licenseTarget || 'B',
    examDate: data.examDate || addDays(todayStr(), 30),
    dailyGoal: data.dailyGoal || 30,
    createdAt: todayStr(),
    isGuest: !!data.isGuest,
    answers: {},
    favorites: [],
    favTopics: [],
    favSigns: [],
    knownSigns: [],
    topicDone: {},
    wrongSrs: {},
    examHistory: [],
    activeExam: null,
    activeSim: null,
    days: {},
    daily: defaultDaily(),
    badges: [],
    simDone: [],
    faSimDone: [],
    aiChat: [],
  };
}

// ---------- kullanıcılar ----------
export function listUsers() {
  return read(K_USERS, []).map((id) => read(UKEY(id), null)).filter(Boolean);
}
export function getActiveUser() {
  const id = LS.getItem(K_ACTIVE);
  if (!id) return null;
  return read(UKEY(id), null);
}
export function createUser(data) {
  const id = uid('u');
  const u = defaultUser(id, data);
  write(UKEY(id), u);
  const ids = read(K_USERS, []);
  ids.push(id);
  write(K_USERS, ids);
  LS.setItem(K_ACTIVE, id);
  return u;
}
export function switchUser(id) {
  if (read(UKEY(id), null)) LS.setItem(K_ACTIVE, id);
}
export function deleteUser(id) {
  const ids = read(K_USERS, []).filter((x) => x !== id);
  write(K_USERS, ids);
  LS.removeItem(UKEY(id));
  if (LS.getItem(K_ACTIVE) === id) {
    if (ids.length) LS.setItem(K_ACTIVE, ids[0]);
    else LS.removeItem(K_ACTIVE);
  }
}
export function updateUser(patch) {
  const u = getActiveUser();
  if (!u) return null;
  Object.assign(u, patch);
  write(UKEY(u.id), u);
  return u;
}
export function saveUser(u) { write(UKEY(u.id), u); }

export function resetUserProgress() {
  const u = getActiveUser();
  if (!u) return;
  const fresh = defaultUser(u.id, { name: u.name, avatar: u.avatar, licenseTarget: u.licenseTarget, examDate: u.examDate, dailyGoal: u.dailyGoal });
  write(UKEY(u.id), fresh);
}

// ---------- günlük ----------
export function ensureDaily(u = getActiveUser()) {
  if (!u) return null;
  if (!u.daily || u.daily.date !== todayStr()) {
    u.daily = defaultDaily();
    saveUser(u);
  }
  return u.daily;
}

// ---------- cevap kaydı ----------
export function recordAnswer(qid, correct, elapsedSec = 0, opts = {}) {
  const u = getActiveUser();
  if (!u) return null;
  ensureDaily(u);
  const q = QUESTIONS.find((x) => x.id === qid);
  if (!q) return null;
  const today = todayStr();
  const a = u.answers[qid] || { attempts: 0, correct: 0, wrong: 0 };
  a.attempts += 1;
  if (correct) { a.correct += 1; a.lastCorrectAt = today; } else { a.wrong += 1; a.lastWrongAt = today; }
  a.lastAt = today;
  u.answers[qid] = a;

  if (!opts.noDaily) {
    const d = u.daily;
    d.solved += 1;
    if (correct) d.correct += 1;
    d['cat_' + q.cat] = (d['cat_' + q.cat] || 0) + 1;
    if (opts.topicId) d.topic_done = Math.max(d.topic_done, 1);
    if (opts.exam) d.exam_done = Math.max(d.exam_done, 1);
  }
  // günlük geçmiş (60 gün)
  const day = u.days[today] || { solved: 0, correct: 0, timeSec: 0 };
  day.solved += 1;
  if (correct) day.correct += 1;
  if (elapsedSec) day.timeSec += elapsedSec;
  u.days[today] = day;

  // aralıklı tekrar (SRS)
  if (!correct) {
    const s = u.wrongSrs[qid] || { box: 0, count: 0 };
    s.box = 0; s.due = addDays(today, 1); s.count += 1; s.lastWrongAt = today;
    u.wrongSrs[qid] = s;
  } else if (u.wrongSrs[qid]) {
    const s = u.wrongSrs[qid];
    s.box = Math.min(4, s.box + 1);
    s.due = addDays(today, [1, 3, 7, 14, 30][s.box]);
    delete s.lastWrongAt;
  }
  if (opts.wrongReview) {
    u.daily.wrong_reviewed = (u.daily.wrong_reviewed || 0) + 1;
  }
  // eski günleri temizle
  const keys = Object.keys(u.days).sort();
  if (keys.length > 90) keys.slice(0, keys.length - 90).forEach((k) => delete u.days[k]);
  saveUser(u);
  return checkBadges(u);
}

export function addStudyTime(sec) {
  const u = getActiveUser();
  if (!u || sec <= 0) return;
  ensureDaily(u);
  u.daily.timeSec += sec;
  const day = u.days[todayStr()] || { solved: 0, correct: 0, timeSec: 0 };
  day.timeSec += sec;
  u.days[todayStr()] = day;
  saveUser(u);
}

// ---------- favoriler / işaretler ----------
export function toggleFavorite(qid) {
  const u = getActiveUser();
  const i = u.favorites.indexOf(qid);
  if (i >= 0) u.favorites.splice(i, 1); else u.favorites.push(qid);
  saveUser(u);
  return i < 0;
}
export function toggleFavTopic(id) {
  const u = getActiveUser();
  const i = u.favTopics.indexOf(id);
  if (i >= 0) u.favTopics.splice(i, 1); else u.favTopics.push(id);
  saveUser(u);
  return i < 0;
}
export function toggleFavSign(id) {
  const u = getActiveUser();
  const i = u.favSigns.indexOf(id);
  if (i >= 0) u.favSigns.splice(i, 1); else u.favSigns.push(id);
  saveUser(u);
  return i < 0;
}
export function markSignViewed(id) {
  const u = getActiveUser();
  ensureDaily(u);
  if (!u.knownSigns.includes(id)) u.knownSigns.push(id);
  u.daily.signs_viewed = (u.daily.signs_viewed || 0) + 1;
  saveUser(u);
}
export function markTopicDone(id) {
  const u = getActiveUser();
  ensureDaily(u);
  u.topicDone[id] = todayStr();
  u.daily.topic_done = 1;
  saveUser(u);
  return checkBadges(u);
}

// ---------- sınav ----------
export function saveActiveExam(exam) {
  const u = getActiveUser();
  if (!u) return;
  u.activeExam = exam;
  saveUser(u);
}
export function clearActiveExam() {
  const u = getActiveUser();
  if (!u) return;
  u.activeExam = null;
  saveUser(u);
}
export function finishExam(result) {
  const u = getActiveUser();
  if (!u) return [];
  ensureDaily(u);
  const rec = { id: uid('e'), ...result };
  u.examHistory.unshift(rec);
  if (u.examHistory.length > 60) u.examHistory.length = 60;
  u.daily.exam_done = 1;
  u.activeExam = null;
  saveUser(u);
  return checkBadges(u);
}
export function saveSimProgress(patch) {
  const u = getActiveUser();
  if (!u) return;
  Object.assign(u, patch);
  saveUser(u);
}

// ---------- istatistikler ----------
export function computeStats(u = getActiveUser()) {
  const s = {
    totalSolved: 0, totalCorrect: 0, totalWrong: 0, acc: 0,
    cat: {}, topics: {}, exams: [], examCount: 0, avgScore: 0, bestScore: 0, lowestScore: 0,
    streak: 0, days: [], daily: null, dailyPct: 0, daysLeft: null,
    weakest: [], strongest: [], readiness: 0, wrongCount: 0, wrongRemaining: 0, reviewsDue: 0,
    totalTime: 0,
  };
  if (!u) return s;
  const cat = {};
  Object.keys(CATS).forEach((k) => { cat[k] = { solved: 0, correct: 0, wrong: 0, pct: 0 }; });
  const topics = {};
  for (const [qid, a] of Object.entries(u.answers || {})) {
    const q = QUESTIONS.find((x) => x.id === qid);
    if (!q) continue;
    s.totalSolved += a.correct + a.wrong;
    s.totalWrong += a.wrong;
    s.totalCorrect += a.correct;
    cat[q.cat].solved += a.correct + a.wrong;
    cat[q.cat].correct += a.correct;
    cat[q.cat].wrong += a.wrong;
    if (!topics[q.topicName]) topics[q.topicName] = { solved: 0, correct: 0, cat: q.cat };
    topics[q.topicName].solved += a.correct + a.wrong;
    topics[q.topicName].correct += a.correct;
  }
  s.cat = cat;
  const list = [];
  Object.entries(topics).forEach(([name, t]) => {
    if (t.solved >= 2) list.push({ name, cat: t.cat, pct: Math.round((t.correct / t.solved) * 100), solved: t.solved });
  });
  list.sort((a, b) => a.pct - b.pct);
  s.weakest = list.slice(0, 5);
  s.strongest = [...list].reverse().slice(0, 5);
  s.acc = s.totalSolved > 0 ? Math.round((s.totalCorrect / s.totalSolved) * 100) : 0;

  const wrongIds = Object.keys(u.answers || {}).filter((qid) => u.answers[qid].wrong > 0 && u.answers[qid].lastWrongAt && (!u.answers[qid].lastCorrectAt || u.answers[qid].lastWrongAt >= u.answers[qid].lastCorrectAt));
  s.wrongCount = Object.keys(u.answers || {}).filter((qid) => u.answers[qid].wrong > 0).length;
  s.wrongRemaining = wrongIds.length;
  const today = todayStr();
  s.reviewsDue = Object.values(u.wrongSrs || {}).filter((x) => x.due && x.due <= today).length;

  const ex = u.examHistory || [];
  s.exams = ex;
  s.examCount = ex.length;
  if (ex.length) {
    const scores = ex.map((e) => e.score);
    s.avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    s.bestScore = Math.max(...scores);
    s.lowestScore = Math.min(...scores);
  }

  // seri
  let streak = 0;
  let cur = todayStr();
  if (!u.days[cur] || u.days[cur].solved === 0) {
    const y = addDays(cur, -1);
    if (u.days[y] && u.days[y].solved > 0) cur = y;
  }
  while (u.days[cur] && u.days[cur].solved > 0) { streak++; cur = addDays(cur, -1); }
  s.streak = streak;

  // son 14 gün
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = addDays(today, -i);
    days.push({ date: d, ...(u.days[d] || { solved: 0, correct: 0, timeSec: 0 }) });
  }
  s.days = days;
  s.totalTime = Object.values(u.days || {}).reduce((a, b) => a + (b.timeSec || 0), 0);

  s.daily = u.daily && u.daily.date === today ? u.daily : defaultDaily();
  s.dailyPct = Math.min(100, Math.round((s.daily.solved / Math.max(1, u.dailyGoal || 30)) * 100));
  s.daysLeft = u.examDate ? Math.ceil((new Date(u.examDate + 'T00:00:00') - new Date(today + 'T00:00:00')) / 86400000) : null;

  // hazır olma tahmini
  const accScore = s.acc * 0.35;
  const examScore = ex.length ? s.avgScore * 0.45 : s.acc * 0.45 * 0.6;
  const coverage = Math.min(1, Object.keys(topics).length / 18) * 20;
  s.readiness = Math.min(100, Math.round(accScore + examScore + coverage));
  return s;
}

export function checkBadges(u = getActiveUser()) {
  if (!u) return [];
  const st = computeStats(u);
  const stWith = {
    totalSolved: st.totalSolved, examCount: st.examCount, bestScore: st.bestScore, streak: st.streak,
    catAcc: Object.fromEntries(Object.entries(st.cat).map(([k, v]) => [k, v.solved ? Math.round((v.correct / v.solved) * 100) : 0])),
    catTotal: Object.fromEntries(Object.entries(st.cat).map(([k, v]) => [k, v.solved])),
  };
  const newly = [];
  BADGES.forEach((b) => {
    if (!u.badges.includes(b.id) && b.check(stWith)) { u.badges.push(b.id); newly.push(b); }
  });
  if (newly.length) saveUser(u);
  return newly;
}

// ---------- yedekleme ----------
export function exportAll() {
  const users = listUsers();
  const data = { app: 'ehliyet-akademi-pro', version: 1, exportedAt: new Date().toISOString(), settings, users };
  return JSON.stringify(data, null, 2);
}
export function importAll(json) {
  const data = typeof json === 'string' ? JSON.parse(json) : json;
  if (!data || !Array.isArray(data.users)) throw new Error('Geçersiz yedek dosyası');
  const ids = [];
  data.users.forEach((u) => {
    if (!u || !u.id) return;
    write(UKEY(u.id), u);
    ids.push(u.id);
  });
  write(K_USERS, ids);
  if (data.settings) saveSettings(data.settings);
  if (ids.length) LS.setItem(K_ACTIVE, ids[0]);
}
