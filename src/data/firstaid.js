// İlk yardım senaryoları (aşamalı, açıklamalı geri bildirim).
export const FIRSTAID_SIMS = [
  { id: 'fa1', title: 'Trafik Kazası – İlk Müdahale', icon: '🚑', desc: 'Bir trafik kazasına ilk gelen kişisin. Aşağıdaki aşamaları doğru sırayla tamamla.',
    steps: [
      { q: 'Olay yerine geldin. Öncelikle ne yaparsın?', options: [
        { t: 'Yaralıyı hemen arabaya taşırım', ok: false, fb: 'Yanlış. Yaşam tehlikesi yoksa taşımak omurga yaralanmasını ağırlaştırabilir.' },
        { t: 'Dörtlüleri yakar, reflektör koyar, çevreyi güvenceye alırım', ok: true, fb: 'Doğru. İlk adım olay yeri güvenliğidir; ikinci kaza önlenmelidir.' },
        { t: 'Yaralıya su içiririm', ok: false, fb: 'Yanlış. Bilinci kapalı veya yaralı kişiye su verilmez.' },
        { t: 'Hemen yaralıya suni solunuma başlarım', ok: false, fb: 'Yanlış. Önce güvenlik ve durum değerlendirmesi gelir.' },
      ] },
      { q: 'Ortam güvenli. Yaralıya yaklaşıp ilk olarak ne yaparsın?', options: [
        { t: 'Omuzlarından hafifçe sarsıp yüksek sesle seslenirim', ok: true, fb: 'Doğru. Bilinç kontrolü böyle yapılır.' },
        { t: 'Yüzüne su serperim', ok: false, fb: 'Yanlış. Su serpmek bilinç değerlendirmesi değildir.' },
        { t: 'Kolunu sıkıp bağırırım', ok: false, fb: 'Yanlış. Sarsma ve seslenme yeterlidir.' },
        { t: 'Hiç dokunmam', ok: false, fb: 'Yanlış. Değerlendirme yapmak zorunludur.' },
      ] },
      { q: 'Yaralı yanıt vermiyor. Solunumunu nasıl kontrol edersin?', options: [
        { t: 'En fazla 10 saniye bak-dinle-hisset yaparım', ok: true, fb: 'Doğru. Solunum 10 saniyeye kadar kontrol edilir.' },
        { t: '1 dakika boyunca beklerim', ok: false, fb: 'Yanlış. Bekleme vakit kaybettirir; 10 saniye yeterlidir.' },
        { t: 'Aynaya bakarak anlarım', ok: false, fb: 'Yanlış. Solunum bak-dinle-hisset ile değerlendirilir.' },
        { t: 'Nabzına 30 saniye bakarım', ok: false, fb: 'Yanlış. Nabız yerine solunum kontrol edilir.' },
      ] },
      { q: 'Solunum yok. Ne yaparsın?', options: [
        { t: '112’yi aratır, temel yaşam desteğine başlarım (30 masaj / 2 solunum)', ok: true, fb: 'Doğru. Solunum yoksa 112 aranır ve 30:2 oranıyla TYD uygulanır.' },
        { t: '112’yi aramadan yaralıyı taşırım', ok: false, fb: 'Yanlış. Hemen 112 aranmalı ve TYD başlatılmalıdır.' },
        { t: 'Beklerim, belki kendine gelir', ok: false, fb: 'Yanlış. Her saniye kritiktir.' },
        { t: 'Yalnızca suni solunum yaparım', ok: false, fb: 'Yanlış. Kalp masajı ve suni solunum birlikte uygulanır.' },
      ] },
      { q: 'Aşağıdakilerden hangisinin yapılması yanlıştır?', options: [
        { t: 'Yaralının boynunu ani hareket ettirmek', ok: true, fb: 'Doğru; bu yanlış davranıştır. Boyun ve omurga sabit tutulur.' },
        { t: 'Yaralının bilincini ve solunumunu izlemek', ok: false, fb: 'Bu doğru davranıştır; soru yanlışı sormuştu.' },
        { t: 'Sağlık ekibi gelince bilgi vermek', ok: false, fb: 'Bu doğru davranıştır.' },
        { t: 'Yaralıyı battaniyeyle sıcak tutmak', ok: false, fb: 'Bu doğru davranıştır.' },
      ] },
    ] },
  { id: 'fa2', title: 'Kanama ve Şok', icon: '🩸', desc: 'Trafik kazasında bir yaralının bacağından şiddetli kanama var ve yaralı solgun, terli görünüyor.',
    steps: [
      { q: 'Kanamaya ilk müdahalen ne olur?', options: [
        { t: 'Kanayan yere temiz bezle doğrudan bası uygularım', ok: true, fb: 'Doğru. Doğrudan bası ilk tercih uygulamadır.' },
        { t: 'Yarayı suyla doldururum', ok: false, fb: 'Yanlış. Kanamayı durdurmak için bası gerekir.' },
        { t: 'Bölgeyi ovalım', ok: false, fb: 'Yanlış. Ovma kanamayı artırır.' },
        { t: 'Yaralıyı oturtup beklerim', ok: false, fb: 'Yanlış. Kanama kontrol edilmelidir.' },
      ] },
      { q: 'Basıya rağmen kanama durmuyor ve yaralı şok belirtileri gösteriyor. Ne yaparsın?', options: [
        { t: 'Bezi kaldırmadan üstüne yeni bez koyup basıyı sürdürür, yaralının bacaklarını yükseltip sıcak tutar, 112’yi ararım', ok: true, fb: 'Doğru. Basıya devam edilir; şokta düz yatırıp bacakları yükseltmek ve sıcak tutmak gerekir.' },
        { t: 'Bezi kaldırıp yarayı temizlerim', ok: false, fb: 'Yanlış. Pıhtıyı bozmamak için bez kaldırılmaz.' },
        { t: 'Yaralıyı ayakta tutarım', ok: false, fb: 'Yanlış. Şokta ayakta tutmak kan basıncını düşürür.' },
        { t: 'Turnikeyi ilk uygulama olarak uygularım', ok: false, fb: 'Yanlış. Turnike basıya rağmen durdurulamayan ağır kanamalarda son çaredir.' },
      ] },
      { q: 'Aşağıdakilerden hangisi yanlıştır?', options: [
        { t: 'Yaralıya su içirmek', ok: true, fb: 'Doğru; yanlış olan budur. Bilinç bozulabilir, yutma riski vardır.' },
        { t: '112’yi aramak', ok: false, fb: 'Bu doğru davranıştır.' },
        { t: 'Yaralıya battaniye örtmek', ok: false, fb: 'Bu doğru davranıştır.' },
        { t: 'Saplanmış cismi çıkarmayıp sabitlemek', ok: false, fb: 'Bu doğru davranıştır.' },
      ] },
    ] },
];
