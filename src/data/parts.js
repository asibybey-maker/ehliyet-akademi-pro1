// Motor parçaları ve gösterge paneli ışıkları.
export const ENGINE_PARTS = [
  { id: 'p1', name: 'Silindir', role: 'Yanmanın gerçekleştiği bölümdür.', principle: 'Piston içinde aşağı-yukarı hareket eder; yakıt-hava karışımı burada sıkıştırılıp ateşlenir.', symptoms: ['Kompresyon kaybı', 'Motor gücünde düşüş', 'Aşırı yağ tüketimi'], care: 'Yağ seviyesi düzenli kontrol edilir; aşırı ısınmadan kaçınılır.' },
  { id: 'p2', name: 'Piston', role: 'Yanma basıncını mekanik harekete çevirir.', principle: 'Silindir içinde doğrusal hareket eder, biyel koluyla krank milini döndürür.', symptoms: ['Motor sesinin sertleşmesi', 'Yağ yakma (mavi duman)', 'Güç kaybı'], care: 'Doğru motor yağı ve zamanında bakım.' },
  { id: 'p3', name: 'Krank Mili', role: 'Pistonların doğrusal hareketini dönme hareketine çevirir.', principle: 'Biyel kollarına bağlı pistonların hareketini tekerleklere iletilen dönme hareketine dönüştürür.', symptoms: ['Alt taraftan vuruntu sesi', 'Titreşim'], care: 'Yağ basıncı ve yağ değişimi takip edilir.' },
  { id: 'p4', name: 'Eksantrik Mili', role: 'Supapların açılıp kapanmasını yönetir.', principle: 'Krank milinden aldığı hareketle supapları zamanında açar ve kapatır.', symptoms: ['Motorun düzensiz çalışması', 'Güç kaybı'], care: 'Triger kayışı/zinciri bakım aralığına uyulur.' },
  { id: 'p5', name: 'Supaplar', role: 'Emme ve egzoz gazlarının giriş-çıkışını kontrol eder.', principle: 'Eksantrik milinin itmesiyle açılır, yayla kapanır.', symptoms: ['Kompresyon düşüklüğü', 'Egzozdan düzensiz duman'], care: 'Triger ayarı ve motor ayarı düzenli yapılır.' },
  { id: 'p6', name: 'Buji', role: 'Benzinli motorda yakıt-hava karışımını ateşler.', principle: 'Yüksek gerilimle kıvılcım oluşturur; karışımı tutuşturur.', symptoms: ['Motorun teklemesi', 'Zor çalışma', 'Yakıt tüketiminin artması'], care: 'Belirli kilometrelerde değiştirilir; tırnak aralığı kontrol edilir.' },
  { id: 'p7', name: 'Enjektör', role: 'Yakıtı ölçülü biçimde püskürtür.', principle: 'Yakıtı yüksek basınçla püskürterek yanma odasına gönderir.', symptoms: ['Rölanti düzensizliği', 'Siyah egzoz dumanı', 'Güç kaybı'], care: 'Yakıt filtresi düzenli değiştirilir.' },
  { id: 'p8', name: 'Radyatör', role: 'Motorun soğutma suyunu soğutur.', principle: 'Sıcak soğutma suyunu hava akışıyla soğutup motora geri gönderir.', symptoms: ['Hararet yükselmesi', 'Soğutma suyu kaybı'], care: 'Antifrizli su seviyesi ve kaçak kontrol edilir.' },
  { id: 'p9', name: 'Yağ Pompası', role: 'Motor yağını basınçla parçalara taşır.', principle: 'Karterdeki yağı emip yağ kanallarına basınçla gönderir.', symptoms: ['Yağ lambasının yanması', 'Motorun gürültülü çalışması'], care: 'Doğru yağ seviyesi ve zamanında yağ değişimi.' },
  { id: 'p10', name: 'Akü', role: 'Elektrik enerjisi depolar.', principle: 'Marş ve elektrikli donanıma enerji verir; motor çalışınca alternatör tarafından şarj edilir.', symptoms: ['Marşın yavaş dönmesi', 'Farların zayıf yanması'], care: 'Kutup başları temizlenir, şarj voltajı kontrol edilir.' },
  { id: 'p11', name: 'Alternatör', role: 'Motor çalışırken aküyü şarj eder ve elektriği besler.', principle: 'Kayışla döndürülür; mekanik hareketi elektrik enerjisine çevirir.', symptoms: ['Akü lambasının yanması', 'Aracın yolda kalması'], care: 'Kayış gerginliği ve şarj kontrolü.' },
  { id: 'p12', name: 'Marş Motoru', role: 'Motoru ilk hareketle çalıştırır.', principle: 'Aküden aldığı elektrikle krank milini döndürür.', symptoms: ['Tık sesi gelip çalışmama', 'Yavaş marş'], care: 'Akü ve kutup bağlantıları kontrol edilir.' },
  { id: 'p13', name: 'Debriyaj', role: 'Motor ile şanzıman arasındaki bağlantıyı keser.', principle: 'Pedala basılınca baskı plakası ayrılır; motor gücü şanzımana iletilmez.', symptoms: ['Debriyajın kaçırması', 'Vitese zor geçme', 'Kalkışta titreme'], care: 'Yarım debriyajda beklemekten kaçınılır.' },
  { id: 'p14', name: 'Şanzıman', role: 'Gücü ve hızı tekerleklere uygun oranda iletir.', principle: 'Dişlilerle farklı vites oranları oluşturur.', symptoms: ['Vites geçişinde gürültü', 'Vitesin atmasi/kayması'], care: 'Şanzıman yağı ve debriyaj kontrolü.' },
  { id: 'p15', name: 'Fren Sistemi / ABS', role: 'Aracı yavaşlatır ve durdurur; ABS kilitlenmeyi önler.', principle: 'Hidrolik basınçla balataları diske bastırır; ABS tekerlek hız sensörleriyle basıncı ayarlar.', symptoms: ['Fren pedalının yumuşaması', 'Titreme', 'ABS lambasının yanması'], care: 'Fren hidroliği ve balata aşınması düzenli kontrol edilir.' },
];

export const DASH_LIGHTS = [
  { id: 'l1', glyph: '🛢️', color: '#ef4444', name: 'Yağ Basıncı Lambası', meaning: 'Motor yağ basıncı düşük.', action: 'Güvenli yerde hemen durup motoru kapat. Servise kontrol ettir.' },
  { id: 'l2', glyph: '🌡️', color: '#ef4444', name: 'Hararet / Sıcaklık', meaning: 'Motor sıcaklığı yüksek.', action: 'Aracı durdur, motoru kapat; sıcak motorda radyatör kapağını açma.' },
  { id: 'l3', glyph: '🔋', color: '#f59e0b', name: 'Akü / Şarj', meaning: 'Şarj sistemi arızalı olabilir.', action: 'Farları ve gereksiz elektrikli cihazları kapat, servise git.' },
  { id: 'l4', glyph: '🛞', color: '#ef4444', name: 'Fren Uyarı', meaning: 'El freni çekili veya fren hidroliği düşük.', action: 'El frenini kontrol et; düşükse sürme, servise başvur.' },
  { id: 'l5', glyph: 'ABS', color: '#f59e0b', name: 'ABS Lambası', meaning: 'ABS devre dışı; normal fren çalışır.', action: 'Dikkatli sür, sert frenden kaçın, servise kontrol ettir.' },
  { id: 'l6', glyph: 'ESP', color: '#f59e0b', name: 'ESP Lambası', meaning: 'Stabilite kontrolü devre dışı veya devrede.', action: 'Yanıp sönüyorsa sistem çalışıyor; sürekli yanıyorsa servise git.' },
  { id: 'l7', glyph: '⛽', color: '#f59e0b', name: 'Motor Arıza Lambası', meaning: 'Motor veya emisyon sisteminde arıza olabilir.', action: 'Titreme yoksa yavaşça servise git; varsa durdur.' },
  { id: 'l8', glyph: '💨', color: '#f59e0b', name: 'Lastik Basıncı', meaning: 'Lastik basıncı düşük olabilir.', action: 'Güvenli yerde durup basıncı ve lastikleri kontrol et.' },
];

export const AI_KB = [
  { keys: ['takip mesafesi', 'mesafe'], title: 'Takip mesafesi', text: 'Normal havada en az 2 saniyelik mesafe bırak. Yağmur, buz ve karanlıkta bu süreyi artır. “21-22” diye sayarak öndeki aracın geçtiği sabit noktaya ne kadar sonra ulaştığını ölçebilirsin.' },
  { keys: ['hız', 'sınır', '120', '50', '90'], title: 'Hız sınırları', text: 'Şehir içi otomobil 50 km/saat, şehirler arası karayolu 90 km/saat, otoyol 120 km/saat. Kötü hava koşullarında uygun hızı daha da düşür.' },
  { keys: ['kavşak', 'sağdan', 'geçiş üstünlüğü', 'yol ver'], title: 'Kavşakta geçiş', text: 'Işık veya görevli yoksa sağdan gelen araç geçer. Dönel kavşakta içerideki araçların hakkı vardır. Yeşil ışıkta bile kavşak doluysa girme.' },
  { keys: ['kalp masajı', 'masaj', 'cpr', 'tyd', 'temel yaşam'], title: 'Temel yaşam desteği', text: 'Bilinç ve solunum yoksa 112 ara. Göğüs kemiğinin alt yarısına dakikada 100-120 bası, 5-6 cm derinlikte uygula. Yetişkinde 30 masaj / 2 suni solunum yap.' },
  { keys: ['kanama', 'turnike', 'bası'], title: 'Kanama', text: 'Temiz bezle doğrudan bası uygula. Bez ıslanırsa üstüne yenisini koy. Turnike yalnızca basıya rağmen durmayan ağır uzuv kanamasında kullanılır; saati not edilir.' },
  { keys: ['yanık', 'yanik'], title: 'Yanık', text: 'Yanık bölgesini 10-20 dakika soğuk akar suda tut. Diş macunu, yoğurt, yağ sürme. Giysi yapışmışsa zorla çıkarma.' },
  { keys: ['motor', 'piston', 'buji', 'dizel', 'benzinli'], title: 'Motor', text: 'Benzinli motorda ateşleme buji kıvılcımıyla, dizelde sıkıştırılan sıcak havayla kendiliğinden olur. Dört zaman: emme, sıkıştırma, ateşleme, egzoz.' },
  { keys: ['lastik', 'basınç', 'diş'], title: 'Lastik', text: 'Otomobil lastiğinde diş derinliği en az 1,6 mm olmalı. Basıncı soğuk lastikte ve düşük basınçta ölç. Düşük basınç yakıt tüketimini artırır.' },
  { keys: ['abs', 'esp', 'fren'], title: 'Fren sistemleri', text: 'ABS tekerleklerin kilitlenmesini önler; pedal titrerse basılı tut. ESP savrulmayı önler. Fren hidroliği düşükse pedal yumuşar.' },
  { keys: ['ambulans', 'itfaiye', 'acil', 'polis'], title: 'Acil durum araçları', text: 'Siren çalarak yaklaşan ambulans, itfaiye ve polis aracına güvenli biçimde sağa yanaşıp yol ver.' },
  { keys: ['empati', 'öfke', 'sinir', 'stres'], title: 'Trafik adabı', text: 'Öfkeye kapılınca karşılık verme, derin nefes al. Arkadan sıkıştıran araca yol ver. Acemi sürücülere karşı sabırlı ol.' },
  { keys: ['plan', 'program', 'çalışma'], title: 'Çalışma planı', text: 'Her gün 20-30 soru çöz, zayıf kategoriene ağırlık ver, haftada 2 tam deneme sınavı yap. Yanlış sorularını 1 gün, 3 gün ve 7 gün sonra tekrar et.' },
];
