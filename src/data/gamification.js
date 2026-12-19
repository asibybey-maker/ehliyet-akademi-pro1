// Günlük görevler, rozetler ve seviye sistemi.
export const QUESTS = [
  { id: 'q_traffic20', title: '20 trafik sorusu çöz', icon: '🚦', target: 20, metric: 'cat_traffic' },
  { id: 'q_first10', title: '10 ilk yardım sorusu çöz', icon: '🩹', target: 10, metric: 'cat_firstaid' },
  { id: 'q_sign5', title: '5 trafik levhası öğren', icon: '🚸', target: 5, metric: 'signs_viewed' },
  { id: 'q_topic', title: 'Bir konu tamamla', icon: '📘', target: 1, metric: 'topic_done' },
  { id: 'q_exam', title: 'Bir deneme sınavı yap', icon: '📝', target: 1, metric: 'exam_done' },
  { id: 'q_wrong', title: '5 yanlış soruyu tekrar et', icon: '🔁', target: 5, metric: 'wrong_reviewed' },
];

export const BADGES = [
  { id: 'b_first50', title: 'İlk 50 Soru', desc: '50 soru çöz', icon: '🌱', check: (s) => s.totalSolved >= 50 },
  { id: 'b_first100', title: 'İlk 100 Soru', desc: '100 soru çöz', icon: '🌿', check: (s) => s.totalSolved >= 100 },
  { id: 'b_firstExam', title: 'İlk Deneme Sınavı', desc: 'Bir deneme sınavı tamamla', icon: '🎬', check: (s) => s.examCount >= 1 },
  { id: 'b_score90', title: 'İlk 90 Puan', desc: 'Bir sınavdan 90 ve üzeri al', icon: '🏅', check: (s) => s.bestScore >= 90 },
  { id: 'b_streak5', title: '5 Gün Aralıksız', desc: '5 gün üst üste çalış', icon: '🔥', check: (s) => s.streak >= 5 },
  { id: 'b_exam10', title: '10 Deneme Sınavı', desc: '10 deneme sınavı tamamla', icon: '🎯', check: (s) => s.examCount >= 10 },
  { id: 'b_trafficPro', title: 'Trafik Uzmanı', desc: 'Trafik kategorisinde %85 başarı', icon: '🚗', check: (s) => s.catAcc.traffic >= 85 && s.catTotal.traffic >= 20 },
  { id: 'b_firstPro', title: 'İlk Yardım Uzmanı', desc: 'İlk yardımda %85 başarı', icon: '⛑️', check: (s) => s.catAcc.firstaid >= 85 && s.catTotal.firstaid >= 20 },
  { id: 'b_vehiclePro', title: 'Motor Bilgisi Uzmanı', desc: 'Araç tekniğinde %85 başarı', icon: '🔧', check: (s) => s.catAcc.vehicle >= 85 && s.catTotal.vehicle >= 15 },
  { id: 'b_champion', title: 'Ehliyet Şampiyonu', desc: 'Bir sınavdan 100 puan al', icon: '👑', check: (s) => s.bestScore >= 100 },
];

export const LEVELS = [
  { min: 0, name: 'Acemi' }, { min: 100, name: 'Öğrenci' }, { min: 300, name: 'Deneyimli' },
  { min: 600, name: 'Usta Adayı' }, { min: 1000, name: 'Trafik Uzmanı' }, { min: 2000, name: 'Ehliyet Şampiyonu' },
];

export function levelInfo(solved) {
  let cur = LEVELS[0];
  let next = null;
  for (let i = 0; i < LEVELS.length; i++) {
    if (solved >= LEVELS[i].min) { cur = LEVELS[i]; next = LEVELS[i + 1] || null; }
  }
  const span = next ? next.min - cur.min : 1;
  const progress = next ? Math.min(100, Math.round(((solved - cur.min) / span) * 100)) : 100;
  return { name: cur.name, level: LEVELS.indexOf(cur) + 1, progress, next: next ? next.min - solved : 0 };
}
