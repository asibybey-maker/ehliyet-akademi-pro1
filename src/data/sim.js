// Trafik simülatörü senaryoları. Her adımda soru, seçenekler, doğru/yanlış geri bildirim.
export const SIM_SCENARIOS = [
  { id: 'sim1', title: 'Kontrolsüz Kavşak – Sağdan Gelen Araç', scene: 'right', desc: 'Dört yönlü, ışık ve levha olmayan kavşağa yaklaşıyorsun. Sağdan bir araç geliyor.',
    steps: [
      { q: 'Sağdan araç gelirken ne yapmalısın?', options: [
        { t: 'Geç, benim yolum', ok: false, fb: 'Yanlış. Işık ve görevli yoksa kontrolsüz kavşakta geçiş üstünlüğü sağdan gelen araçtadır.' },
        { t: 'Yavaşla, sağdan gelen araca yol ver, güvenliyse geç', ok: true, fb: 'Doğru. Kontrolsüz kavşakta sağdan gelen araç geçer; onun geçişini tamamlamasını bekle.' },
        { t: 'Hızlanıp hemen geç', ok: false, fb: 'Yanlış. Hızlanmak çarpışma riskini artırır.' },
        { t: 'Durumu değerlendirmeden devam et', ok: false, fb: 'Yanlış. Kavşağa girmeden önce her iki yön kontrol edilmelidir.' },
      ] },
    ] },
  { id: 'sim2', title: 'Dönel Kavşak', scene: 'roundabout', desc: 'Dönel kavşağa girmek üzeresin; kavşak içinde dolaşan bir araç var.',
    steps: [
      { q: 'Dönel kavşağa girerken ne yapmalısın?', options: [
        { t: 'Kavşak içindeki araca yol ver, uygun boşlukta gir', ok: true, fb: 'Doğru. Dönel kavşaka giren araç, içerideki araçlara yol verir.' },
        { t: 'Önce ben girerim', ok: false, fb: 'Yanlış. Kavşak içindekilerin geçiş hakkı vardır.' },
        { t: 'Korna çalıp girerim', ok: false, fb: 'Yanlış. Korna geçiş hakkı vermez.' },
        { t: 'Geri vitese takılırım', ok: false, fb: 'Yanlış. Kavşak girişinde geri manevra tehlikelidir.' },
      ] },
    ] },
  { id: 'sim3', title: 'Trafik Işıklı Kavşak', scene: 'light', desc: 'Kavşağa yaklaşıyorsun. Işık kırmızı, yeşile dönmek üzere.',
    steps: [
      { q: 'Kırmızı ışıkta ne yapmalısın?', options: [
        { t: 'Yavaşlayıp çizginin gerisinde dur, yeşili bekle', ok: true, fb: 'Doğru. Kırmızı ışıkta araç durdurulur ve yeşil yanana kadar beklenir.' },
        { t: 'Sarıya döner diye hazır bekleyip hemen kalk', ok: false, fb: 'Yanlış. Kırmızıda kalkmak kırmızı ışık ihlalidir.' },
        { t: 'Sağa dönüp kavşaktan çık', ok: false, fb: 'Yanlış. Işık ve levha aksini söylemedikçe kırmızıda dönülmez.' },
        { t: 'Dörtlü yakıp yavaşça geç', ok: false, fb: 'Yanlış. Dörtlü ışık geçiş hakkı vermez.' },
      ] },
      { q: 'Işık yeşil yandı; kavşağın içi trafikle dolu. Ne yaparsın?', options: [
        { t: 'Kavşağa girmem, kavşağın boşalmasını beklerim', ok: true, fb: 'Doğru. Kavşak doluysa yeşil ışıkta bile girilmez.' },
        { t: 'Korna çalıp girerim', ok: false, fb: 'Yanlış. Kavşak kilitlenir ve yaya geçidi kapanır.' },
        { t: 'Yaya geçidine park edip beklerim', ok: false, fb: 'Yanlış. Yaya geçidi üzerinde durulmaz.' },
      ] },
    ] },
  { id: 'sim4', title: 'Yaya Geçidi', scene: 'pedestrian', desc: 'Yaya geçidine yaklaşıyorsun. Geçidi kullanmak üzere bir yaya bekliyor.',
    steps: [
      { q: 'Yayaya nasıl davranmalısın?', options: [
        { t: 'Yavaşlayıp dur, yayanın geçmesine izin ver', ok: true, fb: 'Doğru. Yaya geçidinde yayaya yol vermek zorunludur.' },
        { t: 'Korna çalıp geçmesini engelle', ok: false, fb: 'Yanlış. Korna yayayı korkutur ve saygısız davranıştır.' },
        { t: 'Etrafından dolaşarak geç', ok: false, fb: 'Yanlış. Yaya geçidinde durmak gerekir.' },
        { t: 'Hızını artırıp çabuk geç', ok: false, fb: 'Yanlış. Hız artırmak yaya güvenliğini tehlikeye atar.' },
      ] },
    ] },
  { id: 'sim5', title: 'Okul Geçidi', scene: 'school', desc: 'Okul önündesin. Zil çalmış, öğrenciler karşıya geçmeye hazırlanıyor.',
    steps: [
      { q: 'Doğru davranış hangisi?', options: [
        { t: 'Yavaşla, gerekirse dur ve öğrencilere yol ver', ok: true, fb: 'Doğru. Okul geçitlerinde yavaşlanır ve öğrencilere mutlaka yol verilir.' },
        { t: 'Öğrenciler geçmeden hızlıca geç', ok: false, fb: 'Yanlış. Okul çıkışında çocuklar ani hareket edebilir.' },
        { t: 'Korna çalıp uyar', ok: false, fb: 'Yanlış. Korna çocukları şaşırtabilir.' },
        { t: 'Sadece görevli varsa dur', ok: false, fb: 'Yanlış. Görevli olmasa da yol verilmelidir.' },
      ] },
    ] },
  { id: 'sim6', title: 'Ambulansa Yol Verme', scene: 'emergency', desc: 'Arkanızdan siren çalarak ambulans geliyor. Yol iki şeritli ve trafik orta yoğunlukta.',
    steps: [
      { q: 'Ne yapmalısın?', options: [
        { t: 'Sağa yanaşıp güvenli biçimde yol ver', ok: true, fb: 'Doğru. Acil durum araçlarına yol verilir; gerekiyorsa güvenli yerde durulur.' },
        { t: 'Hızlanıp ambulansın önünde git', ok: false, fb: 'Yanlış. Ambulansı engellemiş olursun.' },
        { t: 'Aynı şeritte kalıp devam et', ok: false, fb: 'Yanlış. Yol verilmediğinde hasta hayatı riske girer.' },
        { t: 'Aniden ve ortada dur', ok: false, fb: 'Yanlış. Ani durmak başka kazaya yol açar; yol vermek güvenli olmalıdır.' },
      ] },
    ] },
  { id: 'sim7', title: 'Şerit Değiştirme', scene: 'lane', desc: 'Çok şeritli yolda sağa geçmek istiyorsun. Sağ şeritte bir araç var ve arkanda da araç var.',
    steps: [
      { q: 'Şerit değiştirme sırası hangisidir?', options: [
        { t: 'Ayna kontrolü, sinyal, kör nokta kontrolü, uygun boşlukta yumuşak geçiş', ok: true, fb: 'Doğru. Sinyal + ayna + kör nokta ve güvenli boşluk şarttır.' },
        { t: 'Ani direksiyonla geç', ok: false, fb: 'Yanlış. Ani manevra savrulmaya ve çarpışmaya yol açar.' },
        { t: 'Sadece sinyal verip geç', ok: false, fb: 'Yanlış. Ayna ve kör nokta kontrolü olmadan geçilmez.' },
        { t: 'Aracı sıkıştırıp geç', ok: false, fb: 'Yanlış. Diğer sürücünün güvenliğini tehlikeye atar.' },
      ] },
    ] },
  { id: 'sim8', title: 'Sollama', scene: 'overtake', desc: 'İki yönlü yolda öndeki yavaş aracı geçmek istiyorsun. Yol ortasında devamlı sarı çizgi var, ileride tepe üstü.',
    steps: [
      { q: 'Sollama yapmalı mısın?', options: [
        { t: 'Hayır; devamlı sarı çizgi ve tepe üstünde sollama yasaktır', ok: true, fb: 'Doğru. Devamlı sarı çizgi ve tepe üstü sollama yapılmaz.' },
        { t: 'Evet, kısa sürede geçerim', ok: false, fb: 'Yanlış. Görüş yoksa karşıdan araçla çarpışma riski çok yüksektir.' },
        { t: 'Evet, korna çalarsam güvenli olur', ok: false, fb: 'Yanlış. Korna sollama yasağını kaldırmaz.' },
        { t: 'Evet, ama sadece gündüz', ok: false, fb: 'Yanlış. Yasak her zaman geçerlidir.' },
      ] },
      { q: 'Öndeki aracı takip ederken ne yapmalısın?', options: [
        { t: 'En az 2 saniyelik takip mesafesini koru', ok: true, fb: 'Doğru. Takip mesafesi güvenli duruş için gereklidir.' },
        { t: 'Çok yakın takip et, geçmeye hazırlan', ok: false, fb: 'Yanlış. Yakın takip ve sıkıştırma tehlikeli ve yanlıştır.' },
        { t: 'Sürekli korna çal', ok: false, fb: 'Yanlış. Gereksiz korna kullanılmaz.' },
      ] },
    ] },
  { id: 'sim9', title: 'Demir Yolu Geçidi', scene: 'rail', desc: 'Bariyersiz hemzemin geçide yaklaşıyorsun. Görüş kısmen kapalı.',
    steps: [
      { q: 'Ne yapmalısın?', options: [
        { t: 'Yavaşla, geçitte dur, iki yönü kontrol et, tren yoksa geç', ok: true, fb: 'Doğru. Bariyersiz geçitte durup çevre kontrol edilmelidir.' },
        { t: 'Hızlanıp bir an önce geç', ok: false, fb: 'Yanlış. Tren hızı ve durma mesafesi nedeniyle ölümcül risk doğar.' },
        { t: 'Korna çalarak geç', ok: false, fb: 'Yanlış. Korna treni durdurmaz.' },
        { t: 'Arkadaki araca bakmadan gaza bas', ok: false, fb: 'Yanlış. Güvenlik kontrolü şarttır.' },
      ] },
    ] },
  { id: 'sim10', title: 'Yol Çalışması ve Dar Yol', scene: 'narrow', desc: 'Yol çalışması nedeniyle şerit daralmış; karşıdan gelen araçla aynı geçitten geçmeniz gerekiyor.',
    steps: [
      { q: 'Dar yolda karşıdan araç gelirken ne yapmalısın?', options: [
        { t: 'Yavaşla, geçişi kolaylaştır; gerekirse uygun yerde bekle', ok: true, fb: 'Doğru. Dar yolda yavaşlanır ve gerekirse bir taraf geçişi tamamlamasını bekler.' },
        { t: 'Hızlanıp aradan geç', ok: false, fb: 'Yanlış. Dar geçitten hızlı geçmek risklidir.' },
        { t: 'Korna çalıp karşıdakini geri gitmeye zorla', ok: false, fb: 'Yanlış. Zorlama yerine güvenli çözüm bulunur.' },
        { t: 'Levhaları dikkate alma', ok: false, fb: 'Yanlış. Çalışma bölgesi işaretlerine uyulur.' },
      ] },
    ] },
];
