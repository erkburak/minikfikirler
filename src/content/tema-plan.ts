/** Planların kendiliğinden dolması için her temanın kavramları, alan etkinliklerinin malzemeleri ve sekiz öğrenme merkezi. Resmî öğrenme çıktısı değildir. */
export type TemaPlan = { kavram: string; /** Tema paketindeki alan adı → malzemeler */ malzeme: Record<string, string>; /** Merkez anahtarı → [etkinlik, materyal] */ merkez: Record<string, [string, string]> };
const ALAN = ["Türkçe", "Matematik", "Fen", "Sanat", "Müzik", "Hareket", "Drama"], MERKEZ = ["blok", "kitap", "sanat", "fen", "muzik", "dramatik", "matematik", "duyu"];
const p = (kavram: string, malzeme: string, merkez: string): TemaPlan => ({ kavram, malzeme: Object.fromEntries(malzeme.split("|").map((m, i) => [ALAN[i], m.trim()]).filter(([, m]) => m)), merkez: Object.fromEntries(merkez.trim().split("\n").map((l, i) => { const [e, m] = l.split(">"); return [MERKEZ[i], [e.trim(), m.trim()]]; })) });

export const TEMA_PLAN: Record<string, TemaPlan> = {
  uzay: p("gezegen, roket, yıldız, Dünya, gece, gündüz", "el feneri, büyük kâğıt, kalem|farklı boyda beş top|top, el feneri|koyu fon kartonu, tebeşir, folyo, yapıştırıcı|ritim aletleri|yastıklar|büyük karton kutu, boya", `
Roket ve fırlatma rampası kurma; en yüksek roketi deneme>Bloklar, karton rulolar
Uzay kitaplarının resimlerine bakıp hayalî bir gezegen anlatma>Uzay konulu kitaplar, kavram kartları
Kendi gezegenini tasarlayıp ona ad verme>Daire kâğıtlar, pastel boya, artık kumaş
El feneriyle nesnelerin gölgesini büyütüp küçültme>El feneri, oyuncaklar, beyaz kâğıt
Uzay sessizliği ve kalkış gürültüsünü çalgılarla anlatma>Davul, marakas, üçgen zil
Uzay istasyonunda kaptan ve mürettebat oyunu>Karton kutu, eski klavye, kulaklık
Yıldızları büyüklüğüne göre dizme ve sayma>Farklı boyda karton yıldızlar
Siyah kumda gezegen izleri bırakma>Tepsi, ince kum, büyük taşlar`),
  hayvanlar: p("evcil, yabani, yavru, yaşam alanı, pati, kanat", "hayvan kartları|tavuk, kedi ve balık kartları|üç çember, hayvan kartları|kâğıt tabak, pamuk, siyah karton, yapıştırıcı||hareketli bir müzik|oyuncak hayvanlar, oyuncak doktor seti", `
Hayvanlara uygun büyüklükte barınak yapma>Bloklar, oyuncak hayvanlar
Hayvan kitaplarına bakıp hayvanın gününü anlatma>Hayvan konulu kitaplar, parmak kuklalar
Pati ve kanat izlerinden desen oluşturma>Sünger, boya, kâğıt
Tüy, yün ve deri dokusunu büyüteçle inceleme>Tüy, yün, kumaş parçaları, büyüteç
Hayvan yürüyüşlerine uygun ritim bulma>Davul, tahta çubuklar
Veteriner kliniğinde muayene ve bakım>Oyuncak hayvanlar, sargı bezi, önlük
Hayvanları ayak sayısına ve boyuna göre gruplama>Hayvan kartları, sayı kartları
Samanın içinde saklanan hayvanları dokunarak bulma>Saman ya da kâğıt şeritler, büyük oyuncak hayvanlar`),
  "deniz-yasami": p("derin, dalga, yüzen, batan, kıyı, balık", "deniz sesi kaydı|karton balıklar, mıknatıslı olta, sayı kutuları|su kabı, mantar, taş, kaşık, plastik kapak, tablo|su, bulaşık deterjanı, mavi boya, delinmiş pipet, kâğıt||geniş alan|mavi örtü, temiz atıklar", `
Liman ve deniz feneri kurma; gemilere yer açma>Bloklar, oyuncak gemiler, mavi kumaş
Deniz canlılarını kitapta bulup hareketini gösterme>Deniz konulu kitaplar, kavram kartları
Ahtapot ve denizanası tasarlama>Kâğıt tabak, krep kâğıdı şeritler, yapıştırıcı
Hangi malzemeden yapılan sal yüzer, deneme>Su kabı, folyo, karton, mantar
Dalga sesini çalgılarla büyütüp küçültme>Marakas, davul, kum torbası
Balıkçı teknesi ve dalgıç oyunu>Büyük kutu, ip, deniz gözlüğü
Kabukları boyuna göre dizme ve sayma>Büyük deniz kabukları, sayı kartları
Suda saklanan nesneleri kepçeyle toplama>Mavi su, kepçe, büyük plastik balıklar`),
  orman: p("kök, gövde, dal, yaprak, kozalak, yuva", "büyük kâğıt, kalem|farklı boyda yapraklar|kâğıt, pastel boya|yaprak, boya, fırça, kâğıt|kâğıt parçaları||temiz atıklar, korucu şapkası", `
Orman ve hayvan yuvaları kurma>Tahta bloklar, kozalak, oyuncak hayvanlar
Orman masalı seçip resimlerinden anlatma>Orman konulu kitaplar, kuklalar
Dal ve yapraklarla resim çerçevesi yapma>Yere düşmüş dallar, yaprak, yapıştırıcı
Kabuk, yaprak ve kozalağı büyüteçle inceleme>Doğal malzemeler, büyüteç, çizim kâğıdı
Tahta sesleriyle orman müziği yapma>Tahta çubuklar, ksilofon
Kamp ve korucu oyunu>Çadır ya da örtü, sırt çantası, dürbün
Kozalakları sayma ve büyükten küçüğe dizme>Kozalaklar, sayı kartları
Yaprak dolu kutuda farklı dokuları bulma>Büyük kutu, kuru yaprak, ağaç kabuğu`),
  mevsimler: p("ilkbahar, yaz, sonbahar, kış, sıcak, soğuk", "bavul, şapka, atkı, şemsiye|hava durumu tablosu, işaretler|buz parçaları, iki tabak|kâğıt, parmak boyası|kapağı yapıştırılmış pirinçli şişeler|güneş kartı|yastık, örtü, oyuncak ayı", `
Yağmurdan ve kardan koruyan bir ev yapma>Bloklar, kumaş parçaları
Dört mevsimi anlatan resimleri sıraya koyma>Mevsim kitapları, mevsim kartları
Sevdiği mevsimi dört farklı malzemeyle anlatma>Pamuk, yaprak, kumaş, boya
Rüzgârın neyi hareket ettirdiğini deneme>Karton yelpaze, tüy, kâğıt, taş
Yağmur, rüzgâr ve gök gürültüsü seslerini çalma>Yağmur çubuğu, davul
Havaya uygun giyinme ve hava durumu sunma>Şapka, atkı, eldiven, güneş gözlüğü
Giysileri mevsimlere göre gruplama ve sayma>Giysi kartları, dört çember
Sıcak ve soğuk nesneleri karşılaştırma>Ilık ve soğuk su torbaları, buz`),
  duygular: p("mutlu, üzgün, kızgın, şaşkın, korkmuş, sakin", "duygu kartları|duygu sütunları, çocukların sembolleri||boya, kâğıt, farklı müzikler|farklı müzikler||ayna", `
Birlikte dostluk köprüsü kurma>Bloklar, oyuncak insanlar
Kitaptaki kahramanın ne hissettiğini konuşma>Duygu konulu kitaplar, duygu kartları
Değişen yüz ifadeleri tasarlama>Kâğıt tabak, kaş ve ağız parçaları
Aynada yüzün nasıl değiştiğini gözleme>El aynaları, duygu kartları
Duyguya uygun ses ve ritim bulma>Davul, üçgen zil, ksilofon
Kuklaların sorununu birlikte çözme>El kuklaları, küçük sahne
Bugünkü duyguları grafiğe koyma ve sayma>Duygu kartları, büyük kâğıt
Sakinleşme köşesinde yumuşak nesneleri tanıma>Yastık, yumuşak kumaşlar, stres topu`),
  vucudumuz: p("göz, kulak, el, ayak, kalp, duyu", "beden kartları|masa, halı, kayıt kâğıdı|kapalı kutu, pamuk, büyük taş, kozalak|büyük kâğıt, boya||ritimli bir müzik|oyuncak doktor seti, diş modeli, büyük fırça", `
Kendi boyu kadar kule kurmayı deneme>Büyük bloklar
Beden kitaplarını inceleyip bölümleri gösterme>Beden konulu kitaplar, kavram kartları
El ve ayak izlerinden canlı oluşturma>Boya, büyük kâğıt, ıslak mendil
Kalp sesini koşmadan önce ve sonra dinleme>Oyuncak stetoskop, kum saati
Bedenle çıkarılan sesleri kaydedip dinleme>Ses kayıt aracı, ritim kartları
Diş hekimi ve göz doktoru oyunu>Önlük, ayna, büyük harfli pano
Kaç parmak, kaç dizim var; sayıp işaretleme>Sayı kartları, el çizimleri
Kokuları ve dokuları gözü kapalı eşleştirme>Koku kavanozları, kumaş parçaları`),
  meslekler: p("meslek, araç gereç, üniforma, emek, iş birliği", "meslek kartları|oyun hamuru, tepsi, sipariş kartları|büyüteç, fırça, metre|karton şeritler, boya, yapıştırıcı|ritim çubukları|tünel, denge çizgisi, küçük kovalar|kutular, oyuncak kasa, önlük, paketler", `
Mühendis gibi önce çizip sonra bina yapma>Bloklar, kâğıt, baret
Meslek kitaplarında araçları bulma>Meslek konulu kitaplar, kavram kartları
Çalışmak istediği yerin tabelasını yapma>Karton, boya, dergi resimleri
Hangi araç hangi işi kolaylaştırır, deneme>Büyüteç, huni, metre, fırça
İş seslerini çalgılarla taklit etme>Tahta çubuklar, davul, zil
Fırın, postane ya da hastane köşesinde rol yapma>Önlük, tartı, zarflar, oyuncak kasa
Siparişe göre sayıp paketleme>Oyun hamuru, tepsi, sayı kartları
Hamur yoğurma ve şekil verme>Oyun hamuru, merdane, kalıplar`),
  tasitlar: p("kara, deniz, hava, hızlı, yavaş, trafik", "oyuncak direksiyon, bilet kâğıtları|bisiklet, araba ve kamyon kartları|oyuncak araba, rampa tahtası, ip|karton kutu, kapaklar, boya|ritim aletleri|kırmızı, sarı ve yeşil kartlar|tebeşir ya da kâğıt bant, trafik işaretleri", `
Yol, köprü ve otopark yapma>Bloklar, oyuncak arabalar, kâğıt bant
Taşıtların nereye gittiğini resimlerden anlatma>Taşıt konulu kitaplar, kavram kartları
Tekerlek izleriyle resim yapma>Oyuncak araba, boya, büyük kâğıt
Halı, tahta ve kâğıtta arabanın hızını karşılaştırma>Rampa, farklı zeminler, oyuncak araba
Taşıt seslerini çalgılarla anlatma>Zil, davul, ksilofon
Otobüs terminali ve bilet gişesi oyunu>Sandalyeler, bilet, şapka
Arabaları rengine ve boyuna göre park etme>Numaralı otopark çizimi, oyuncak arabalar
Kumda yol açma ve taşıt yürütme>Kum tepsisi, büyük oyuncak kamyon`),
  "geri-donusum": p("kâğıt, plastik, cam, metal, atık, dönüşüm", "üç yolculuk resmi|temiz kâğıt, plastik ve cam görselli kutular|saksı, toprak, elma kabuğu, plastik parçası|temiz büyük kapaklar, karton, yapıştırıcı|karton kutu, kapağı yapıştırılmış şişe|atık kartları, işaretli kutular|karton kutu, boya", `
Temiz kutularla şehir kurma>Karton kutular, rulolar, bant
Çevre kitabına bakıp dünyaya bir söz verme>Çevre konulu kitaplar, not kâğıtları
Ruloları hayvana ya da oyuncağa dönüştürme>Karton rulo, kâğıt, yapıştırıcı
Kâğıdı ıslatıp yeni kâğıt hamuru yapma>Eski gazete, su, süzgeç
Atıklardan yapılan çalgıları deneme>Kutu davul, lastikli kutu, marakas
Dönüşüm merkezinde çalışan ve taşıyıcı oyunu>Üç kutu, eldiven, yelek
Kapakları rengine göre gruplama ve sayma>Temiz büyük kapaklar, sayı kartları
Kâğıt şeritlerin içinde gizlenenleri bulma>Büyük kutu, kâğıt şeritler, büyük nesneler`),
  "saglikli-yasam": p("temiz, kirli, besin, uyku, hareket, su", "besin kartları|elma ve muz kartları|geniş kap, su, karabiber, sabun|kâğıt tabak, dergi resimleri, yapıştırıcı||hareket zarı|oyuncak besinler, tezgâh, sepet", `
Spor parkuru ve oyun alanı tasarlama>Bloklar, ip, küçük huniler
Sağlık kitabındaki sabah rutinini sıralama>Sağlık konulu kitaplar, sıra kartları
Gökkuşağı tabağı oluşturma>Kâğıt tabak, renkli kâğıt, boya
Ellerdeki unu suyla ve sabunla yıkayıp karşılaştırma>Un, su, sabun, havlu
Hareketli ve dinlendirici müziği ayırt etme>Müzik çalar, eşarplar
Sağlık merkezi ve manav oyunu>Önlük, oyuncak besinler, tartı
Besinleri rengine göre gruplama ve sayma>Besin kartları, renkli tabaklar
Köpükle oyuncakları temizleme>Ilık su, sabun, sünger, oyuncaklar`),
  "doga-ve-cevre": p("tohum, toprak, su, güneş, böcek, bitki", "tohum, filiz ve çiçek kartları|kâğıt çiçekler, taç yapraklar, zar|büyük fasulye, pamuk, iki kap|süzülmüş toprak, su, tutkal, fırça|ritim aleti||kâğıt parçaları, karınca antenleri", `
Böcekler için bahçe ve yuva kurma>Bloklar, yeşil kumaş, oyuncak böcekler
Bitkinin büyümesini resimlerden anlatma>Doğa konulu kitaplar, sıra kartları
Doğal malzemelerle kolaj yapma>Yaprak, çiçek, karton, yapıştırıcı
Fasulyeyi izleyip günlüğe çizme>Bitki, büyüteç, gözlem defteri
Bahçede duyulan sesleri taklit etme>Kâğıt, tahta çubuk, yağmur çubuğu
Bahçıvan ve çiçekçi oyunu>Boş saksı, yapma çiçek, süzgeçli kova
Çiçekleri taç yaprak sayısına göre dizme>Karton çiçekler, sayı kartları
Toprağa dokunma; kuru ve ıslağı karşılaştırma>Tepsi, temiz toprak, su, kürek`),
  renkler: p("kırmızı, sarı, mavi, açık, koyu, karışım", "|kırmızı ve mavi küpler|şeffaf bardaklar, su, gıda boyası|parmak boyası, kâğıt|ritim aletleri, renk kartları|renkli kartonlar|kâğıt kelebek, renkli kumaşlar", `
Tek renkten başlayıp gökkuşağı kulesi yapma>Renkli bloklar
Kitapta aynı renkteki nesneleri arama>Renk konulu kitaplar, renk kartları
Beyaz ekleyerek bir rengin açık tonlarını bulma>Boya, palet, fırça
Renkli jelatinle çevreye bakma>Renkli jelatin, karton çerçeve, el feneri
Renk kartlarından oluşan ezgiyi çalma>Renkli ksilofon, renk kartları
Boyacı dükkânı oyunu>Fırçalar, boş kutular, renk örnekleri
Nesneleri rengine göre ayırma ve sayma>Renkli kapaklar, renkli tabaklar
Renkli suları damlalıkla karıştırma>Gıda boyalı su, damlalık, beyaz tabak`),
  "geometrik-sekiller": p("daire, kare, üçgen, dikdörtgen, kenar, köşe", "şekil kartları|çetele kâğıdı, kalem|top, küp, silindir, eğimli tahta|kesilmiş renkli şekiller, yapıştırıcı|ritim çubukları|uzun ip|karton kapı, şekil kostümleri", `
Yalnızca iki tür blokla bina yapma>Küp ve üçgen bloklar
Kitaptaki resimlerde şekil bulma>Şekil kitapları, şekil kartları
Şekillerden hayvan oluşturma>Kesilmiş renkli şekiller, yapıştırıcı
Hangi şekil yuvarlanır, hangisi durur, deneme>Eğimli tahta, küp, top, silindir
Her şekle bir ritim bulup çalma>Tahta çubuklar, şekil kartları
Şekil pastanesinde sipariş alma>Oyun hamuru, kalıplar, tepsi
Şekil örüntüsünü sürdürme>Büyük şekil parçaları, örüntü kartları
Torbadaki şekli dokunarak tanıma>Bez torba, büyük ahşap şekiller`),
  ailem: p("aile, ev, sevgi, paylaşma, yardım, kardeş", "çocuğun getirdiği nesne ya da resim|oyuncak tabak, kaşık ve bardak|nane, tarçın, limon|geniş çubuklar, kâğıt, yapıştırıcı|ninni kayıtları|örtü, yumuşak top|mutfak oyuncakları, örtü, süpürge", `
Kendi evini ve odalarını yapma>Bloklar, oyuncak insanlar, kumaş
Aile konulu bir kitabı arkadaşına anlatma>Aile konulu kitaplar, aile kartları
Sevdiği birine kart hazırlama>Renkli kâğıt, boya, çıkartma
Evden gelen kokuları tanıma>Koku kavanozları: nane, tarçın, limon
Evdeki sesleri çalgılarla anlatma>Tencere, tahta kaşık, zil
Evcilik; sofra kurma ve konuk ağırlama>Oyuncak mutfak, örtü, bebek
Çorapları eşleme ve ikişer sayma>Çorap çiftleri, mandal
Hamurdan aile sofrası hazırlama>Oyun hamuru, küçük tabaklar`),
  "ulkemi-taniyorum": p("bayrak, bayram, ülke, şehir, Atatürk, birlikte", "deniz, dağ ve şehir fotoğrafları|renkli kâğıt şekiller|çay, fındık, portakal ve buğday görselleri|tıraş köpüğü, boya, çubuk, kâğıt|yöresel müzikler, davul|mendil|sandalyeler, bilet, fotoğraflar", `
Köprü, kule ve meydan yapma>Bloklar, ülkemizden fotoğraflar
Ülkemizden fotoğraflara bakıp gezi planlama>Fotoğraf kitabı, kartpostallar
Kilim deseni oluşturma>Kâğıt şeritler, boya, yapıştırıcı
Bölgelerde yetişenleri inceleme ve eşleştirme>Ürün görselleri, büyüteç, harita
Yöresel ezgilere ritimle eşlik etme>Davul, tahta kaşık
Gezi otobüsü ve rehber oyunu>Sandalyeler, bilet, şapka
Örüntülü bayrak ve kilim şeridi dizme>Renkli şekiller, örüntü kartları
Farklı kumaş ve yün dokularını tanıma>Kumaş, yün, keçe parçaları`),
  "okula-baslangic": p("okul, arkadaş, sınıf, kural, paylaşma, selamlaşma", "hafif bir balon|ip, ad yazılı mandallar||kâğıt, boya, yuvarlak uçlu makas|||oyuncak ayı", `
Sınıfın küçük bir maketini yapma>Bloklar, oyuncak insanlar
Okul kitabı seçip minderde birlikte bakma>Okul konulu kitaplar, minder
Kendi dolabı için resim çizme>Kâğıt, pastel boya
Sınıftaki nesnelere büyüteçle bakma>Büyüteç, sınıf eşyaları
Adını ritimle söyleme>Davul, tahta çubuklar
Oyuncak ayıya sınıfı gezdirme>Oyuncak ayı, küçük çanta
Oyuncakları yerine göre gruplama>Resimli kutular, oyuncaklar
Hamurla tanışma; yuvarlama ve bastırma>Oyun hamuru, kalıplar`),
  sonbahar: p("yaprak, rüzgâr, sarı, turuncu, kuru, dökülmek", "bir yaprak|farklı renk ve boyda yapraklar|yaprak, tüy, taş, kozalak, karton yelpaze|kuru yaprak, yapıştırıcı, pastel boya||sakin bir müzik|kuru yaprak, örtü, kirpi kuklası", `
Rüzgâra dayanıklı bir ev yapma>Bloklar, karton yelpaze
Sonbahar resimlerinden masal kurma>Sonbahar konulu kitaplar, kavram kartları
Yaprak izi çıkarma>Yaprak, pastel boya, ince kâğıt
Kuru ve taze yaprağı karşılaştırma>Yapraklar, büyüteç, çizim kâğıdı
Hışırtı ve yağmur seslerini çalma>Kâğıt, yağmur çubuğu
Sıcak içecek dükkânı ve şemsiyeci oyunu>Fincanlar, şemsiye, atkı
Yaprakları boyuna göre dizme ve sayma>Yapraklar, sayı kartları
Yaprak dolu kutuda kozalak arama>Büyük kutu, kuru yaprak, kozalak`),
  kis: p("kar, buz, soğuk, erimek, eldiven, atkı", "bavul, eldiven, atkı, bere, bot|farklı desende eldiven çiftleri|buz kalıbı, büyük oyuncak, ılık su, tuz|mavi kâğıt, pamuklu çubuk, beyaz boya|üçgen zil|kâğıt tabaklar|", `
Penguenler için buzdan görünen bir ev yapma>Beyaz kutular, bloklar, oyuncak penguen
Kış resimlerine bakıp öykü anlatma>Kış konulu kitaplar, kavram kartları
Pamuk ve kâğıtla kar manzarası yapma>Mavi karton, pamuk, yapıştırıcı
Buzun nerede daha çabuk eridiğini izleme>Buz, iki tabak, gözlem kâğıdı
Karda yürüme sesini bulma>Pirinç torbası, tahta çubuk, zil
Kışlık giysi dükkânı oyunu>Eldiven, atkı, bere, oyuncak kasa
Eldivenleri eşleme ve ikişer sayma>Eldiven çiftleri, ip, mandal
Pamuk ve buzla yumuşak, soğuk ve ıslağı tanıma>Pamuk, buz, tepsi`),
  ilkbahar: p("çiçek, tohum, kelebek, yeşermek, filiz, bahar", "çiçek biçiminde kâğıtlar, kalem|üç, dört ve beş taç yapraklı karton çiçekler|iki aynı bitki, su|kâğıt, boya||sakin bir müzik|yapma çiçekler, saksı, oyuncak kasa", `
Kuşlar ve arılar için yuva yapma>Bloklar, ip, kâğıt şeritler
Bahar kitabında değişen şeyleri bulma>Bahar konulu kitaplar, kavram kartları
Sünger baskıyla çiçekli dal yapma>Sünger, boya, kâğıt
Tohum ekme ve her gün gözleme>Büyük tohumlar, saksı, toprak, su
Kuş seslerini dinleyip yanıtlama>Kuş sesi kaydı, ksilofon
Çiçekçi dükkânı oyunu>Yapma çiçek, saksı, kurdele
Çiçekleri rengine ve sayısına göre vazoya koyma>Karton çiçekler, sayılı vazolar
Çiçek ve ot kokularını tanıma>Nane, lavanta, kekik, büyüteç`),
  yaz: p("güneş, gölge, deniz, kum, sıcak, tatil", "kart boyutunda kâğıt, boya|karton karpuz dilimleri, siyah büyük pullar|tebeşir, güneşli bir alan|kâğıt, yapıştırıcı, renkli kum|mavi örtü|iki kova, sünger, havlu|sepet, örtü, oyuncak yiyecekler", `
Kumdan kale gibi yüksek duvarlar yapma>Bloklar, kum kovaları
Tatil resimlerinden hayalî yolculuk anlatma>Yaz konulu kitaplar, kartpostallar
Renkli kâğıtlarla güneş ve deniz yapma>Yırtılmış kâğıt, yapıştırıcı
Güneşte ve gölgede ısınan nesneleri karşılaştırma>İki tabak, taş, kumaş
Deniz sesiyle yavaş dans etme>Deniz sesi kaydı, mavi eşarplar
Dondurmacı ve piknik oyunu>Karton külah, ponponlar, örtü
Kovaları az ve çok diye dizme>Kum, üç kova, kürek
Kumda iz bırakma ve gizleneni bulma>Kum tepsisi, büyük kabuklar`),
  ciftlik: p("inek, koyun, tavuk, yavru, süt, ağıl", "sepet, yumurta, yün, süt ve mısır resimleri|yumurta kutusu, pinpon topları, zar|süt yolculuğu resimleri|karton koyun, yün ya da pamuk, yapıştırıcı|||oyuncak hayvanlar, sepet", `
Ağıl, kümes ve ahır yapma>Bloklar, oyuncak çiftlik hayvanları
Çiftlik kitabında yavruları annesiyle eşleme>Çiftlik konulu kitaplar, kavram kartları
Çatal baskıyla civciv ve saman yapma>Plastik çatal, sarı boya, kâğıt
Tohum, yün ve samanı büyüteçle inceleme>Büyük tohumlar, yün, saman, büyüteç
Çiftlik seslerini sıraya koyup çalma>Çıngırak, davul, ses kartları
Çiftlik pazarı oyunu>Kasalar, oyuncak sebze, tartı
Yumurta kutusuna sayı kadar top koyma>Yumurta kutusu, pinpon topu, zar
Saman ve yün dokusunu karşılaştırma>Tepsi, saman, yün, kumaş`),
  "kitaplar-ve-masallar": p("kapak, sayfa, yazar, kahraman, başlangıç, son", "resimli bir kitap|dört masal resmi|gazete, karton, kaplı kâğıt, su, damlalık|kâğıt, boya, ip, mandal|ritim aletleri||sandalye, basit bir taç ya da şapka", `
Masal şatosu ya da kahramanın evini yapma>Bloklar, kumaş, oyuncak kahramanlar
Kitap seçip resimlerinden arkadaşına okuma>Resimli kitaplar, minder, okuma lambası
Kitap ayracı tasarlama>Karton şerit, boya, kurdele
El feneriyle gölge kuklası oynatma>El feneri, karton kuklalar, beyaz örtü
Masala ses ve müzik ekleme>Davul, zil, tahta çubuklar
Kütüphaneci ve okur oyunu>Kitaplar, üye kartı, damga
Masal resimlerini sıraya dizme>Sıra kartları, sayı kartları
Masal kutusundaki nesneleri dokunarak bulma>Bez torba, masaldan büyük nesneler`),
  "meyve-ve-sebzeler": p("meyve, sebze, çekirdek, kabuk, tatlı, ekşi", "bez torba, bütün meyveler|meyve resimleri, sütunlu kâğıt|kesilmiş elma, portakal ve biber, büyüteç|kesilmiş patates ve biber, boya, kâğıt|||kasalar, oyuncak meyve ve sebzeler, sepet", `
Manav tezgâhı ve bahçe yapma>Bloklar, kasalar, oyuncak meyveler
Besin kitabında kök, yaprak ve meyveyi bulma>Besin konulu kitaplar, kavram kartları
Meyve ve sebzelerle yüz tasarlama>Kâğıt tabak, renkli kâğıt, yapıştırıcı
Kabuk ve çekirdekleri büyüteçle karşılaştırma>Elma, portakal, biber, büyüteç
Satıcı seslenişini ritimle söyleme>Davul, marakas
Pazar yeri oyunu>Kasa, tartı, sepet, oyuncak para
Meyveleri sayıp sipariş hazırlama>Oyuncak meyveler, sayı kartları
Meyve kokularını gözü kapalı tanıma>Limon, elma, muz kokusu; alerjiler önceden sorulur`),
};
/** Yönetimden eklenen temada ve öğretmenin kendi konusunda kullanılan merkezler */
const genel = (ad: string): TemaPlan => p("", "", `
${ad} konusuyla ilgili bir yer tasarlayıp kurma>Bloklar, oyuncak insanlar ve hayvanlar
Konuyla ilgili kitaplara bakıp resimlerinden anlatma>Konuyla ilgili kitaplar, resimli kartlar
Konuyla ilgili özgün bir resim ya da kolaj yapma>Kâğıt, boya, artık malzemeler, yapıştırıcı
Konuyla ilgili nesneleri büyüteçle inceleme ve çizme>Büyüteç, nesneler, çizim kâğıdı
Konuyu anlatan sesler ve ritimler bulma>Davul, marakas, tahta çubuklar
Konuyla ilgili rolleri paylaşıp oyun kurma>Kostümler, kutular, oyuncaklar
Konuyla ilgili resimleri gruplama ve sayma>Resimli kartlar, sayı kartları
Farklı dokuları tanıma ve karşılaştırma>Tepsi, kumaş, kâğıt, doğal malzemeler`);
export const temaPlani = (t: { slug?: string; name: string }): TemaPlan => (t.slug && Object.hasOwn(TEMA_PLAN, t.slug) ? TEMA_PLAN[t.slug] : genel(t.name));
