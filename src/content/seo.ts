/** Arama motoru metinleri. Sözcükler öğretmenlerin Google'da gerçekten yazdığı aramalardan seçildi (Google arama önerileri, Aralık 2026).
 *  Kurallar tests/seo.test.ts ile denetlenir: başlık en çok 60, açıklama 110–160 karakter, hiçbiri yinelenmez.
 *  Burada olmayan kategori (yönetim panelinden eklenen) kendi adı ve açıklamasıyla çalışır. */
export type SeoMetni = [h1: string, baslik: string, aciklama: string];

export const KATEGORI_SEO: Record<string, SeoMetni> = {
  // Çalışma sayfaları
  "yazdirilabilir-etkinlikler": ["Okul Öncesi Çalışma Sayfaları", "Okul Öncesi Çalışma Sayfaları PDF", "Okul öncesi çalışma sayfaları: boyama, çizgi çalışması, eşleştirme, örüntü, sayı ve kes yapıştır. A4 PDF indirin, renkli veya siyah-beyaz yazdırın."],
  boyama: ["Okul Öncesi Boyama Sayfaları", "Okul Öncesi Boyama Sayfaları PDF", "3-6 yaş için geniş alanlı, kalın çizgili okul öncesi boyama sayfaları. PDF indirip yazdırın veya dilediğiniz çizimle kendi boyama sayfanızı hazırlayın."],
  eslestirme: ["Okul Öncesi Eşleştirme Etkinlikleri", "Okul Öncesi Eşleştirme Etkinlikleri PDF", "Aynı, benzer ve ilişkili görselleri buluşturan okul öncesi eşleştirme çalışmaları. 3-6 yaş için hazır çalışma sayfalarını PDF indirin, yazdırın."],
  "kes-yapistir": ["Okul Öncesi Kes Yapıştır Etkinlikleri", "Okul Öncesi Kes Yapıştır Etkinlikleri PDF", "Makas becerisini gruplama ve sıralamayla birleştiren okul öncesi kes yapıştır etkinlikleri. Kesme çizgili sayfaları PDF indirin, sınıfta uygulayın."],
  labirent: ["Okul Öncesi Labirent Etkinlikleri", "Okul Öncesi Labirent Etkinlikleri PDF", "Yol bulmalı okul öncesi labirent çalışmaları. Çocuklar çıkışı ararken plan yapar, dikkatini toplar ve kalem kontrolünü geliştirir. PDF indirin."],
  oruntu: ["Okul Öncesi Örüntü Çalışmaları", "Okul Öncesi Örüntü Çalışmaları PDF", "İkili ve üçlü örüntüleri fark etme, sürdürme ve oluşturma için okul öncesi örüntü çalışma sayfaları. Meyveli ve renkli sayfaları PDF indirin."],
  "golge-eslestirme": ["Okul Öncesi Gölge Eşleştirme", "Okul Öncesi Gölge Eşleştirme Çalışma Sayfası", "Hayvanları ve nesneleri gölgeleriyle buluşturan okul öncesi gölge eşleştirme çalışma sayfaları. PDF indirin, aynı oyunu akıllı tahtada da oynatın."],
  "gorsel-algi": ["Okul Öncesi Görsel Algı Çalışmaları", "Okul Öncesi Görsel Algı Çalışmaları PDF", "Aynı olanı bulma ve ayrıntıları ayırt etme üzerine okul öncesi görsel algı çalışmaları. 3-6 yaş için hazır sayfaları PDF indirin ve yazdırın."],
  dikkat: ["Okul Öncesi Dikkat Çalışmaları", "Okul Öncesi Dikkat Çalışmaları PDF", "Farklı olanı bulma ve ayrıntı yakalama sayfalarıyla okul öncesi dikkat geliştirme etkinlikleri. 4-6 yaş çalışma sayfalarını PDF indirin, yazdırın."],
  siniflandirma: ["Okul Öncesi Sınıflandırma Etkinlikleri", "Okul Öncesi Sınıflandırma Etkinlikleri", "Taşıtları, atıkları ve nesneleri ortak özelliklerine göre gruplama çalışmaları. Okul öncesi sınıflandırma etkinliklerini PDF indirin, yazdırın."],
  siralama: ["Okul Öncesi Sıralama Etkinlikleri", "Okul Öncesi Sıralama Etkinlikleri PDF", "Küçükten büyüğe dizme ve olayları oluş sırasına koyma çalışmaları. Okul öncesi sıralama etkinliklerini PDF indirin, masa başında uygulayın."],
  "parca-butun": ["Okul Öncesi Parça Bütün Etkinlikleri", "Okul Öncesi Parça Bütün Etkinlikleri PDF", "Resmi parçalarından kurma ve eksik yarısını tamamlama üzerine okul öncesi parça bütün etkinlikleri. Kesip birleştirilecek sayfaları PDF indirin."],
  "cizgi-calismalari": ["Okul Öncesi Çizgi Çalışmaları", "Okul Öncesi Çizgi Çalışması PDF", "Düz, dalgalı, zikzak ve kemer çizgilerle okul öncesi çizgi çalışması sayfaları. Kalem tutma ve yazıya hazırlık için PDF indirin, çoğaltın."],
  "sayi-calismalari": ["Okul Öncesi Sayı Çalışmaları", "Okul Öncesi Sayılar Çalışma Sayfası PDF", "Sayma, miktarı rakamla eşleme ve rakam yazma sayfalarıyla okul öncesi sayı etkinlikleri. 4-5 ve 5-6 yaş çalışma sayfalarını PDF indirin."],
  "sekil-calismalari": ["Okul Öncesi Şekil Çalışmaları", "Okul Öncesi Şekiller Çalışma Sayfası PDF", "Daire, kare, üçgen, yıldız ve kalbi tanıma ve çizme sayfaları. Okul öncesi geometrik şekiller çalışma sayfalarını PDF indirin, yazdırın."],
  "ince-motor": ["Okul Öncesi İnce Motor Etkinlikleri", "Okul Öncesi İnce Motor Etkinlikleri PDF", "Kesme, çizgi izleme ve el-göz uyumu için okul öncesi ince motor çalışmaları. Küçük elleri yazıya hazırlayan sayfaları PDF indirin, yazdırın."],
  // Sanat
  "sanat-ve-el-isi": ["Okul Öncesi Sanat Etkinlikleri", "Okul Öncesi Sanat Etkinlikleri ve El İşi", "Kâğıt katlama, kolaj, parmak boyama ve geri dönüşümle okul öncesi sanat etkinlikleri. Kolay bulunan malzemeler, adım adım uygulama, PDF çıktısı."],
  "kagit-katlama": ["Okul Öncesi Kâğıt Katlama Etkinlikleri", "Okul Öncesi Kâğıt Katlama Etkinlikleri", "Köpek yüzü ve yelkenli gibi az adımlı kâğıt katlama çalışmaları. Okul öncesine uygun, adımları tek tek anlatılmış origami etkinliklerini inceleyin."],
  kolaj: ["Okul Öncesi Kolaj Çalışmaları", "Okul Öncesi Kolaj Çalışmaları", "Pamuk, kâğıt ve farklı dokularla okul öncesi kolaj etkinlikleri. Yırtma ve yapıştırma çalışmalarının malzemeleri ve uygulama adımları bir arada."],
  "parmak-boyama": ["Okul Öncesi Parmak Boyama Etkinlikleri", "Okul Öncesi Parmak Boyama Etkinlikleri", "El izinden çiçek bahçesi ve parmak baskısı balıklar gibi okul öncesi parmak boyama etkinlikleri. Malzeme listesi, adımlar ve öğretmen notlarıyla."],
  "mevsim-etkinlikleri": ["Okul Öncesi Mevsim Etkinlikleri", "Okul Öncesi Mevsim Etkinlikleri ve Boyama", "Sonbahar yaprak baskısı ve dört mevsim boyama gibi okul öncesi mevsim etkinlikleri. Doğadaki değişimi sanata taşıyın, PDF indirip uygulayın."],
  "geri-donusum-sanati": ["Geri Dönüşüm Sanat Etkinlikleri", "Okul Öncesi Geri Dönüşüm Sanat Etkinlikleri", "Kapaklardan tırtıl, rulodan dürbün: atık malzemelerle okul öncesi geri dönüşüm sanat etkinlikleri. Kolay malzeme ve adım adım yapılışı."],
  "uc-boyutlu": ["Okul Öncesi Üç Boyutlu Sanat Etkinlikleri", "Okul Öncesi Üç Boyutlu Sanat Etkinlikleri", "Tuz hamuru ve atık kutularla okul öncesi üç boyutlu sanat etkinlikleri. Yoğurma, birleştirme ve kurma çalışmalarını adım adım izleyin."],
  // Hikâye ve oyun
  "hikaye-ve-oyun": ["Okul Öncesi Hikâye ve Oyun Etkinlikleri", "Okul Öncesi Hikâye ve Oyun Etkinlikleri", "Okul öncesi için kısa hikâyeler, drama, parmak oyunu, tekerleme, bilmece ve hareketli oyunlar. Türkçe etkinliğinize sohbet sorularıyla hazır başlayın."],
  hikayeler: ["Okul Öncesi Kısa Hikâyeler", "Okul Öncesi Hikâyeler: Kısa ve Özgün", "Sınıfta okunmak için yazılmış özgün ve kısa okul öncesi hikâyeleri. Her hikâyede çocuklara sorulacak sohbet soruları ve canlandırma önerisi bulunur."],
  "hikaye-tamamlama": ["Hikâye Tamamlama Etkinliği", "Okul Öncesi Hikâye Tamamlama Etkinliği", "Sonunu çocukların kurduğu açık uçlu hikâyelerle okul öncesi hikâye oluşturma etkinliği. Dinleme, tahmin etme ve kendi cümlesini kurma için."],
  drama: ["Okul Öncesi Drama Etkinlikleri", "Okul Öncesi Drama Etkinlikleri ve Örnekleri", "Isınma, canlandırma ve rol değişimi adımları belli okul öncesi drama etkinlikleri. Hazırlığı, soruları ve öğretmen yönergesiyle sınıfta uygulayın."],
  "parmak-oyunlari": ["Okul Öncesi Parmak Oyunları", "Okul Öncesi Parmak Oyunları ve Hareketleri", "Sözleri ve hareketleri satır satır yazılmış özgün okul öncesi parmak oyunları. Türkçe etkinliğine geçişte ve dikkat toplamada hemen kullanın."],
  tekerlemeler: ["Okul Öncesi Tekerlemeler", "Okul Öncesi Tekerlemeler: Kısa ve Kolay", "Ses farkındalığını ve ritmi destekleyen kısa, özgün okul öncesi tekerlemeler. Ritim tutarak birlikte söyleyin, Türkçe ve müzik etkinliğinize neşeyle başlayın."],
  bilmeceler: ["Okul Öncesi Bilmeceler", "Okul Öncesi Bilmeceler ve Cevapları", "Çocukların dünyasından ipuçlarıyla kısa okul öncesi bilmeceler ve cevapları. Tahmin etme, dinleme ve sözcük dağarcığı çalışmaları için hazır."],
  "hareket-oyunlari": ["Okul Öncesi Hareketli Oyunlar", "Okul Öncesi Oyun Etkinlikleri: Hareketli Oyunlar", "Az malzemeyle oynanan, bütün sınıfın katıldığı okul öncesi oyun etkinlikleri. Kuralları, uygulama adımları ve kolaylaştırma önerileri hazır."],
  "dikkat-oyunlari": ["Okul Öncesi Dikkat ve Hafıza Oyunları", "Okul Öncesi Dikkat Oyunları", "Belleği ve gözlem gücünü çalıştıran okul öncesi dikkat oyunları. Malzemesiz veya az malzemeyle, sınıfça oynanan oyunların yönergesi ve soruları."],
  // Belirli gün ve haftalar
  "ozel-gunler": ["Belirli Gün ve Haftalar Etkinlikleri", "Okul Öncesi Belirli Gün ve Haftalar Etkinlikleri", "29 Ekim, 10 Kasım, 24 Kasım, 23 Nisan ve Yerli Malı Haftası için okul öncesi etkinlikleri. Sanat, boyama ve kart çalışmalarını PDF indirin."],
  "cumhuriyet-bayrami": ["29 Ekim Cumhuriyet Bayramı Etkinlikleri", "Okul Öncesi 29 Ekim Cumhuriyet Bayramı Etkinlikleri", "Bayrak boyama ve cumhuriyet feneri gibi okul öncesi 29 Ekim etkinlikleri. Cumhuriyet Bayramı'nı yaşa uygun sanat çalışmalarıyla kutlayın."],
  "10-kasim": ["10 Kasım Etkinlikleri", "Okul Öncesi 10 Kasım Atatürk Etkinlikleri", "Atatürk'ü anmak için sade ve anlamlı okul öncesi 10 Kasım etkinlikleri. Papatya çalışmasının malzemeleri, uygulama adımları ve PDF sayfası hazır."],
  "ogretmenler-gunu": ["24 Kasım Öğretmenler Günü Etkinlikleri", "Okul Öncesi 24 Kasım Öğretmenler Günü Etkinliği", "Öğretmenler Günü için çocukların hazırlayacağı kart ve okul öncesi 24 Kasım etkinlikleri. Kolay malzemeler, adım adım yapılışı, PDF çıktısı."],
  "yerli-mali": ["Yerli Malı Haftası Etkinlikleri", "Okul Öncesi Yerli Malı Haftası Etkinlikleri", "Yerli üretim ve tutumlu olma üzerine okul öncesi Yerli Malı Haftası etkinlikleri. Meyve sepeti çalışmasını PDF indirin, sınıfta uygulayın."],
  "23-nisan": ["23 Nisan Etkinlikleri", "Okul Öncesi 23 Nisan Etkinlikleri ve Boyama", "Ulusal Egemenlik ve Çocuk Bayramı için okul öncesi 23 Nisan etkinlikleri. Bayram balonları çalışmasını PDF indirin, sınıfınızı birlikte süsleyin."],
  "orman-haftasi": ["Orman Haftası Etkinlikleri", "Okul Öncesi Orman Haftası Etkinlikleri", "Ağaç ve orman sevgisini destekleyen okul öncesi Orman Haftası etkinlikleri. Orman canlılarıyla dikkat çalışmasını PDF indirin ve yazdırın."],
  "hayvanlari-koruma-gunu": ["4 Ekim Hayvanları Koruma Günü Etkinlikleri", "Okul Öncesi Hayvanları Koruma Günü Etkinlikleri", "4 Ekim için hayvan sevgisini ve sorumluluğu konuşturan okul öncesi etkinlikler. Hayvan dostlarımızı tanıma çalışmasını PDF indirin, uygulayın."],
  "cocuk-haklari": ["Dünya Çocuk Hakları Günü Etkinlikleri", "Okul Öncesi Çocuk Hakları Günü Etkinlikleri", "20 Kasım Dünya Çocuk Hakları Günü için okul öncesi etkinlikler. Çocukların kendi haklarını çizip anlattığı afiş çalışmasını sınıfta uygulayın."],
  // Uzman onaylı etkinlikler
  "duyusal-etkinlikler": ["Okul Öncesi Duyusal Etkinlikler", "Okul Öncesi Duyusal Etkinlikler ve Oyunlar", "Dokunma, işitme ve görmeyle keşfedilen okul öncesi duyusal etkinlikler. Malzemesi, uygulama adımları ve güvenlik notlarıyla uzman incelemesinden geçti."],
  "fen-ve-doga": ["Okul Öncesi Fen ve Doğa Etkinlikleri", "Okul Öncesi Fen Etkinlikleri ve Deneyleri", "Batan ve yüzen nesneler, tohumun uyanışı, su döngüsü: okul öncesi fen ve doğa etkinlikleri, basit deneyler. Uygulama adımları ve PDF sayfaları."],
  "sanat-ve-yaraticilik": ["Okul Öncesi Yaratıcı Sanat Etkinlikleri", "Okul Öncesi Yaratıcı Sanat Etkinlikleri", "Doğal malzemelerle heykel, yaprak izi ve sürtme baskı gibi açık uçlu okul öncesi sanat etkinlikleri. Süreç odaklı, uzman incelemesinden geçmiş."],
  "matematik-ve-mantik": ["Okul Öncesi Matematik Etkinlikleri", "Okul Öncesi Matematik Etkinlikleri PDF", "Sayma, karşılaştırma, örüntü, grafik ve problem çözme için okul öncesi matematik etkinlikleri. Uygulama adımları ve çalışma sayfalarıyla PDF indirin."],
  "dil-ve-iletisim": ["Okul Öncesi Türkçe Dil Etkinlikleri", "Okul Öncesi Türkçe Etkinlikleri", "Dinleme, anlatma, ilk sesi fark etme ve masal tamamlama üzerine okul öncesi Türkçe etkinlikleri. Uzman incelemesinden geçmiş, adım adım hazır."],
  "drama-ve-hayal-gucu": ["Okul Öncesi Yaratıcı Drama Etkinlikleri", "Okul Öncesi Yaratıcı Drama Etkinlikleri", "Rol oynama, canlandırma ve hayal kurma üzerine okul öncesi yaratıcı drama etkinlikleri. Meslekler, masal kahramanları ve oyuncaklarla hazır akış."],
  "hareket-ve-koordinasyon": ["Okul Öncesi Hareket Etkinlikleri", "Okul Öncesi Hareket ve Koordinasyon Etkinlikleri", "Denge, ritim ve büyük kas becerileri için okul öncesi hareket etkinlikleri. Kumaş oyunları ve orman parkuru, güvenlik notları ve adımlarıyla."],
  "sosyal-ve-duygusal-gelisim": ["Okul Öncesi Sosyal Duygusal Etkinlikler", "Okul Öncesi Duygular ve Sosyal Beceri Etkinlikleri", "Duyguları tanıma, paylaşma, sıra bekleme ve güven üzerine okul öncesi sosyal duygusal etkinlikler. Sohbet soruları ve öğretmen rehberiyle hazır."],
  "stem-ve-kesif": ["Okul Öncesi STEM Etkinlikleri", "Okul Öncesi STEM Etkinlikleri", "Köprü tasarlama ve rüzgârla hareket gibi okul öncesi STEM etkinlikleri. Çocuklar tahmin eder, kurar, dener; adımlar ve malzemeler sizin için hazır."],
  "dikkat-ve-hafiza": ["Okul Öncesi Hafıza Etkinlikleri", "Okul Öncesi Hafıza ve Dikkat Etkinlikleri", "Eşini bulma ve hatırlama oyunlarıyla okul öncesi hafıza etkinlikleri. Kartları PDF indirin, kesin; küçük grupla veya bütün sınıfla birlikte oynayın."],
  "yazdirilabilir-calismalar": ["Uzman Onaylı Çalışma Sayfaları", "Uzman Onaylı Okul Öncesi Çalışma Sayfaları", "Uzman incelemesinden geçmiş okul öncesi çalışma sayfaları. Yaşa göre hazırlanmış, uygulama rehberli sayfaları A4 PDF olarak indirin ve yazdırın."],
  "aileyle-birlikte": ["Aileyle Birlikte Etkinlikler", "Okul Öncesi Aile Etkinlikleri: Evde Birlikte", "Evdeki malzemelerle ailece yapılan okul öncesi etkinlikler. Velilere gönderebileceğiniz kısa yönergeler, öneriler ve yazdırılabilir sayfalar."],
  // Planlar
  "egitim-planlari": ["Okul Öncesi Eğitim Planları", "Okul Öncesi Plan Örnekleri: Günlük ve Aylık", "Okul öncesi günlük, haftalık ve aylık plan örnekleri. Beğendiğiniz planı açın, kendi sınıfınıza göre değiştirin ve düzenli bir PDF olarak indirin."],
  "gunluk-egitim-plani": ["Okul Öncesi Günlük Plan Örnekleri", "Okul Öncesi Günlük Plan Örnekleri PDF", "3-4, 4-5 ve 5-6 yaş için okul öncesi günlük plan örnekleri. Güne başlamadan değerlendirmeye hazır akışı kendinize göre düzenleyin, PDF indirin."],
  "haftalik-egitim-plani": ["Okul Öncesi Haftalık Plan Örnekleri", "Okul Öncesi Haftalık Plan Örnekleri PDF", "Meslekler ve deniz yaşamı gibi temaları haftaya dengeli dağıtan okul öncesi haftalık plan örnekleri. Kendi sınıfınıza uyarlayın, PDF indirin."],
  "aylik-egitim-plani": ["Okul Öncesi Aylık Plan Örnekleri", "Okul Öncesi Aylık Plan Örneği PDF", "Haftalık konu dağılımını, belirli gün ve haftaları birlikte gösteren okul öncesi aylık plan örneği. Kendi ayınıza uyarlayın, PDF olarak indirin."],
  "ogrenme-merkezi-plani": ["Öğrenme Merkezi Planları", "Okul Öncesi Öğrenme Merkezleri Planı", "Okul öncesi öğrenme merkezleri için amacı, materyali ve öğretmen rolü belli plan örneği. Fen ve doğa merkezinden başlayın, kendi merkezinizi kurun."],
  "aile-katilimi": ["Okul Öncesi Aile Katılımı Etkinlikleri", "Okul Öncesi Aile Katılımı Etkinlikleri PDF", "Evde kısa sürede uygulanan okul öncesi aile katılımı etkinlikleri: mutfakta matematik, duygu sohbeti, doğa yürüyüşü. Veliye PDF olarak gönderin."],
  farklilastirma: ["Farklılaştırma Örnekleri", "Okul Öncesi Farklılaştırma Örnekleri", "Aynı etkinliği farklı düzey ve gereksinimlere göre uyarlamak için okul öncesi farklılaştırma örneği. Zenginleştirme ve destekleme önerileriyle."],
  degerlendirme: ["Plan Değerlendirme Örnekleri", "Okul Öncesi Günlük Plan Değerlendirme Örnekleri", "Çocuk, program ve öğretmen açısından okul öncesi plan değerlendirme örneği. Gün sonunda kullanabileceğiniz sorular ve değerlendirme cümleleri."],
  // Sınıf panoları
  "mevsimler-panosu": ["Mevsimler Panosu", "Okul Öncesi Mevsimler Panosu Örnekleri", "İlkbahar, yaz, sonbahar ve kışı gösteren okul öncesi mevsimler panosu. Sınıfınıza göre düzenleyin, A4 veya büyük boy PDF olarak yazdırın."],
  "hava-durumu-panosu": ["Hava Durumu Panosu", "Okul Öncesi Hava Durumu Panosu PDF", "Her sabah birlikte işaretlemek için okul öncesi hava durumu panosu. Güneşli, yağmurlu, karlı görselleri düzenleyin; A4 veya büyük boy yazdırın."],
  "gunun-ogrencisi-panosu": ["Günün Öğrencisi Panosu", "Günün Öğrencisi Panosu – Okul Öncesi PDF", "Her gün bir çocuğu tanıtan, çizim alanlı günün öğrencisi panosu. Okul öncesi sınıfınız için düzenleyin, PDF indirin ve büyük boy yazdırın."],
  "takvim-panolari": ["Takvim Panosu", "Okul Öncesi Takvim Panosu PDF", "Gün, ay ve mevsimi birlikte takip etmek için okul öncesi takvim panosu. Sabah sohbetinizde kullanın; A4 veya büyük boy PDF olarak yazdırın."],
  "haftanin-gunleri-panosu": ["Haftanın Günleri Panosu", "Okul Öncesi Haftanın Günleri Panosu PDF", "Günlerin sırasını ve adını gösteren okul öncesi haftanın günleri panosu. Renkli tasarımı sınıfınıza göre düzenleyin, PDF indirip duvara asın."],
  "aylar-panosu": ["Aylar Panosu", "Okul Öncesi Aylar Panosu PDF", "On iki ayı simgeleriyle tanıtan okul öncesi aylar panosu. Takvim köşeniz için sınıfınıza göre düzenleyin, A4 veya büyük boy PDF yazdırın."],
  "duygu-panosu": ["Duygu Panosu", "Okul Öncesi Duygu Panosu PDF", "Güne başlarken “Bugün nasıl hissediyorum?” sorusunu soran okul öncesi duygu panosu. Yüz ifadeli tasarımı düzenleyin, PDF indirip yazdırın."],
  "sinif-kurallari": ["Sınıf Kuralları Panosu", "Okul Öncesi Sınıf Kuralları Panosu PDF", "Olumlu dille yazılmış, görselli okul öncesi sınıf kuralları panosu. Kuralları çocuklarla birlikte seçin, düzenleyin; PDF olarak yazdırıp asın."],
  "dogum-gunu-panosu": ["Doğum Günü Panosu", "Okul Öncesi Doğum Günü Panosu PDF", "Sınıftaki doğum günlerini aylara göre gösteren okul öncesi doğum günü panosu. Çocukların adlarını ekleyin, PDF indirin ve büyük boy yazdırın."],
  "yardimlasma-paylasma-panosu": ["Yardımlaşma ve Paylaşma Panosu", "Yardımlaşma ve Paylaşma Panosu – Okul Öncesi", "Birlikte yaşamayı kolaylaştıran davranışları gösteren yardımlaşma ve paylaşma panosu. Okul öncesi sınıfınız için düzenleyin, PDF yazdırın."],
  "doga-ve-cevre-panosu": ["Doğa ve Çevre Panosu", "Okul Öncesi Doğa ve Çevre Panosu PDF", "Doğayı koruyan küçük alışkanlıkları hatırlatan okul öncesi çevre panosu. Görselleri sınıfınıza göre düzenleyin, A4 veya büyük boy yazdırın."],
  "saglikli-yasam-panosu": ["Sağlıklı Yaşam Panosu", "Okul Öncesi Sağlıklı Yaşam Panosu PDF", "Beslenme, temizlik, uyku ve hareket alışkanlıklarını gösteren okul öncesi sağlıklı yaşam panosu. Düzenleyin, PDF indirin ve sınıfa asın."],
  "meslekler-panosu": ["Meslekler Panosu", "Okul Öncesi Meslekler Panosu PDF", "Çevremizdeki meslekleri görsellerle tanıtan okul öncesi meslekler panosu. Meslekler haftanız için düzenleyin, A4 veya büyük boy yazdırın."],
  "hayvanlar-panosu": ["Hayvanlar Panosu", "Okul Öncesi Hayvanlar Panosu PDF", "Hayvanları yaşadıkları yere göre tanıtan okul öncesi hayvanlar panosu. Çiftlik, orman ve deniz görsellerini düzenleyin, PDF indirip yazdırın."],
  // Kavram kartları
  "kavram-kartlari": ["Okul Öncesi Kavram Kartları", "Okul Öncesi Kavram Kartları PDF", "Hayvan, meyve, renk, şekil, duygu ve zıt kavramlar için okul öncesi kavram kartları. Kesim çizgili büyük görselleri PDF indirin ve yazdırın."],
  "renk-kartlari": ["Renk Kartları", "Okul Öncesi Renk Kartları PDF", "Temel renkleri tanıtan okul öncesi renk kartları. Hafıza oyunu ve renk avı için kesim çizgili kartları PDF indirin, yazdırın ve hemen kullanın."],
  "sekil-kartlari": ["Şekil Kartları", "Okul Öncesi Geometrik Şekil Kartları PDF", "Daire, kare, üçgen ve dikdörtgen için okul öncesi geometrik şekil kartları. Eşleştirme ve sınıfta şekil avı oyunları için PDF indirin, kesin."],
  "sayi-sekil-kartlari": ["Sayı Kartları", "Okul Öncesi Sayı Kartları 1-10 PDF", "Rakamı ve miktarı birlikte gösteren 1-10 okul öncesi sayı kartları. Sayma, sıralama ve eşleştirme oyunları için PDF indirin, yazdırın."],
  "zit-kavram-kartlari": ["Zıt Kavram Kartları", "Okul Öncesi Zıt Kavramlar Kartları PDF", "Büyük-küçük, az-çok, gece-gündüz gibi okul öncesi zıt kavramlar için ikili kartlar. Kavram öğretimi ve eşleştirme oyunları için PDF indirin."],
  "duygu-kartlari": ["Duygu Kartları", "Okul Öncesi Duygu Kartları PDF", "Mutlu, üzgün, şaşkın, kızgın, korkmuş ve sakin yüzlerle okul öncesi duygu kartları. Sabah sohbeti ve drama için PDF indirin, yazdırın."],
  "hayvan-kartlari": ["Hayvan Kartları", "Okul Öncesi Hayvan Kartları PDF", "Çiftlik, orman ve deniz canlılarından okul öncesi hayvan kartları. Eşleştirme, gruplama ve dil etkinlikleri için PDF indirin, kesip kullanın."],
  "meyve-sebze-kartlari": ["Meyve ve Sebze Kartları", "Okul Öncesi Meyve ve Sebze Kartları PDF", "Mutfaktan tanıdığımız meyve ve sebzelerle okul öncesi kart setleri. Sınıflandırma, hafıza ve sağlıklı beslenme sohbetleri için PDF indirin."],
  "tasit-kartlari": ["Taşıt Kartları", "Okul Öncesi Taşıt Kartları PDF", "Kara, hava ve deniz taşıtlarından okul öncesi taşıt kartları. Trafik haftası, gruplama ve hafıza oyunları için PDF indirin, yazdırıp kesin."],
  "meslek-kartlari": ["Meslek Kartları", "Okul Öncesi Meslek Kartları PDF", "Meslekleri kısa açıklamalarla tanıtan okul öncesi meslek kartları. Drama, tahmin ve eşleştirme etkinlikleri için PDF indirin ve yazdırın."],
  "mevsim-kartlari": ["Mevsim Kartları", "Okul Öncesi Mevsim Kartları PDF", "Mevsimleri ve belirtilerini tanıtan okul öncesi mevsim kartları. Sıralama ve sohbet etkinlikleri için kesim çizgili kartları PDF indirin."],
  "vucudumuz-kartlari": ["Vücudumuz Kartları", "Okul Öncesi Vücudumuz Kartları PDF", "Vücudumuzun bölümlerini tanıtan okul öncesi kartlar. Göster-söyle, dokun ve bul oyunlarında kullanmak için PDF indirin, yazdırın ve kesin."],
  "doga-olaylari-kartlari": ["Doğa Olayları Kartları", "Okul Öncesi Doğa Olayları Kartları PDF", "Yağmur, rüzgâr ve gökkuşağı gibi doğa olaylarını tanıtan okul öncesi kartlar. Fen ve doğa sohbetleriniz için PDF indirin, yazdırıp kesin."],
  "mekansal-kavram-kartlari": ["Mekânsal Kavram Kartları", "Okul Öncesi Mekânsal Kavram Kartları PDF", "İçinde, üstünde, altında, yanında gibi konum sözcükleri için okul öncesi mekânsal kavram kartları. Yönerge oyunları için PDF indirin."],
  // Etiketler
  "sinif-etiketleri": ["Okul Öncesi Sınıf Etiketleri", "Okul Öncesi Sınıf Etiketleri ve İsimlik PDF", "Dolap isimliği, masa isimliği, oyuncak kutusu ve merkez tabelası gibi okul öncesi sınıf etiketleri. Sınıf listenizi yapıştırın, PDF yazdırın."],
  "dolap-isimlikleri": ["Dolap İsimlikleri", "Okul Öncesi Dolap İsimlikleri PDF", "Hayvan görselli okul öncesi dolap isimlikleri. Sınıf listenizi yapıştırın, bütün çocukların adı kendiliğinden yerleşsin; PDF indirip yazdırın."],
  "masa-isimlikleri": ["Masa İsimlikleri", "Okul Öncesi Masa İsimlikleri PDF", "Ortadan katlanıp masada duran, iki yandan okunan okul öncesi masa isimlikleri. Çocukların adlarını yazın, PDF olarak indirip yazdırın."],
  "kitaplik-etiketleri": ["Kitaplık Etiketleri", "Okul Öncesi Kitap Merkezi Etiketleri PDF", "Kitapları konusuna göre yerleştirmek için okul öncesi kitaplık raf etiketleri. Görselli olduğu için çocuklar da kullanır; PDF indirip yazdırın."],
  "ogrenme-merkezi-tabelalari": ["Öğrenme Merkezi Tabelaları", "Okul Öncesi Öğrenme Merkezi Tabelaları PDF", "Blok, sanat, kitap ve fen merkezlerini uzaktan tanıtan okul öncesi öğrenme merkezi tabelaları. Görselli tasarımları PDF indirin ve asın."],
  "oyuncak-kutusu-etiketleri": ["Oyuncak Kutusu Etiketleri", "Okul Öncesi Oyuncak Kutusu Etiketleri PDF", "Toplanma zamanını kolaylaştıran, görselli okul öncesi oyuncak kutusu etiketleri. Çocuk oyuncağın yerini kendi bulur; PDF indirip yapıştırın."],
  "sinif-gorev-kartlari": ["Sınıf Görev Kartları", "Okul Öncesi Sınıf Görev Kartları PDF", "Çiçek sulama, sofra hazırlama ve sıra başı gibi görevler için okul öncesi sınıf görev kartları. PDF indirin, her gün birlikte paylaştırın."],
  "ogrenci-sorumluluk-kartlari": ["Öğrenci Sorumluluk Kartları", "Okul Öncesi Sorumluluk Kartları PDF", "Çocukların kendi sorumluluklarını izlediği okul öncesi sorumluluk kartları. Sınıfta ve evde kullanmak için PDF indirin, düzenleyip yazdırın."],
  // Rutin ve sıralama kartları
  "sinif-materyalleri": ["Okul Öncesi Rutin ve Sıralama Kartları", "Okul Öncesi Sınıf Materyalleri: Rutin Kartları", "Günlük rutin ve hava durumu kartlarıyla okul öncesi sınıf materyalleri. Her gün kullanacağınız kartları PDF indirin, yazdırıp kesin."],
  "gunluk-rutin-kartlari": ["Günlük Rutin Kartları", "Okul Öncesi Günlük Akış Kartları PDF", "Günün akışını çocuklara görünür kılan okul öncesi günlük rutin kartları. Oyun, yemek ve etkinlik saatini sıraya dizin; PDF indirip yazdırın."],
  "hava-durumu-kartlari": ["Hava Durumu Kartları", "Okul Öncesi Hava Durumu Kartları PDF", "Her sabah havayı işaretlemek için güneşli, bulutlu, yağmurlu ve karlı okul öncesi hava durumu kartları. PDF indirin, kesin ve panoya takın."],
  "hikaye-siralama-kartlari": ["Hikâye Sıralama Kartları", "Okul Öncesi Hikâye Sıralama Kartları PDF", "Olayları oluş sırasına koyup anlatmak için okul öncesi hikâye kartları. Dizin, anlatın, sonunu değiştirin; kart setlerini PDF indirin."],
};

/** Google'da ay değil yaş aranıyor: 36–48 ay = 3-4 yaş. Resmî programdaki yaş grupları değişmez. */
export const YAS_SAYFA = [
  { slug: "3-4-yas", yas: "36-48", ad: "3-4 yaş", ay: "36-48 ay", cizim: "ayi", renk: "#FDE3DA", kisa: "Dokunarak, taşıyarak ve taklit ederek öğrenilen kısa etkinlikler",
    seo: ["3-4 Yaş Okul Öncesi Etkinlikleri", "Okul Öncesi Etkinlikleri 3-4 Yaş PDF", "3-4 yaş (36-48 ay) okul öncesi etkinlikleri: kısa yönergeli oyunlar, duyusal çalışmalar, büyük alanlı boyama ve eşleştirme. PDF indirin, yazdırın."] as SeoMetni,
    metin: ["3-4 yaşta çocuklar en çok dokunarak, taşıyarak ve taklit ederek öğrenir. Bu yüzden buradaki etkinlikler tek adımlı yönergelerle başlar ve genellikle 10-20 dakika sürer.", "Boyama sayfasında geniş alanları, eşleştirmede iki veya üç seçeneği tercih edin. Küçük parçalı malzemeleri büyükleriyle değiştirin ve etkinlik boyunca yakınlarında durun."] },
  { slug: "4-5-yas", yas: "48-60", ad: "4-5 yaş", ay: "48-60 ay", cizim: "kelebek", renk: "#DDEFF8", kisa: "Karşılaştırma, gruplama, çizgi çalışması ve ilk makas denemeleri",
    seo: ["4-5 Yaş Okul Öncesi Etkinlikleri", "Okul Öncesi Etkinlikleri 4-5 Yaş PDF", "4-5 yaş (48-60 ay) okul öncesi etkinlikleri: çizgi çalışması, sayılar, örüntü, sanat, oyun ve günlük plan örnekleri. PDF indirin, sınıfta uygulayın."] as SeoMetni,
    metin: ["4-5 yaşta çocuklar iki özelliği karşılaştırmaya, nesneleri gruplamaya ve sırasını beklemeye başlar. Çizgi çalışması, basit örüntü ve kes yapıştır bu yaşta anlam kazanır.", "Etkinlikten sonra “Bunu nasıl buldun?” diye sorun. Çocuğun kendi açıklaması, doğru cevaptan daha çok şey anlatır."] },
  { slug: "5-6-yas", yas: "60-72", ad: "5-6 yaş", ay: "60-72 ay", cizim: "roket", renk: "#E2F1DF", kisa: "Tahmin etme, planlama, sayılar ve okula hazırlık çalışmaları",
    seo: ["5-6 Yaş Okul Öncesi Etkinlikleri", "Okul Öncesi Etkinlikleri 5-6 Yaş PDF", "5-6 yaş (60-72 ay) okul öncesi etkinlikleri: sayılar, boyama, kes yapıştır, deney, oyun ve okula hazırlık çalışma sayfaları. PDF indirin, yazdırın."] as SeoMetni,
    metin: ["5-6 yaşta çocuklar tahmin eder, plan yapar ve düşüncesini anlatır. Bu yaş için sayı, şekil ve çizgi çalışmalarının yanında deney, köprü tasarlama ve hikâye tamamlama gibi çok adımlı etkinlikler de bulursunuz.", "Okula hazırlık yalnızca kalem tutmak değildir. Yönergeyi dinlemek, sırasını beklemek ve bir işi sonuna kadar götürmek de bu sayfadaki etkinliklerin parçasıdır."] },
];

/** Tema → [etkinlik sayfasının adı, etkinliklerde geçen konular, tema paketinin konusu] */
export const TEMA_SEO: Record<string, [ad: string, konu: string, paket: string]> = {
  uzay: ["Uzay", "gezegenler, roket, gece ve gündüz", "gezegenler, Ay ve yıldızlar"],
  hayvanlar: ["Hayvanlar", "çiftlik ve orman hayvanları, gölge eşleştirme", "hayvanları tanıma, gruplama ve koruma"],
  "deniz-yasami": ["Deniz Canlıları", "balıklar, batan ve yüzen nesneler", "deniz canlıları ve temiz denizler"],
  orman: ["Orman", "ağaçlar, orman hayvanları ve doğa", "ağaçlar, orman canlıları ve doğa sevgisi"],
  mevsimler: ["Mevsimler", "sonbahar, kış, ilkbahar ve yaz", "dört mevsim ve doğadaki değişimler"],
  duygular: ["Duygular", "mutlu, üzgün, kızgın ve şaşkın yüzler", "duyguları tanıma ve anlatma"],
  vucudumuz: ["Vücudumuz", "duyu organları ve öz bakım", "vücudumuz, duyularımız ve öz bakım"],
  meslekler: ["Meslekler", "çevremizdeki meslekler ve araçları", "meslekler ve kullanılan araçlar"],
  tasitlar: ["Taşıtlar ve Trafik", "kara, hava ve deniz taşıtları", "taşıtlar ve trafikte güvenli davranış"],
  "geri-donusum": ["Geri Dönüşüm", "atıkları ayırma ve yeniden kullanma", "atıkları ayırma ve israfı önleme"],
  "saglikli-yasam": ["Sağlıklı Yaşam", "beslenme, temizlik, uyku ve hareket", "dengeli beslenme, temizlik ve hareket"],
  "doga-ve-cevre": ["Doğa ve Çevre", "tohum, bitkiler ve böcekler", "bitkiler, böcekler ve çevreye özen"],
  renkler: ["Renkler", "ana ve ara renkler, renk kartları", "renkleri tanıma ve karıştırma"],
  "geometrik-sekiller": ["Geometrik Şekiller", "daire, kare, üçgen ve dikdörtgen", "şekilleri tanıma ve çevrede bulma"],
  ailem: ["Ailem", "aile bağları, paylaşım ve sorumluluk", "aile, paylaşım ve evdeki sorumluluklar"],
  "ulkemi-taniyorum": ["Ülkemi Tanıyorum", "bayrağımız, başkentimiz ve değerlerimiz", "bayrağımız, başkentimiz ve kültürümüz"],
  "okula-baslangic": ["Okula Uyum", "tanışma oyunları, isimlik ve sınıf kuralları", "tanışma, sınıf kuralları ve arkadaşlık"],
  sonbahar: ["Sonbahar", "yaprak sanatı, rüzgâr ve hasat zamanı", "yapraklar, rüzgâr ve hasat zamanı"],
  kis: ["Kış", "kar tanesi, buz deneyi ve kışlık giysiler", "kar, buz ve kışlık giysiler"],
  ilkbahar: ["İlkbahar", "çiçekler, tohum ekimi ve kelebekler", "çiçekler, tohumlar ve böcekler"],
  yaz: ["Yaz", "güneş, gölge, su ve açık hava oyunları", "güneş, su ve açık hava oyunları"],
  ciftlik: ["Çiftlik", "çiftlik hayvanları ve yavruları", "çiftlik hayvanları ve besinlerin yolculuğu"],
  "kitaplar-ve-masallar": ["Masal ve Kitap", "hikâye sıralama, kukla ve masal anlatma", "masallar, kuklalar ve kitap sevgisi"],
  "meyve-ve-sebzeler": ["Meyve ve Sebze", "meyve sepeti, sebze baskısı ve yerli malı", "meyveler, sebzeler ve yerli ürünler"],
};

/** Akıllı tahta kategorileri */
export const TAHTA_SEO: Record<string, SeoMetni> = {
  "sanat-atolyesi": ["Okul Öncesi Sanat Oyunları", "Okul Öncesi Ebru ve Sanat Oyunu – Akıllı Tahta", "Suya boya damlatıp çubuk ve tarakla desen yapılan okul öncesi ebru oyunu. Çocuk kendi ebrusunu yapar, kâğıda geçirir; doğrusu yanlışı yoktur."],
  "hikaye-ve-kukla": ["Okul Öncesi Kukla ve Hikâye Oyunları", "Okul Öncesi Kukla ve Hikâye Anlatma Oyunu", "Kahramanı, yeri ve olayı çocukların seçtiği kukla sahnesi. Akıllı tahtada kuklaları oynatıp kendi hikâyelerini anlatır, başka bir son bulurlar."],
  "deney-ve-kesif": ["Okul Öncesi Deney ve Fen Oyunları", "Okul Öncesi Deney Oyunları – Akıllı Tahta", "Yüzer mi, batar mı? Önce tahmin edilen, sonra denenen okul öncesi fen oyunu. Hamurdan kayık yapın, ardından aynı deneyi sınıfta suyla kurun."],
  "saglikli-aliskanliklar": ["Okul Öncesi El Yıkama ve Öz Bakım Oyunları", "El Yıkama Oyunu – Okul Öncesi Akıllı Tahta", "Avuç içi, parmak arası ve tırnaklar: el yıkama adımlarını bütün sınıfın hareketle yaptığı okul öncesi oyun. Sayarak ovun, durulayın, kurulayın."],
  "hareket-ve-ritim": ["Okul Öncesi Hareketli Oyunlar ve Ritim Oyunları", "Hareketli Akıllı Tahta Oyunları – Okul Öncesi", "Bütün sınıfın ayağa kalktığı okul öncesi akıllı tahta oyunları: müzik durunca heykel, deve-cüce gibi komutlar ve hece davulu. Dans, ritim, hareket."],
  "ilk-kodlama": ["Okul Öncesi Kodlama Oyunları", "Okul Öncesi Kodlama Oyunları – Akıllı Tahta", "Okları sıraya dizip arıyı çiçeğe uçuran okul öncesi kodlama oyunu. Üç zorluk düzeyi, akıllı tahta için büyük düğmeler ve ekransız kodlama önerisi."],
  "hafiza-oyunlari": ["Okul Öncesi Hafıza Oyunları", "Okul Öncesi Hafıza Oyunları – Akıllı Tahta", "Okul öncesi hafıza oyunu: kartları çevirin, eşini birlikte hatırlayın. Kart sayısı yaşa göre değişir; akıllı tahtada tam ekran, sınıfça oynanır."],
  "gorsel-eslestirme": ["Okul Öncesi Eşleştirme Oyunları", "Okul Öncesi Eşleştirme Oyunu – Akıllı Tahta", "Aynı olanı bulan ve seçimini anlatan çocuklar için okul öncesi eşleştirme oyunu. Akıllı tahtada, dokunmatik ve sesli yönergeyle birlikte oynayın."],
  "golge-eslestirme": ["Gölge Eşleştirme Oyunları", "Gölge Eşleştirme Oyunu – Okul Öncesi Akıllı Tahta", "Resmi gölgesiyle buluşturan okul öncesi gölge eşleştirme oyunları. Hayvanlar ve nesnelerle, akıllı tahtada büyük dokunma alanlarıyla oynanır."],
  "renkleri-kesfediyorum": ["Okul Öncesi Renk Oyunları", "Okul Öncesi Renkler Oyunu – Akıllı Tahta", "Renkleri tanıma ve çevredeki nesnelerle eşleştirme için okul öncesi renk oyunları. Akıllı tahtada oynayın, ardından sınıfta renk avına çıkın."],
  "sekilleri-taniyorum": ["Okul Öncesi Şekil Oyunları", "Okul Öncesi Şekiller Oyunu – Akıllı Tahta", "Daire, kare ve üçgeni çizgi hâliyle eşleştiren okul öncesi şekil oyunları. Akıllı tahtada sınıfça, büyük dokunma alanları ve sesli yönergeyle oynanır."],
  "oruntu-olusturuyorum": ["Okul Öncesi Örüntü Oyunları", "Okul Öncesi Örüntü Oyunu – Akıllı Tahta", "Kuralı bulan, sürdüren ve kendi örüntüsünü kuran çocuklar için okul öncesi örüntü oyunları. Akıllı tahtada üç zorluk düzeyiyle birlikte oynayın."],
  "sayma-ve-miktar": ["Okul Öncesi Matematik ve Sayma Oyunları", "Okul Öncesi Matematik Oyunları – Akıllı Tahta", "Sayma, istenen miktarı seçme ve az-çok karşılaştırma için okul öncesi matematik oyunları. Akıllı tahtada nesnelere dokunarak birlikte sayın."],
  "siralama-ve-gruplama": ["Sıralama ve Gruplama Oyunları", "Sıralama ve Gruplama Oyunları – Okul Öncesi", "Nesneleri büyüklüğüne ve özelliğine göre dizen, gruplayan okul öncesi oyunlar. Akıllı tahtada sürükle bırak ile oynanır, ölçüt birlikte konuşulur."],
  "parca-butun": ["Parça Bütün Oyunları", "Parça Bütün ve Yapboz Oyunları – Okul Öncesi", "Eksik parçayı tahmin eden, bütünü tamamlayan okul öncesi parça bütün oyunları. Akıllı tahtada yapboz keyfiyle, sınıfça ve reklamsız oynanır."],
  "hikayeyi-sirala": ["Hikâye Sıralama Oyunları", "Hikâye Sıralama Oyunu – Okul Öncesi", "Karışık sahneleri oluş sırasına koyup birlikte anlatmak için okul öncesi hikâye sıralama oyunu. Akıllı tahtada resimli kartlarla oynayın."],
  "dikkat-ve-gorsel-algi": ["Okul Öncesi Dikkat Oyunları", "Okul Öncesi Dikkat Oyunları – Akıllı Tahta", "Farkı bulma, arama ve görselleri tarama üzerine okul öncesi dikkat oyunları. Akıllı tahtada tam ekran ve sesli yönergeyle, sınıfça oynanır."],
  "sesleri-kesfediyorum": ["Okul Öncesi Ses Oyunları", "Okul Öncesi Ses ve Ritim Oyunları", "Renkli zillerle ezgi çalma ve duyduğunu resimle eşleştirme üzerine okul öncesi ses oyunları. Dinleyin, hatırlayın, akıllı tahtada birlikte çalın."],
  "doga-ve-canlilar": ["Doğa ve Hayvan Oyunları", "Okul Öncesi Hayvanlar ve Doğa Oyunları", "Canlıyı cansızdan ayırma ve hayvanları yaşadığı yere yerleştirme üzerine okul öncesi oyunlar. Akıllı tahtada oynayın, sınıfta sohbeti sürdürün."],
  "duygulari-taniyorum": ["Okul Öncesi Duygu Oyunları", "Okul Öncesi Duygular Oyunu – Akıllı Tahta", "Yüz ifadelerini yorumlayan ve duyguları konuşturan okul öncesi duygu oyunları. Yanlış cevap yoktur; akıllı tahtada açık uçlu sorularla oynanır."],
  "yon-ve-mekansal-algi": ["Yön ve Mekân Oyunları", "Okul Öncesi Yön ve Mekân Kavramları Oyunları", "Altında, üstünde, sağ, sol gibi kavramları çalıştıran okul öncesi yön oyunları. Akıllı tahtada yolu birlikte tahmin edin, sonra sınıfta uygulayın."],
};

/** Kavram ve Dikkat Laboratuvarı kategorileri */
export const LAB_SEO: Record<string, SeoMetni> = {
  "gorsel-algi": ["Görsel Algı Etkinlikleri", "Okul Öncesi Görsel Algı Etkinlikleri", "Aynıyı ve farklıyı görme, gölge ve ayrıntı bulma üzerine okul öncesi görsel algı etkinlikleri. Yaşa göre hem oyun hem yazdırılabilir çalışma sayfası."],
  "dikkat-ve-odaklanma": ["Dikkat Geliştirme Etkinlikleri", "Okul Öncesi Dikkat Geliştirme Etkinlikleri", "Hedefi arama, düzenli tarama ve yönerge izleme üzerine okul öncesi dikkat geliştirme etkinlikleri. Tahtada oynayın, çalışma sayfasını yazdırın."],
  "oruntu-etkinlikleri": ["Örüntü Etkinlikleri", "Okul Öncesi Örüntü Etkinlikleri", "Tekrar eden kuralı bulma, kural değiştirme ve sıraya koyma üzerine okul öncesi örüntü etkinlikleri. Üç yaş grubu için oyun ve çalışma sayfası."],
  "matematiksel-kavramlar": ["Matematiksel Kavram Etkinlikleri", "Okul Öncesi Matematiksel Kavram Etkinlikleri", "Az-çok, büyük-küçük, uzun-kısa, ağır-hafif gibi okul öncesi kavram çalışmaları. Karşılaştırarak öğreten oyunlar ve yazdırılabilir sayfalar."],
  "mekansal-algi": ["Mekânsal Algı Etkinlikleri", "Okul Öncesi Mekânsal Algı Etkinlikleri", "Konum belirleme, yön bulma, yapı kurma ve parçaları birleştirme üzerine okul öncesi mekânsal algı etkinlikleri. Oyunu ve çalışma sayfası birlikte."],
  "siniflandirma-ve-kesif": ["Sınıflandırma ve Keşif Etkinlikleri", "Sınıflandırma ve Keşif Etkinlikleri – Okul Öncesi", "Canlıları, taşıtları, yiyecekleri ve mevsimleri özelliklerine göre gruplayan okul öncesi keşif etkinlikleri. Oyun, çalışma sayfası ve rehberiyle."],
};

/** Bölüm ana sayfaları ve bilgi sayfaları: yol → [H1, başlık, açıklama] */
export const SAYFA_SEO = {
  "/etkinlikler": ["Okul Öncesi Etkinlikleri", "Okul Öncesi Etkinlikleri PDF: 3-6 Yaş", "Okul öncesi etkinlikleri: boyama, çalışma sayfası, sanat, oyun, hikâye ve drama. 3-4, 4-5 ve 5-6 yaşa göre süzün, PDF indirin, planınıza ekleyin."],
  "/okul-oncesi-etkinlikleri": ["Uzman Onaylı Okul Öncesi Etkinlikleri", "Uzman Onaylı Okul Öncesi Etkinlik Örnekleri", "Uzman incelemesinden geçmiş okul öncesi etkinlik örnekleri. Fen, matematik, sanat, drama ve duyusal etkinlikler; adımları, soruları ve PDF'iyle hazır."],
  "/planlar": ["Okul Öncesi Eğitim Planları", "Okul Öncesi Plan Örnekleri: Günlük ve Aylık", "Okul öncesi günlük, haftalık ve aylık plan örnekleri. Beğendiğiniz planı açın, kendi sınıfınıza göre değiştirin ve düzenli bir PDF olarak indirin."],
  "/planla": ["Okul Öncesi Plan Hazırlama", "Okul Öncesi Plan Hazırlama Programı", "Okul öncesi günlük, haftalık ve aylık planınızı hazırlayın. Konuyu seçin, etkinlikleriyle dolu plan gelsin; dilediğiniz gibi düzenleyin, PDF alın."],
  "/ogretmen-evraklari": ["Okul Öncesi Öğretmen Evrakları", "Okul Öncesi Öğretmen Evrakları ve Tutanaklar", "Okul öncesi evrakları: zümre ve veli toplantısı tutanağı, izin belgesi, gezi dosyası, rehberlik planı, çizelgeler. Ekranda doldurun, imzaya hazır PDF alın."],
  "/temalar": ["Okul Öncesi Temalar ve Projeler", "Okul Öncesi Temalar ve Etkinlik Paketleri", "Uzay, hayvanlar, mevsimler, meslekler ve daha fazlası: okul öncesi temalar için günlük plan, çalışma sayfası, kart, sanat ve aile katılımı bir arada."],
  "/akilli-tahta": ["Okul Öncesi Akıllı Tahta Oyunları", "Okul Öncesi Akıllı Tahta Oyunları", "Ebru, kukla, orkestra, deney, hafıza ve sayma: sınıfça oynanan okul öncesi akıllı tahta oyunları. Tam ekran, dokunmatik, sesli ve reklamsız."],
  "/kavram-ve-dikkat": ["Okul Öncesi Kavram ve Dikkat Etkinlikleri", "Okul Öncesi Kavram ve Dikkat Etkinlikleri", "Okul öncesi kavram çalışmaları ve dikkat etkinlikleri. Her etkinliğin üç yaş grubu için ayrı oyunu, çalışma sayfası ve öğretmen rehberi bulunur."],
  "/sinif-panosu": ["Okul Öncesi Sınıf Panosu Örnekleri", "Okul Öncesi Pano Örnekleri ve Sınıf Panosu", "Okul öncesi pano örnekleri: mevsimler, hava durumu, duygu, doğum günü, takvim ve sınıf kuralları. Kendinize göre düzenleyin, büyük boy yazdırın."],
  "/yazdirilabilir-materyaller": ["Okul Öncesi Yazdırılabilir Materyaller", "Okul Öncesi Materyal Örnekleri PDF", "Kavram kartları, isimlikler, sınıf etiketleri ve çalışma sayfalarıyla okul öncesi materyal örnekleri. Düzenleyin, renkli veya siyah-beyaz yazdırın."],
  "/tasarla": ["Okul Öncesi Materyal Tasarımı", "Okul Öncesi Materyal, Afiş ve Davetiye Tasarımı", "Okul öncesi afiş, davetiye, 2027 takvimi, boyama sayfası, isimlik ve pano yazısı tasarlayın. Temayı seçin, çizimleri sürükleyin, PDF indirin."],
  "/tasarla/2027-takvimi": ["2027 Fotoğraflı Takvim Hazırlama", "2027 Takvimi Hazırlama – Fotoğraflı Takvim", "Çocukların fotoğraflarıyla 2027 takvimi hazırlayın. Arka planı silin, okul öncesi şablonlardan seçin, bayramlar işaretli gelsin, PDF olarak yazdırın."],
  "/fiyatlandirma": ["Üyelik", "Üyelik ve Fiyatlar", "Ücretsiz başlayın: örnek etkinlikler, plan ve tasarım araçları açık. Akıllı tahta oyunları, uzman onaylı etkinlikler ve sınırsız kullanım Premium'da."],
  "/maarif-modeli-yaklasimi": ["Okul Öncesi Maarif Modeli Yaklaşımımız", "Okul Öncesi Maarif Modeli ile Çalışma", "Etkinlikleri okul öncesi Maarif Modeli programıyla nasıl ilişkilendiriyoruz? Yaş grubu, öğrenme çıktısı ve uzman incelemesi adımlarını açıkça anlatıyoruz."],
  "/lisans": ["Lisans Koşulları", "Materyal Lisans Koşulları", "Minik Fikirler'den indirdiğiniz etkinlik, kart ve panoları nasıl kullanabilirsiniz? Sınıfta çoğaltma, paylaşma ve ticari kullanım kuralları sade dille."],
  "/gizlilik": ["Gizlilik", "Gizlilik ve Kişisel Veriler", "Minik Fikirler hangi bilgileri, neden ve ne kadar süre tutar? Hesabınız, hazırladığınız planlar ve verilerinizi silme hakkınız üzerine açık anlatım."],
  "/kullanim-kosullari": ["Kullanım Koşulları", "Kullanım Koşulları", "Minik Fikirler'i kullanırken geçerli olan temel kurallar: üyelik, içerik kullanımı, hazırladığınız çalışmalar ve sorumluluklar. Kısa ve anlaşılır."],
} satisfies Record<string, SeoMetni>;

/** Tek içeriğin başlığına eklenen tür adı: önce kategoriye, sonra materyal türüne bakılır. */
export const ICERIK_ADI: Record<string, string> = {
  boyama: "Boyama Sayfası", eslestirme: "Eşleştirme Çalışması", "kes-yapistir": "Kes Yapıştır Etkinliği", labirent: "Labirent Etkinliği", oruntu: "Örüntü Çalışması", "golge-eslestirme": "Gölge Eşleştirme", "gorsel-algi": "Görsel Algı Çalışması", dikkat: "Dikkat Çalışması", siniflandirma: "Sınıflandırma Etkinliği", siralama: "Sıralama Etkinliği", "parca-butun": "Parça Bütün Etkinliği", "cizgi-calismalari": "Çizgi Çalışması", "sayi-calismalari": "Sayı Çalışması", "sekil-calismalari": "Şekil Çalışması", "ince-motor": "İnce Motor Çalışması",
  "kagit-katlama": "Kâğıt Katlama Etkinliği", kolaj: "Kolaj Çalışması", "parmak-boyama": "Parmak Boyama Etkinliği", "cumhuriyet-bayrami": "29 Ekim Etkinliği", "10-kasim": "10 Kasım Etkinliği", "ogretmenler-gunu": "24 Kasım Etkinliği", "yerli-mali": "Yerli Malı Etkinliği", "23-nisan": "23 Nisan Etkinliği", "orman-haftasi": "Orman Haftası Etkinliği", "hayvanlari-koruma-gunu": "4 Ekim Etkinliği", "cocuk-haklari": "Çocuk Hakları Etkinliği",
  "tema-paketi": "Günlük Plan", "calisma-kagidi": "Çalışma Sayfası", "kart-seti": "Kavram Kartları", pano: "Sınıf Panosu", etiket: "Sınıf Etiketi", sanat: "Sanat Etkinliği", hikaye: "Hikâye", drama: "Drama Etkinliği", "parmak-oyunu": "Parmak Oyunu", tekerleme: "Tekerleme", bilmece: "Bilmeceler", oyun: "Oyun Etkinliği", plan: "Plan Örneği", aile: "Aile Katılımı Etkinliği", etkinlik: "Etkinlik",
};

/** Ana sayfada, öğretmenlerin en çok aradığı konulara giden bağlantılar */
export const COK_ARANAN: [string, [ad: string, yol: string][]][] = [
  ["Yazdırılabilir sayfalar", [["Okul öncesi boyama sayfaları", "/etkinlikler/boyama"], ["Çizgi çalışması", "/etkinlikler/cizgi-calismalari"], ["Sayılar çalışma sayfası", "/etkinlikler/sayi-calismalari"], ["Eşleştirme etkinlikleri", "/etkinlikler/eslestirme"], ["Örüntü çalışması", "/etkinlikler/oruntu"], ["Kes yapıştır etkinlikleri", "/etkinlikler/kes-yapistir"], ["Dikkat çalışmaları", "/etkinlikler/dikkat"], ["Kavram kartları", "/yazdirilabilir-materyaller/kavram-kartlari"]]],
  ["Sınıf etkinlikleri", [["Okul öncesi sanat etkinlikleri", "/etkinlikler/sanat-ve-el-isi"], ["Fen ve doğa etkinlikleri, deneyler", "/etkinlikler/fen-ve-doga"], ["Matematik etkinlikleri", "/etkinlikler/matematik-ve-mantik"], ["Türkçe dil etkinlikleri", "/etkinlikler/dil-ve-iletisim"], ["Drama etkinlikleri", "/etkinlikler/drama"], ["Oyun etkinlikleri", "/etkinlikler/hareket-oyunlari"], ["Duyusal etkinlikler", "/etkinlikler/duyusal-etkinlikler"], ["Kısa hikâyeler", "/etkinlikler/hikayeler"]]],
  ["Plan ve sınıf düzeni", [["Okul öncesi günlük plan örnekleri", "/planlar/gunluk-egitim-plani"], ["Aylık plan örneği", "/planlar/aylik-egitim-plani"], ["Okul öncesi evrakları ve tutanaklar", "/ogretmen-evraklari"], ["Plan değerlendirme örnekleri", "/planlar/degerlendirme"], ["Aile katılımı etkinlikleri", "/planlar/aile-katilimi"], ["Pano örnekleri", "/sinif-panosu"], ["Dolap ve masa isimlikleri", "/yazdirilabilir-materyaller/sinif-etiketleri"], ["Belirli gün ve haftalar", "/etkinlikler/ozel-gunler"], ["Maarif Modeli yaklaşımımız", "/maarif-modeli-yaklasimi"]]],
];
