// Trafik levhaları ve işaretleri. ptype: warning | prohibit | mandatory | info | stop | giveway | park | line | light | work
export const SIGN_CATS = {
  warning: 'Tehlike Uyarı İşaretleri',
  prohibit: 'Yasaklama İşaretleri',
  tanzim: 'Trafik Tanzim İşaretleri',
  mandatory: 'Mecburiyet İşaretleri',
  info: 'Bilgi İşaretleri',
  park: 'Durma ve Park Etme İşaretleri',
  line: 'Yol Çizgileri',
  light: 'Trafik Işıkları',
  calisma: 'Yol Çalışması İşaretleri',
  tehlike: 'Tehlike Uyarı',
  bilgi: 'Bilgi',
  otoyol: 'Otoyol/Yönlendirme',
  yatay: 'Yatay İşaretlemeler',
  isik: 'Işıklı/Zabıta İşaretleri',
  panel: 'Varyasyon/Ek Paneller',
};

export const SIGNS = [
  { id: 's01', cat: 'warning', ptype: 'warning', glyph: '⚠', name: 'Genel Tehlike Uyarı Levhası', meaning: 'İleride tehlike oluşturabilecek bir durum olduğunu bildirir.', duty: 'Hız azaltılır ve dikkat artırılır.', usage: 'Yolun tehlikeye sahip kesimlerinin başında.', scenario: 'Virajlı bir yola girerken bu levhayı görürsün; hızını düşürürsün.', exam: '“Bu levha neyi ifade eder?” diye sorulabilir.' },
  { id: 's02', cat: 'warning', ptype: 'warning', glyph: '⤴', name: 'Sola Tehlikeli Viraj', meaning: 'İleride sola doğru tehlikeli bir viraj olduğunu gösterir.', duty: 'Virajdan önce hız düşürülür, virajda fren yapılmaz.', usage: 'Tehlikeli sol viraj öncesinde.', scenario: 'Viraja girmeden önce yavaşlar, viraj içinde sabit hızla dönersin.', exam: 'Viraj levhalarında hızın viraja girmeden azaltılması vurgulanır.' },
  { id: 's03', cat: 'warning', ptype: 'warning', glyph: '⤵', name: 'Sağa Tehlikeli Viraj', meaning: 'İleride sağa doğru tehlikeli bir viraj olduğunu gösterir.', duty: 'Virajdan önce yavaşlanır.', usage: 'Tehlikeli sağ viraj öncesinde.', scenario: 'Sağ virajda şerit daralıyorsa ekstra dikkat gerekir.', exam: 'Levhanın yönü sorulabilir.' },
  { id: 's04', cat: 'warning', ptype: 'warning', glyph: '⛰', name: 'Tehlikeli Eğim (İniş)', meaning: 'İleride uzun ve dik bir iniş olduğunu bildirir.', duty: 'Düşük vitesle motor freni kullanılır, sürekli frende tutulmaz.', usage: 'Dik yokuş inişlerinden önce.', scenario: 'İnişte vites küçültüp freni aralıklı kullanırsın.', exam: 'İnişte motor freni kullanımı sorulur.', },
  { id: 's05', cat: 'warning', ptype: 'warning', glyph: '⌒', name: 'Tehlikeli Eğim (Çıkış)', meaning: 'İleride dik bir çıkış olduğunu bildirir.', duty: 'Uygun vites seçilir, araç yavaşlatılıp zorlanmaz.', usage: 'Dik yokuş çıkışlarından önce.', scenario: 'Çıkışta vites büyütmek için uygun devir seçilir.', exam: 'Çıkışta vites seçimi sorulabilir.' },
  { id: 's06', cat: 'warning', ptype: 'warning', glyph: '⇄', name: 'İki Yönlü Trafik', meaning: 'Yolun iki yönlü olduğunu, karşıdan araç gelebileceğini bildirir.', duty: 'Şerit ihlali yapılmaz, sollama dikkatli yapılır.', usage: 'Bölünmüş yolun bitiminde ve iki yönlü yola girişte.', scenario: 'Tek yönlü yoldan çıkıp iki yönlü yola girdiğinde karşı şeride dikkat edersin.', exam: 'Çizgi ve levant birlikte sorulabilir.' },
  { id: 's07', cat: 'warning', ptype: 'warning', glyph: '🚶', name: 'Yaya Geçidi', meaning: 'İleride yaya geçidi olduğunu bildirir.', duty: 'Yavaşlanır, yayalara yol verilir.', usage: 'Yaya geçitlerinden önce.', scenario: 'Geçidi gören yaya geçmek istiyorsa durursun.', exam: 'Yayaya yol verme zorunluluğu ile birlikte sorulur.' },
  { id: 's08', cat: 'warning', ptype: 'warning', glyph: '👧', name: 'Okul Geçidi', meaning: 'Okul ve öğrenci geçidi olduğunu bildirir.', duty: 'Yavaşlanır, öğrencilere yol verilir.', usage: 'Okul yakınlarında.', scenario: 'Okul çıkışında karşıya geçen çocuklara durup yol verirsin.', exam: 'Okul geçidinde yapılacaklar sorulur.' },
  { id: 's09', cat: 'warning', ptype: 'warning', glyph: '✚', name: 'Dokuzuncu Tarz Kavşak / Kavşak Uyarısı', meaning: 'İleride kavşak olduğunu bildirir.', duty: 'Kavşağa yaklaşırken hız düşürülür, dikkat edilir.', usage: 'Kavşaklardan önce.', scenario: 'Kavşağa yaklaşırken sağdan gelen aracı kontrol edersin.', exam: 'Geçiş üstünlüğü ile birlikte sorulur.' },
  { id: 's10', cat: 'warning', ptype: 'warning', glyph: '🚂', name: 'Demir Yolu Geçidi (Bariyersiz)', meaning: 'İleride bariyersiz hemzemin geçit olduğunu bildirir.', duty: 'Yavaşlanır, durup iki yön kontrol edilir.', usage: 'Bariyersiz hemzemin geçitlerden önce.', scenario: 'Geçitte durup tren gelmediğinden emin olduktan sonra geçersin.', exam: 'Geçitte durma zorunluluğu sorulur.' },
  { id: 's11', cat: 'warning', ptype: 'warning', glyph: '🚧', name: 'Yol Çalışması', meaning: 'İleride yolda çalışma olduğunu bildirir.', duty: 'Yavaşlanır, çalışma işaretlerine uyulur.', usage: 'Yol yapım ve onarım bölgelerinde.', scenario: 'Çalışma bölgesinde geçici hız sınırına uyarsın.', exam: 'Geçici işaretlerin üstünlüğü sorulabilir.' },
  { id: 's12', cat: 'warning', ptype: 'warning', glyph: '❗', name: 'Dikkat: Işıklı İşaret Cihazı', meaning: 'İleride trafik ışığı olduğunu bildirir.', duty: 'Işıklara uyulur.', usage: 'Işıkla yönetilen kavşaklardan önce.', scenario: 'Işığa yaklaşırken sarıya dikkat edersin.', exam: 'Sarı ışık davranışı ile birlikte sorulur.' },

  { id: 's13', cat: 'prohibit', ptype: 'prohibit', glyph: 'DUR', name: 'Dur Levhası (STOP)', meaning: 'Araç tam durdurulmadan geçilemez.', duty: 'Araç durur; yol verilir, gerekirse tekrar hareket edilir.', usage: 'Kavşak girişlerinde ve hemzemin geçitlerde.', scenario: 'DUR levhasında tam durup sağı-solu kontrol edersin.', exam: '“Mutlaka durulur” ifadesiyle sorulur.' },
  { id: 's14', cat: 'prohibit', ptype: 'giveway', glyph: 'YOL VER', name: 'Yol Ver Levhası', meaning: 'Karşıdan ve yandan gelen araçlara yol verilmesi gerektiğini bildirir.', duty: 'Gerekirse durulur, geçiş hakkı verilir.', usage: 'Kavşaklara girişte ve dönel kavşaklarda.', scenario: 'Ana yola girerken önce yol verirsin.', exam: 'DUR ile farkı sorulur: DUR’da mutlaka durulur.' },
  { id: 's15', cat: 'prohibit', ptype: 'prohibit', glyph: '50', name: 'Azami Hız Sınırı 50', meaning: 'Bu yolda en fazla 50 km/saat hızla gidilebilir.', duty: 'Hız sınırına uyulur.', usage: 'Hız sınırının değiştiği yerlerde.', scenario: 'Şehir içinde 50 levhası varken 60 ile gidilmez.', exam: 'Levhadaki sayı azami hızı gösterir.' },
  { id: 's16', cat: 'prohibit', ptype: 'prohibit', glyph: '🚫↩', name: 'Geri Dönmek Yasaktır', meaning: 'U dönüşü yapılamaz.', duty: 'Geri dönme manevrası yapılmaz.', usage: 'Geri dönüşü tehlikeli kavşaklarda ve bölünmüş yollarda.', scenario: 'Levha varsa U dönüşü için daha ilerideki kavşağı kullanırsın.', exam: 'Levhanın anlamı sorulur.' },
  { id: 's17', cat: 'prohibit', ptype: 'prohibit', glyph: '🚫⬅', name: 'Sola Dönmek Yasaktır', meaning: 'Sola dönüş yapılamaz.', duty: 'Dönüş için uygun yol izlenir.', usage: 'Sola dönüşün tehlikeli olduğu kavşaklarda.', scenario: 'Sola dönemediğin için güzergâhını değiştirirsin.', exam: 'Levhanın yönü sorulur.' },
  { id: 's18', cat: 'prohibit', ptype: 'prohibit', glyph: '🚫⇄', name: 'Öndeki Taşıtı Geçmek Yasaktır', meaning: 'Bu yolda sollama yapılamaz.', duty: 'Öndeki araç geçilmez, takip mesafesi korunur.', usage: 'Görüşün kısıtlı olduğu yollarda.', scenario: 'Levha bitene kadar öndeki aracın arkasında kalırsın.', exam: 'Sollama yasağı ile birlikte sorulur.' },
  { id: 's19', cat: 'prohibit', ptype: 'prohibit', glyph: '🚫📢', name: 'Korna Çalmak Yasaktır', meaning: 'Bu bölgede korna çalınamaz.', duty: 'Gereksiz ve yasak korna kullanılmaz.', usage: 'Hastane, okul ve gürültüye duyarlı alanlarda.', scenario: 'Hastane önünde korna çalmazsın.', exam: 'Korna kullanımı ve gürültü ile birlikte sorulur.' },
  { id: 's20', cat: 'prohibit', ptype: 'prohibit', glyph: '⛔', name: 'Taşıt Giremez', meaning: 'Bu yola motorlu taşıtlar giremez.', duty: 'Yasak yola girilmez.', usage: 'Yaya bölgeleri ve taşıt trafiğine kapalı yollarda.', scenario: 'Bu levhanın olduğu sokağa arabanla giremezsin.', exam: 'Yaya bölgesi ile birlikte sorulabilir.' },
  { id: 's21', cat: 'prohibit', ptype: 'prohibit', glyph: 'K', name: 'Kamyon Giremez', meaning: 'Kamyonların girmesi yasaktır.', duty: 'Kamyon sürücüleri bu yola girmez.', usage: 'Şehir içi belirli yollarda ve tonaj sınırı olan yollarda.', scenario: 'Kamyon sürücüsü güzergâhını değiştirir.', exam: 'Araç sınıfına göre yasaklar sorulur.' },
  { id: 's22', cat: 'prohibit', ptype: 'prohibit', glyph: '4,5 m', name: 'Yükseklik Sınırı', meaning: 'Bu yoldan yüksekliği belirtilen ölçüyü aşan taşıt geçemez.', duty: 'Sürücü yüksekliğini kontrol eder.', usage: 'Köprü, tünel ve alt geçit girişlerinde.', scenario: 'Yüksek kamyon alt geçide girmeden önce ölçüsünü kontrol eder.', exam: 'Ölçü sınırı levhaları sorulabilir.' },
  { id: 's23', cat: 'prohibit', ptype: 'prohibit', glyph: '1,5 t', name: 'Tonaj Sınırı', meaning: 'Bu yoldan belirtilen ağırlığı aşan araçlar geçemez.', duty: 'Sürücü aracın ağırlığını bilir ve uyar.', usage: 'Köprü ve zayıf zeminli yollarda.', scenario: 'Ağır aracın giremeyeceği yolu seçmezsin.', exam: 'Yük ve tonaj levhaları sorulabilir.' },
  { id: 's24', cat: 'prohibit', ptype: 'prohibit', glyph: '🚫⏱', name: 'Duraklamak Yasaktır', meaning: 'Belirtilen alanda duraklama yapılamaz.', duty: 'Kısa süreli durma bile yapılmaz.', usage: 'Ana yol kenarları ve trafiği engelleyecek yerlerde.', scenario: 'Yol kenarına kısa süre durmak için bu bölgeyi seçmezsin.', exam: 'Duraklama ve park yasakları sorulur.' },

  { id: 's25', cat: 'mandatory', ptype: 'mandatory', glyph: '➡', name: 'Mecburi Yön (Sağa)', meaning: 'Bu yöne gitmek zorunludur.', duty: 'Belirtilen yöne dönülür.', usage: 'Kavşak girişlerinde ve şerit ayrımlarında.', scenario: 'Sağa mecburi yön levhası varsa sola dönemezsin.', exam: 'Mecburiyet işaretleri sorulur.' },
  { id: 's26', cat: 'mandatory', ptype: 'mandatory', glyph: '⬆', name: 'Mecburi Yön (İleri)', meaning: 'Düz devam etmek zorunludur.', duty: 'İleri gidilir, dönüş yapılmaz.', usage: 'Kavşaklarda ve şeritlerde.', scenario: 'Düz mecburi yönde sağa dönemezsin.', exam: 'Yön işaretleri sorulur.' },
  { id: 's27', cat: 'mandatory', ptype: 'mandatory', glyph: '↻', name: 'Dönel Kavşak (Ada Etrafında Dön)', meaning: 'Adanın etrafından dönülmesi zorunludur.', duty: 'Kavşak içindeki araçlara yol verilir.', usage: 'Dönel kavşak girişlerinde.', scenario: 'Dönel kavşağa girerken içeridekilere yol verirsin.', exam: 'Dönel kavşakta geçiş hakkı sorulur.' },
  { id: 's28', cat: 'mandatory', ptype: 'mandatory', glyph: '🚲', name: 'Bisiklet Yolu', meaning: 'Bu yol yalnız bisikletliler için ayrılmıştır.', duty: 'Motorlu taşıtlar bu yola girmez.', usage: 'Bisiklet yollarının başında.', scenario: 'Bisiklet yolunu park için kullanmazsın.', exam: 'Bisikletlilere saygı ile sorulabilir.' },
  { id: 's29', cat: 'mandatory', ptype: 'mandatory', glyph: '❄', name: 'Zincir Takmak Mecburidir', meaning: 'Kışın bu yolda zincir veya kar lastiği kullanılmalıdır.', duty: 'Kış koşullarına uygun donanım kullanılır.', usage: 'Karlı ve buzlu yollarda.', scenario: 'Zincir levhası varken kar lastiği takmadan yola çıkmazsın.', exam: 'Kış donanımı sorulabilir.' },
  { id: 's30', cat: 'mandatory', ptype: 'mandatory', glyph: '🚶', name: 'Yaya Yolu', meaning: 'Bu yol yalnızca yayalara ayrılmıştır.', duty: 'Motorlu taşıt girmez.', usage: 'Yaya bölgelerinde.', scenario: 'Yaya yolunda araç kullanmazsın.', exam: 'Yaya bölgeleri sorulabilir.' },

  { id: 's31', cat: 'info', ptype: 'info', glyph: 'P', name: 'Park Yeri', meaning: 'Burada araç park edilebilir.', duty: 'Park kurallarına uygun park edilir.', usage: 'Otopark ve park alanlarında.', scenario: 'Park yerinde engelli bölgesini işgal etmezsin.', exam: 'Park işaretleri sorulur.' },
  { id: 's32', cat: 'info', ptype: 'info', glyph: '🏥', name: 'Hastane', meaning: 'Yakında hastane olduğunu bildirir.', duty: 'Dikkatli ve sakin sürülür, gereksiz korna çalınmaz.', usage: 'Hastane yakınlarında.', scenario: 'Ambulans çıkabilir, yavaşlarsın.', exam: 'Bilgi işaretleri sorulur.' },
  { id: 's33', cat: 'info', ptype: 'info', glyph: '⛽', name: 'Akaryakıt İstasyonu', meaning: 'Yakında akaryakıt istasyonu olduğunu bildirir.', duty: 'Bilgi amaçlıdır.', usage: 'Karayollarında.', scenario: 'Yakıt almak için tabelayı takip edersin.', exam: 'Bilgi levhası örneği olarak sorulabilir.' },
  { id: 's34', cat: 'info', ptype: 'info', glyph: 'ℹ', name: 'Otoyol Başlangıcı', meaning: 'Otoyolun başladığını ve otoyol kurallarının geçerli olduğunu bildirir.', duty: 'Otoyol hız sınırları ve kuralları geçerlidir.', usage: 'Otoyol girişlerinde.', scenario: 'Otoyola girince hız sınırı 120 olur ve yaya/park yasakları uygulanır.', exam: 'Otoyol kuralları ile sorulur.' },
  { id: 's35', cat: 'info', ptype: 'info', glyph: '100', name: 'Yerleşim Yeri Adı / Mesafe', meaning: 'Gidilen yere kalan mesafeyi gösterir.', duty: 'Bilgi amaçlıdır.', usage: 'Şehir giriş ve çıkışlarında.', scenario: 'Kalan mesafeyi görüp hız planı yaparsın.', exam: 'Bilgi levhaları sorulabilir.' },
  { id: 's36', cat: 'info', ptype: 'info', glyph: '↗', name: 'Yön Levhası', meaning: 'Gidilecek yönleri gösterir.', duty: 'Sürüş sırasında okunur, ani manevra yapılmaz.', usage: 'Kavşak öncesi ve yol ayrımlarında.', scenario: 'Yön levhasını erken okuyup şerit seçersin.', exam: 'Bilgi işaretleri sorulabilir.' },

  { id: 's37', cat: 'park', ptype: 'info', glyph: 'P', name: 'Park Etme Yeri', meaning: 'Araçların park edebileceği alanı gösterir.', duty: 'Düzgün ve diğer araçları engellemeyecek şekilde park edilir.', usage: 'Otoparklarda ve yol kenarı park alanlarında.', scenario: 'Park alanına düzgün park edersin.', exam: 'Park kuralları ile birlikte sorulur.' },
  { id: 's38', cat: 'park', ptype: 'prohibit', glyph: 'P🚫', name: 'Park Etmek Yasaktır', meaning: 'Bu alanda park yapılamaz.', duty: 'Park edilmez.', usage: 'Ana yollar, kavşak yakınları ve yaya geçitlerinde.', scenario: 'Durağa park eden araç sürücüsü ihlal yapar.', exam: 'Park yasağı yerleri sorulur.' },
  { id: 's39', cat: 'line', ptype: 'line', glyph: 'solid', name: 'Devamlı Sarı Çizgi', meaning: 'Karşı yönle ayrımı belirtir; geçiş ve sollama yasaktır.', duty: 'Çizgi ihlal edilmez.', usage: 'İki yönlü yolların ortasında.', scenario: 'Devamlı sarı çizgi boyunca öndeki aracı geçmezsin.', exam: 'Çizgi anlamları sorulur.' },
  { id: 's40', cat: 'line', ptype: 'line', glyph: 'broken', name: 'Kesik Beyaz Çizgi', meaning: 'Şeritleri ayırır; güvenliyse şerit değiştirilebilir.', duty: 'Sinyal verilerek şerit değiştirilir.', usage: 'Çok şeritli yollarda.', scenario: 'Kesik çizgide sinyal verip şerit değiştirirsin.', exam: 'Çizgi anlamları sorulur.' },
  { id: 's41', cat: 'line', ptype: 'line', glyph: 'yellowbroken', name: 'Kesik Sarı Çizgi', meaning: 'Sollama yapılabilen iki yönlü yol ayrımıdır.', duty: 'Görüş açıksa ve güvenliyse sollama yapılır.', usage: 'Görüşü açık iki yönlü yollarda.', scenario: 'Görüş açıkken kesik sarı çizgide sollama yapabilirsin.', exam: 'Sarı çizgi türleri sorulur.' },
  { id: 's42', cat: 'line', ptype: 'line', glyph: 'edge', name: 'Yol Kenar Çizgisi', meaning: 'Yolun sağ kenarını ve şerit sınırını gösterir.', duty: 'Yol dışına çıkılmaz.', usage: 'Yol kenarlarında.', scenario: 'Sağ kenar çizgisinden dışarı taşmamak gerekir.', exam: 'Çizgiler sorulabilir.' },

  { id: 's43', cat: 'light', ptype: 'light', glyph: 'red', name: 'Kırmızı Işık', meaning: 'Dur işaretidir.', duty: 'Araç durur, yaya geçidi ve kavşak boşaltılır.', usage: 'Işıkla yönetilen kavşaklarda.', scenario: 'Kırmızıda durur, yeşili beklersin.', exam: 'Işık renkleri ve anlamları sorulur.' },
  { id: 's44', cat: 'light', ptype: 'light', glyph: 'yellow', name: 'Sarı Işık', meaning: 'Durmaya hazırlan işaretidir.', duty: 'Güvenle durulacaksa durulur; durulamıyorsa dikkatle geçilir.', usage: 'Işık değişimi öncesinde.', scenario: 'Sarıda güvenle durabiliyorsan durursun.', exam: 'Sarı ışıkta davranış sorulur.' },
  { id: 's45', cat: 'light', ptype: 'light', glyph: 'green', name: 'Yeşil Işık', meaning: 'Geç işaretidir.', duty: 'Kavşak açıksa geçilir; yaya geçidi kontrol edilir.', usage: 'Işıkla yönetilen kavşaklarda.', scenario: 'Yeşilde kavşak doluysa girmez, boşalmasını beklersin.', exam: 'Yeşilde kavşak doluysa ne yapılır sorulur.' },
  { id: 's46', cat: 'light', ptype: 'light', glyph: 'flash', name: 'Yanıp Sönen Sarı Işık', meaning: 'Dikkatli geçilmesi gerektiğini bildirir.', duty: 'Yavaşlanır, kavşak kurallarına uyulur.', usage: 'Gece veya trafiğin az olduğu kavşaklarda.', scenario: 'Yanıp sönen sarıda yavaşlayıp sağı-solu kontrol edersin.', exam: 'Yanıp sönen ışıklar sorulabilir.' },
  { id: 's47', cat: 'calisma', ptype: 'warning', glyph: '🚧', name: 'Yol Yapım Bakım Onarım', meaning: 'Yolda çalışma olduğunu bildirir.', duty: 'Hız düşürülür, çalışanlara dikkat edilir.', usage: 'Çalışma bölgelerinde.', scenario: 'Çalışma bölgesinde geçici hız sınırına uyarsın.', exam: 'Geçici trafik işaretleri sorulur.' },
  { id: 's48', cat: 'calisma', ptype: 'warning', glyph: '↩🚧', name: 'Trafik Akışının Değişmesi', meaning: 'Çalışma nedeniyle yolun yönünün değiştiğini bildirir.', duty: 'İşaretçilerin yönlendirmesine uyulur.', usage: 'Yol çalışmalarında.', scenario: 'Geçici yönlendirmeyle karşı şeritten gidersin.', exam: 'Geçici işaretlerin üstünlüğü sorulur.' },
];

export const getSign = (id) => SIGNS.find((s) => s.id === id);

function legacySignSVG(s, size = 84) {
  const g = s.glyph || '?';
  if (s.ptype === 'line') {
    const colors = { solid: '#f59e0b', broken: '#f8fafc', yellowbroken: '#f59e0b', edge: '#f8fafc' };
    const dashed = s.glyph === 'broken' || s.glyph === 'yellowbroken';
    return `<svg width="${size}" height="${size}" viewBox="0 0 84 84" aria-hidden="true">
      <rect x="2" y="2" width="80" height="80" rx="14" fill="#334155"/>
      <line x1="42" y1="6" x2="42" y2="78" stroke="${colors[s.glyph]}" stroke-width="10" ${dashed ? 'stroke-dasharray="16 12"' : ''} stroke-linecap="round"/>
      ${s.glyph === 'edge' ? '<line x1="70" y1="6" x2="70" y2="78" stroke="#f8fafc" stroke-width="5" stroke-dasharray="14 10"/>' : ''}
    </svg>`;
  }
  if (s.ptype === 'light') {
    const on = s.glyph === 'red' ? '#ef4444' : s.glyph === 'yellow' ? '#facc15' : '#22c55e';
    const dim = (c) => (c === on ? c : '#374151');
    return `<svg width="${size}" height="${size}" viewBox="0 0 84 84" aria-hidden="true">
      <rect x="20" y="4" width="44" height="76" rx="14" fill="#0f172a" stroke="#64748b" stroke-width="2"/>
      ${s.glyph === 'flash' ? '<circle cx="42" cy="22" r="10" fill="#facc15"/><circle cx="42" cy="42" r="10" fill="#374151"/><circle cx="42" cy="62" r="10" fill="#374151"/>' :
      `<circle cx="42" cy="22" r="10" fill="${dim('#ef4444')}"/><circle cx="42" cy="42" r="10" fill="${dim('#facc15')}"/><circle cx="42" cy="62" r="10" fill="${dim('#22c55e')}"/>`}
    </svg>`;
  }
  if (s.ptype === 'warning') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 84 84" aria-hidden="true">
      <path d="M42 6 L80 76 H4 Z" fill="#fef3c7" stroke="#dc2626" stroke-width="6" stroke-linejoin="round"/>
      <text x="42" y="62" font-size="26" text-anchor="middle" fill="#111827" font-family="system-ui, sans-serif">${g}</text>
    </svg>`;
  }
  if (s.ptype === 'prohibit') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 84 84" aria-hidden="true">
      <circle cx="42" cy="42" r="37" fill="#fff" stroke="#dc2626" stroke-width="7"/>
      <text x="42" y="49" font-size="${String(g).length > 3 ? 15 : 22}" text-anchor="middle" fill="#111827" font-family="system-ui, sans-serif" font-weight="700">${g}</text>
    </svg>`;
  }
  if (s.ptype === 'mandatory') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 84 84" aria-hidden="true">
      <circle cx="42" cy="42" r="37" fill="#1d4ed8" stroke="#fff" stroke-width="3"/>
      <text x="42" y="52" font-size="30" text-anchor="middle" fill="#fff" font-family="system-ui, sans-serif">${g}</text>
    </svg>`;
  }
  if (s.ptype === 'giveway') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 84 84" aria-hidden="true">
      <path d="M6 14 H78 L42 76 Z" fill="#fff" stroke="#dc2626" stroke-width="6" stroke-linejoin="round"/>
      <text x="42" y="40" font-size="12" text-anchor="middle" fill="#111827" font-family="system-ui, sans-serif" font-weight="700">YOL VER</text>
    </svg>`;
  }
  if (s.ptype === 'stop') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 84 84" aria-hidden="true">
      <polygon points="27,5 57,5 79,27 79,57 57,79 27,79 5,57 5,27" fill="#dc2626" stroke="#fff" stroke-width="4"/>
      <text x="42" y="50" font-size="22" text-anchor="middle" fill="#fff" font-family="system-ui, sans-serif" font-weight="800">DUR</text>
    </svg>`;
  }
  // info / park
  return `<svg width="${size}" height="${size}" viewBox="0 0 84 84" aria-hidden="true">
    <rect x="5" y="5" width="74" height="74" rx="12" fill="#1d4ed8" stroke="#fff" stroke-width="3"/>
    <text x="42" y="53" font-size="${String(g).length > 2 ? 22 : 34}" text-anchor="middle" fill="#fff" font-family="system-ui, sans-serif" font-weight="700">${String(g).slice(0, 5)}</text>
  </svg>`;
}

// Katalog levhaları: önce yerel SVG/PNG görselini dener, yüklenmezse vektör şablona düşer.
export function signSVG(s, size = 84) {
  if (!s || !s.imageUrl) return legacySignSVG(s || {}, size);
  const fb = legacySignSVG({ ptype: s.ptype, glyph: s.code || s.glyph || '?' }, size);
  return `<span class="sign-vec" style="width:${size}px;height:${size}px"><img src="/${String(s.imageUrl).replace(/^\//, '')}" width="${size}" height="${size}" alt="${escAttr(s.name)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-block'"><span class="sign-fallback" style="display:none">${fb}</span></span>`;
}

function escAttr(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
