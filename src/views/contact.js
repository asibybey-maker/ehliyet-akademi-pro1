// KARA-MOD hakkında / iletişim modalı (? butonu) — metin birebir korunur.
import { esc, toast } from '../util.js';

export const KARA_MOD_EMAIL = 'asibybey@gmail.com';

export const KARA_MOD_TEXT = {
  title: '🚗 KARA-MOD – Ehliyet Sınavına Hazırlık',
  intro: [
    'Ehliyet sınavına hazırlanmak artık daha kolay!',
    'KARA-MOD ekibi tarafından geliştirilen bu uygulama, sürücü adaylarının ehliyet sınavına daha bilinçli, planlı ve verimli şekilde hazırlanmasına yardımcı olmak amacıyla tasarlanmıştır.',
    'Trafik kuralları, trafik işaretleri, ilk yardım, araç tekniği ve trafik adabı gibi önemli konuları tek bir platformda keşfedin.',
  ],
  featuresTitle: '📚 UYGULAMA ÖZELLİKLERİ',
  features: [
    'Ehliyet sınavı için kapsamlı soru havuzu',
    'Konu konu çalışma sistemi',
    'Süreli deneme sınavları',
    'Gerçek sınav formatına benzer testler',
    'Trafik levhaları ve işaretleri',
    'İlk yardım bilgileri',
    'Araç tekniği ve motor bilgisi',
    'Trafik ve çevre bilinci',
    'Yanlış cevapları tekrar çözme imkânı',
    'Doğru ve yanlış cevap takibi',
    'Sınav sonuçları ve başarı değerlendirmesi',
    'Kolay ve kullanıcı dostu arayüz',
  ],
  aimTitle: '🎯 AMACIMIZ',
  aim: 'Amacımız yalnızca soru çözdürmek değil, sürücü adaylarının trafik bilincini geliştirmek, trafik kurallarını öğretmek ve sınava daha donanımlı hazırlanmalarını sağlamaktır.',
  teamTitle: '🛡️ KARA-MOD EKİBİ',
  team: [
    'KARA-MOD olarak teknolojiyi, eğitimi ve kullanıcı deneyimini bir araya getiriyoruz.',
    'Siz öğrenmeye odaklanın, sınava hazırlık yolculuğunuzda biz yanınızda olalım!',
  ],
  contactTitle: '📩 İLETİŞİM VE DESTEK',
  contactIntro: 'Uygulama hakkındaki görüş, öneri, hata bildirimi ve destek talepleriniz için bizimle iletişime geçebilirsiniz.',
  emailLabel: 'E-posta',
  devLabel: 'Geliştirici / Ekip',
  devName: 'KARA-MOD',
  slogan: 'KARA-MOD – Bilgiyle Hazırlan, Güvenle Yola Çık!',
  note: 'Not: Bu uygulama eğitim ve sınav hazırlık amacıyla geliştirilmiştir. Resmî bir sınav platformu veya kamu kurumu uygulaması değildir.',
};

export function karaModHtml() {
  const t = KARA_MOD_TEXT;
  return `
    <div class="km-block">
      <h2 class="km-title">${esc(t.title)}</h2>
      ${t.intro.map((p) => `<p>${esc(p)}</p>`).join('')}
    </div>
    <div class="km-block">
      <h3>${esc(t.featuresTitle)}</h3>
      ${t.features.map((f) => `<p class="km-li">• ${esc(f)}</p>`).join('')}
    </div>
    <div class="km-block">
      <h3>${esc(t.aimTitle)}</h3>
      <p>${esc(t.aim)}</p>
    </div>
    <div class="km-block">
      <h3>${esc(t.teamTitle)}</h3>
      ${t.team.map((p) => `<p>${esc(p)}</p>`).join('')}
    </div>
    <div class="km-block">
      <h3>${esc(t.contactTitle)}</h3>
      <p>${esc(t.contactIntro)}</p>
      <div class="km-contact">
        <div class="km-mail-row">
          <span class="km-mail-label">${esc(t.emailLabel)}:</span>
          <a class="km-mail" href="mailto:${KARA_MOD_EMAIL}">${KARA_MOD_EMAIL}</a>
          <button type="button" class="btn sm ghost" id="kmCopyMail">Kopyala</button>
        </div>
        <p>${esc(t.devLabel)}: <b>${esc(t.devName)}</b></p>
      </div>
    </div>
    <div class="km-block km-slogan">
      <p>${esc(t.slogan)}</p>
    </div>
    <div class="km-block km-note">
      <p>${esc(t.note)}</p>
    </div>`;
}

export function copyText(text, okMsg = 'Kopyalandı') {
  const done = () => toast(okMsg);
  const fallback = () => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand && document.execCommand('copy');
      ta.remove();
      if (ok) done(); else toast('Kopyalanamadı; e-postayı elle seçebilirsin.');
    } catch { toast('Kopyalanamadı'); }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(fallback);
  } else fallback();
}

let openModalEl = null;

export function openAboutModal() {
  if (openModalEl) return openModalEl;
  const bg = document.createElement('div');
  bg.className = 'modal-bg km-modal-bg';
  bg.id = 'kmModalBg';
  bg.setAttribute('role', 'dialog');
  bg.setAttribute('aria-modal', 'true');
  bg.setAttribute('aria-label', 'KARA-MOD Hakkında ve İletişim');
  bg.innerHTML = `
    <div class="modal km-modal" role="document">
      <div class="km-modal-head">
        <b>Hakkında ve İletişim</b>
        <button type="button" class="icon-btn" id="kmClose" aria-label="Kapat">✕</button>
      </div>
      <div class="km-modal-body" id="kmModalBody">${karaModHtml()}</div>
    </div>`;
  document.body.appendChild(bg);
  openModalEl = bg;

  const close = () => {
    const el = openModalEl;
    if (!el) return;
    el.remove();
    openModalEl = null;
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  bg.addEventListener('click', (e) => { if (e.target === bg) close(); });
  bg.querySelector('#kmClose').onclick = close;
  bg.querySelector('#kmCopyMail').onclick = () => copyText(KARA_MOD_EMAIL, 'E-posta adresi kopyalandı');
  return bg;
}
