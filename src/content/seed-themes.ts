// slug | ad | çizim | renk | oyun | özet | tanıtım | hedefler(;) | alanlar: alan>başlık>metin
export type ThemeSeed = { slug: string; name: string; art: string; color: string; game: string; summary: string; intro: string; goals: string[]; fields: string };
const t = (slug: string, name: string, art: string, color: string, game: string, summary: string, intro: string, goals: string, fields: string): ThemeSeed => ({ slug, name, art, color, game, summary, intro, goals: goals.split(";"), fields });

export const THEMES: ThemeSeed[] = [
  t("uzay", "Uzay", "roket", "#D9D3F0", "golge-eslestirme", "Gezegenler, Ay ve yıldızlarla merak dolu bir keşif yolculuğu.",
    "Uzay teması çocukların gökyüzüne duyduğu doğal merakı gözlem, soru sorma ve hayal kurma fırsatına dönüştürür. Gündüz ve gece farkından yola çıkılır; roket, gezegen ve yıldız kavramları oyun ve sanatla somutlaştırılır.",
    "Gece ve gündüz arasındaki farkları söyler;Gökyüzünde gördüklerini betimler;Nesneleri büyüklüğüne göre sıralar;Merak ettiklerini soruya dönüştürür",
    `Türkçe>Gökyüzünde Ne Var?>Sınıf karartılır, el feneriyle tavana ışık tutulur. Çocuklar "Gece gökyüzünde ... görürüm" cümlesini sırayla tamamlar. Söylenenler tahtaya çizilir.
Matematik>Gezegenleri Sırala>Farklı boyda beş top küçükten büyüğe dizilir. "En küçük", "en büyük" ve "daha büyük" sözcükleri kullanılarak karşılaştırma yapılır.
Fen>Gece mi, Gündüz mü?>Bir top Dünya, el feneri Güneş olur. Top yavaşça döndürülür; aydınlık ve karanlık kalan taraflar gözlenir ve çocukların açıklamaları dinlenir.
Sanat>Yıldızlı Gece>Koyu fon kartonuna tebeşirle gökyüzü çizilir, folyo parçaları yıldız olarak yapıştırılır.
Müzik>Roket Geri Sayımı>10'dan geriye ritim tutularak sayılır; ses giderek yükselir ve "kalkış" anında tüm ritim aletleri çalınır.
Hareket>Ay Yürüyüşü>Yere yastıklar serilir. Çocuklar ağır çekimde, geniş adımlarla yastıktan yastığa geçer.
Drama>Uzay İstasyonu>Çocuklar kaptan, astronot ve bilim insanı rollerini paylaşır. Kutudan yapılan rokette kısa bir keşif canlandırılır.
Aile>Birlikte Gökyüzü Gözlemi>Aile açık bir gecede beş dakika gökyüzünü izler, çocuk gördüklerini çizer ve çizimini sınıfa getirir.
Değerlendirme>Günün Sonunda>Bugün en çok neyi merak ettin? Gece ve gündüz nasıl oluşuyor olabilir? Rokette bir gün geçirsen yanına ne alırdın?`),
  t("hayvanlar", "Hayvanlar", "aslan", "#FBE3B8", "hayvanlari-siniflandir", "Çiftlikten ormana hayvanları tanıma, sınıflandırma ve koruma.",
    "Hayvanlar teması; gözlem, karşılaştırma ve sınıflandırma becerilerini besler. Hayvanların yaşam alanları, sesleri ve gereksinimleri üzerinden canlılara karşı duyarlılık desteklenir.",
    "Hayvanları yaşam alanına göre gruplar;Hayvan seslerini ayırt eder;Canlıların gereksinimlerini söyler;Hayvanlara özenli davranmanın önemini açıklar",
    `Türkçe>Ben Kimim?>Bir çocuk hayvan kartı çeker, adını söylemeden özelliklerini anlatır. Arkadaşları tahmin eder.
Matematik>Ayak Sayısı>Tavuk, kedi ve balık kartları ayak sayısına göre gruplanır; hangi grupta daha çok hayvan olduğu sayılarak bulunur.
Fen>Nerede Yaşar?>Orman, çiftlik ve deniz için üç çember hazırlanır. Çocuklar kartları uygun çembere koyar ve nedenini açıklar.
Sanat>Pamuk Koyun>Kâğıt tabağa pamuk yapıştırılır, siyah kartondan yüz ve ayaklar eklenir.
Müzik>Hayvan Orkestrası>Her grup bir hayvan sesi seçer. Öğretmen şef olur; işaretle sesler yükselir, alçalır ve susar.
Hareket>Hayvan Yürüyüşleri>Ayı, tavşan ve yengeç gibi yürünür. Müzik durunca herkes heykel olur.
Drama>Veteriner Kliniği>Oyuncak hayvanlar kliniğe getirilir. Çocuklar sahip ve veteriner rollerinde hayvanın derdini anlatır, çözüm üretir.
Aile>Pencereden Gözlem>Aile bir hafta boyunca çevrede gördüğü hayvanları çocukla birlikte resimli bir listeye ekler.
Değerlendirme>Günün Sonunda>Hangi hayvanın yaşam alanı seni şaşırttı? Hayvanlar bizden neye ihtiyaç duyar? Onlara nasıl yardım edebiliriz?`),
  t("deniz-yasami", "Deniz Yaşamı", "balina", "#CFE8F3", "gorsel-eslestirme", "Denizin altındaki canlıları tanıma ve denizleri koruma bilinci.",
    "Deniz Yaşamı teması suyun özelliklerini ve denizde yaşayan canlıları keşfetmeye odaklanır. Batma ve yüzme denemeleri ile deniz temizliği konuşmaları birlikte yürütülür.",
    "Denizde yaşayan canlıları adlandırır;Batan ve yüzen nesneleri tahmin eder ve dener;Denizleri temiz tutmak için öneri sunar",
    `Türkçe>Denizin Sesi>Deniz sesi dinlenir, gözler kapalı hayal edilen yer anlatılır. "Mavi", "derin" ve "dalga" sözcükleriyle cümle kurulur.
Matematik>Balık Avı>Üzerinde nokta bulunan karton balıklar mıknatıslı oltayla tutulur, noktalar sayılıp doğru sayı kutusuna konur.
Fen>Batar mı, Yüzer mi?>Mantar, taş, kaşık ve plastik kapak için önce tahmin yapılır, sonra su dolu kapta denenir. Sonuçlar tabloya çizilir.
Sanat>Mavi Baloncuklar>Su, bulaşık deterjanı ve mavi boya karıştırılır. Pipetle üflenen köpüğün izi kâğıda alınır. Karışımın yutulmaması için pipete önceden küçük bir delik açılır.
Müzik>Dalga Ritmi>Parmak uçlarıyla hafif, avuçla güçlü vurarak dalganın yaklaşması ve uzaklaşması canlandırılır.
Hareket>Köpek Balığı ve Balıklar>Ebe ortadadır. "Dalga geldi" denince balıklar karşı kıyıya geçer; yakalananlar yosun olur.
Drama>Denizi Temizleyelim>Mavi örtü üzerindeki atıklar, deniz canlısı rolündeki çocuklar için tehlike oluşturur. Dalgıçlar atıkları toplar.
Aile>Suyu Koruyoruz>Aile evde su tasarrufu için bir karar alır ve çocuk bu kararın resmini yapar.
Değerlendirme>Günün Sonunda>Tahminlerinden hangisi değişti? Denize çöp atılırsa kim etkilenir? Bugün en çok hangi canlıyı sevdin?`),
  t("orman", "Orman", "agac", "#D6EBCF", "dikkat-gozlem", "Ağaçlar, orman canlıları ve doğayı koruma üzerine keşifler.",
    "Orman teması çocukları ağaçların bölümleri, orman canlıları ve ormanın bize sundukları üzerine düşünmeye davet eder. Doğa yürüyüşü ve doğal malzemelerle çalışma öne çıkar.",
    "Ağacın bölümlerini gösterir;Doğal malzemeleri özelliklerine göre gruplar;Ormanı korumak için yapılabilecekleri söyler",
    `Türkçe>Ağacın Mektubu>Bir ağacın çocuklara ne söylemek isteyeceği konuşulur. Sınıfça iki üç cümlelik mektup oluşturulur ve öğretmen yazar.
Matematik>Yaprak Örüntüsü>Toplanan yapraklar büyük-küçük-büyük-küçük biçiminde dizilir; çocuklar sırayı sürdürür.
Fen>Ağacı Tanıyalım>Bahçede bir ağaç seçilir. Gövdesine dokunulur, kabuğunun izi pastel boyayla kâğıda alınır, kök ve dal konuşulur.
Sanat>Yaprak Baskısı>Yaprağın damarlı yüzü boyanıp kâğıda bastırılır. Baskılar birleştirilerek sınıf ormanı oluşturulur.
Müzik>Ormanın Sesleri>Kâğıt hışırtısı rüzgâr, parmak şıklatma yağmur, dil şaklatma ağaçkakan olur; sesler birleştirilir.
Hareket>Rüzgârda Ağaçlar>Ayaklar kök gibi sabitken gövde ve kollar rüzgârın gücüne göre sallanır.
Drama>Orman Korucuları>Ormanda bir çöp yığını bulunur. Çocuklar korucu, sincap ve gezgin rolünde çözüm arar.
Aile>Doğa Çantası>Aile yürüyüşte yere düşmüş yaprak ve kozalakları toplar. Canlı bitki koparılmaz.
Değerlendirme>Günün Sonunda>Ağacın hangi bölümünü yakından inceledin? Orman olmasaydı ne değişirdi? Ormanı korumak için ne yapabilirsin?`),
  t("mevsimler", "Mevsimler", "yaprak", "#F9D9B8", "gruplandir", "Doğadaki değişimleri gözlemleme ve mevsime uygun davranma.",
    "Mevsimler teması çocukların doğadaki değişimi fark etmesini, hava olaylarını gözlemlemesini ve giyinme gibi günlük yaşam becerilerini mevsimle ilişkilendirmesini destekler.",
    "Dört mevsimin belirgin özelliklerini söyler;Hava durumuna uygun giysi seçer;Mevsimleri oluş sırasıyla dizer",
    `Türkçe>Mevsim Bavulu>Bavuldan çıkan şapka, atkı, şemsiye gibi eşyalar adlandırılır ve hangi mevsimde neden kullanıldığı anlatılır.
Matematik>Hava Grafiği>Her gün hava durumu işaretlenir. Hafta sonunda güneşli ve bulutlu günler sayılıp karşılaştırılır.
Fen>Buz Neden Eridi?>Buz parçaları güneşli ve gölge yere konur. Hangisinin önce eriyeceği tahmin edilir ve gözlenir.
Sanat>Dört Mevsim Ağacı>Kâğıt dörde bölünür. Aynı ağaç parmak baskısıyla her mevsimde farklı renklerle tamamlanır.
Müzik>Yağmur Dansı>Pirinç dolu şişelerle yağmur sesi üretilir; hızlı ve yavaş tempoya göre dans edilir.
Hareket>Kardan Adam Eridi>Çocuklar dimdik durur, güneş çıkınca başından başlayarak yavaşça yere erir.
Drama>Kış Uykusu>Ayı uykuya hazırlanır, arkadaşları ona yuva yapar; ilkbahar gelince birlikte uyanırlar.
Aile>Mevsim Fotoğrafı>Aile evin yakınındaki bir ağacı her ay aynı yerden fotoğraflar ve değişimi konuşur.
Değerlendirme>Günün Sonunda>Şu an hangi mevsimdeyiz, bunu nereden anlıyorsun? En sevdiğin mevsimde ne yaparsın? Yağmurlu günde ne giyersin?`),
  t("duygular", "Duygular", "mutlu", "#FCE9A9", "hafiza-kartlari", "Duyguları tanıma, adlandırma ve uygun yollarla ifade etme.",
    "Duygular teması çocuklara mutluluk, üzüntü, öfke, korku ve şaşkınlık gibi duyguları adlandırma ve güvenli yollarla ifade etme olanağı verir. Her duygunun doğal olduğu, her davranışın ise uygun olmayabileceği vurgulanır.",
    "Temel duyguları yüz ifadesinden tanır;Kendi duygusunu sözle ifade eder;Sakinleşmek için bir yöntem dener",
    `Türkçe>Duygu Cümlem>Duygu kartı seçilir ve "Ben ... olduğumda ... hissederim" cümlesi tamamlanır. Konuşmak istemeyen çocuk pas geçebilir.
Matematik>Bugün Nasılız?>Çocuklar fotoğraf ya da sembollerini duygu sütunlarına koyar. Sütunlar sayılır; az ve çok karşılaştırılır.
Fen>Kalbimi Dinliyorum>Dinlenirken ve zıpladıktan sonra el göğse konur. Bedenin heyecanlanınca nasıl değiştiği konuşulur.
Sanat>Duygu Renkleri>Farklı müziklerde hissedilenler renklerle ifade edilir. Sonuçlar iyi ya da kötü diye değerlendirilmez.
Müzik>Müzik Ne Söylüyor?>Hızlı, yavaş, neşeli ve sakin parçalar dinlenir; yüz ve bedenle karşılık verilir.
Hareket>Kaplumbağa Nefesi>Öfkeli kaplumbağa kabuğuna çekilir, burnundan nefes alır, ağzından yavaşça verir. Üç kez tekrarlanır.
Drama>Aynadaki Arkadaşım>Çocuklar eşleşir. Biri duyguyu yüzüyle gösterir, diğeri ayna gibi yansıtır ve duyguyu tahmin eder.
Aile>Akşam Sohbeti>Aile üyeleri akşam yemeğinde o gün yaşadıkları bir duyguyu paylaşır.
Değerlendirme>Günün Sonunda>Bugün hangi duyguları yaşadın? Üzgün bir arkadaşına nasıl destek olursun? Seni ne sakinleştirir?`),
  t("vucudumuz", "Vücudumuz", "dis_fircasi", "#F7D2C9", "eksik-parca", "Bedenimizi tanıma, duyularımız ve öz bakım alışkanlıkları.",
    "Vücudumuz teması beden bölümlerini, duyuları ve öz bakım becerilerini oyunla tanıtır. Beden mahremiyeti ve kişisel sınırlar yaşa uygun, sakin bir dille ele alınır.",
    "Beden bölümlerini gösterir ve adlandırır;Beş duyusunu kullanarak nesneleri ayırt eder;Öz bakım adımlarını sırasıyla anlatır",
    `Türkçe>Ne İşe Yarar?>"Gözlerim ne yapar?" gibi sorularla beden bölümleri ve işlevleri eşleştirilir.
Matematik>Kaç Karış?>Masa, sıra ve halı karışla ölçülür. Farklı ellerin neden farklı sonuç verdiği konuşulur.
Fen>Gizemli Duyu Kutusu>Kutudaki pamuk, taş ve kozalak yalnızca dokunarak tahmin edilir. Yiyecek kullanılacaksa alerjiler önceden kontrol edilir.
Sanat>Ben Kocaman Bir Resimim>Kâğıda yatan çocuğun beden çizgisi çizilir, saç, giysi ve yüz ayrıntıları eklenir.
Müzik>Beden Perküsyonu>El çırpma, dize vurma ve ayak vurma ile basit ritimler tekrarlanır.
Hareket>Öğretmen Der ki>"Dizine dokun", "omzunu salla" gibi yönergeler yalnızca "Öğretmen der ki" denince yapılır.
Drama>Diş Doktorunda>Çocuklar hasta ve hekim rollerinde muayeneyi canlandırır; diş fırçalama adımları gösterilir.
Aile>Fırçalama Takvimi>Aile bir hafta boyunca sabah ve akşam diş fırçalamayı çocukla birlikte işaretler.
Değerlendirme>Günün Sonunda>Hangi duyunla en kolay tahmin ettin? Ellerimizi ne zaman yıkarız? Bedenin bugün hangi hareketi sevdi?`),
  t("meslekler", "Meslekler", "itfaiyeci", "#F6D3C0", "ses-gorsel", "Çevremizdeki insanların yaptığı işleri ve kullandığı araçları tanıma.",
    "Meslekler teması çocukların toplumsal yaşamı tanımasını, iş birliğinin değerini görmesini ve kendi ilgi alanlarını keşfetmesini sağlar. Meslekler cinsiyet kalıplarına bağlanmadan sunulur.",
    "Çevresindeki meslekleri tanır;Meslekleri kullanılan araçlarla eşleştirir;Farklı işlerin topluma katkısını söyler",
    `Türkçe>Mesleğimi Bil>Çocuk bir mesleği araç gereçleriyle tarif eder, arkadaşları evet-hayır soruları sorarak bulur.
Matematik>Küçük Fırın>Hamurdan yapılan ekmekler siparişe göre sayılarak tepsiye dizilir: "Üç ekmek, lütfen."
Fen>Hangi Alet?>Büyüteç, fırça, metre gibi araçlar denenir ve hangi işi kolaylaştırdığı konuşulur.
Sanat>Meslek Şapkaları>Karton şeritlerden aşçı ve itfaiyeci şapkaları yapılır, drama köşesinde kullanılır.
Müzik>Çalışma Ritmi>Çekiç, süpürge ve hamur yoğurma hareketleri ritme dönüştürülür.
Hareket>İtfaiye Parkuru>Tünel, denge çizgisi ve merdiven basamağından oluşan parkurda minik yangın kovaları taşınır.
Drama>Mahallemiz>Sınıfta fırın, sağlık merkezi ve kargo köşeleri kurulur; çocuklar rol değiştirerek oynar.
Aile>Mesleğimi Anlatıyorum>İsteyen bir aile üyesi işini araçlarıyla birlikte sınıfta ya da kısa bir videoyla tanıtır.
Değerlendirme>Günün Sonunda>Bugün hangi mesleği denedin? O meslek olmasaydı ne olurdu? Hangi aracı kullanmak hoşuna gitti?`),
  t("tasitlar", "Taşıtlar", "tren", "#D3E6D8", "gruplandir", "Kara, hava ve deniz taşıtları ile trafikte güvenli davranış.",
    "Taşıtlar teması çocukların yakın çevrelerinden bildiği araçları sınıflandırmasını ve trafikte temel güvenlik kurallarını oyunla öğrenmesini destekler.",
    "Taşıtları hareket ettiği yere göre gruplar;Trafik ışıklarının anlamını söyler;Yolculukta güvenlik kurallarını uygular",
    `Türkçe>Bilet Lütfen>Gidilecek yer hayal edilir: "... ile ... gidiyorum, çünkü ..." cümlesi kurulur.
Matematik>Tekerlek Sayalım>Bisiklet, araba ve kamyon kartlarındaki tekerlekler sayılır, az ve çok karşılaştırılır.
Fen>Rampa Deneyi>Oyuncak araba farklı eğimdeki rampalardan bırakılır. Hangisinin daha uzağa gittiği karış ya da iple ölçülür.
Sanat>Kutudan Taşıt>Karton kutu ve kapaklarla taşıt tasarlanır. Tekerlekler önceden yetişkin tarafından delinir.
Müzik>Tren Geliyor>"Çuf çuf" ritmi yavaş başlar, hızlanır ve istasyonda yavaşlayarak durur.
Hareket>Kırmızı Işık, Yeşil Işık>Yeşilde yürünür, sarıda yavaşlanır, kırmızıda durulur.
Drama>Yaya Geçidi>Yere çizgiler çizilir. Çocuklar yaya, sürücü ve trafik polisi olur; önce sola, sonra sağa bakılır.
Aile>Yolda Kuralımız>Aile okul yolunda karşıdan karşıya geçiş adımlarını çocukla birlikte sesli tekrarlar.
Değerlendirme>Günün Sonunda>Hangi taşıtlar gökyüzünde gider? Kırmızı ışıkta neden dururuz? Rampada ne fark ettin?`),
  t("geri-donusum", "Geri Dönüşüm", "sise", "#D3EBDD", "gruplandir", "Atıkları ayırma, yeniden kullanma ve israfı önleme alışkanlığı.",
    "Geri Dönüşüm teması atıkların ayrıştırılması kadar az tüketmeyi ve yeniden kullanmayı da ele alır. Çocuklar sınıfın gerçek atıklarıyla çalışarak sorumluluk alır.",
    "Atıkları türüne göre ayırır;Bir atığı yeni bir amaçla kullanır;Kaynakları tasarruflu kullanmaya örnek verir",
    `Türkçe>Şişenin Yolculuğu>Bir şişenin çöpten yeni bir ürüne dönüşmesi üç resimle sıralanır ve öyküleştirilir.
Matematik>Atık Tartısı>Sınıftaki kâğıt, plastik ve cam atıklar gruplanır; hangi grubun çok olduğu sayılarak bulunur.
Fen>Toprakta Ne Olur?>Elma kabuğu ve plastik parçası toprağa gömülür. İki hafta sonra açılıp değişim karşılaştırılır.
Sanat>Kapak Mozaiği>Temiz kapaklar renklerine göre dizilerek sınıf panosu yapılır.
Müzik>Atık Orkestrası>Kutudan davul, şişeden marakas yapılır; birlikte ritim tutulur.
Hareket>Doğru Kutuya Koş>Atık kartını alan çocuk işaretli kutuya koşup kartı bırakır.
Drama>Unutulan Kutu>Atılan bir kutu üzgündür. Çocuklar onu neye dönüştürebileceklerini canlandırır.
Aile>Evde Ayırma Köşesi>Aile bir hafta kâğıt atıkları ayrı biriktirir ve en yakın toplama noktasına götürür.
Değerlendirme>Günün Sonunda>Hangi atık hangi kutuya gider? Bugün neyi yeniden kullandık? Daha az çöp için ne yapabiliriz?`),
  t("saglikli-yasam", "Sağlıklı Yaşam", "elma", "#F8D3CF", "eksik-parca", "Dengeli beslenme, hareket, uyku ve temizlik alışkanlıkları.",
    "Sağlıklı Yaşam teması besinleri tanıma, hareket etme, dinlenme ve temizlik alışkanlıklarını birbirine bağlar. Besinler iyi-kötü diye etiketlenmez; çeşitlilik ve denge vurgulanır.",
    "Farklı besinleri tanır ve gruplar;El yıkama adımlarını uygular;Hareket etmenin bedene katkısını söyler",
    `Türkçe>Besin Bilmecesi>"Turuncuyum, toprağın altında büyürüm" gibi ipuçlarıyla besinler bulunur; çocuklar yeni bilmece üretir.
Matematik>Meyve Şişi>Meyve kartları verilen örüntüye göre dizilir: elma, muz, elma, muz...
Fen>Sabunun Gücü>Karabiber serpilen suya önce parmak, sonra sabunlu parmak değdirilir. Sabunun etkisi konuşulur.
Sanat>Renkli Tabağım>Kâğıt tabağa dergiden kesilen farklı renkte besinler yapıştırılır.
Müzik>Yıkama Şarkısı>El yıkama süresince söylenecek yirmi saniyelik sınıf tekerlemesi üretilir.
Hareket>Spor Zarı>Zarın her yüzünde bir hareket vardır: zıpla, esne, dön, çömel, dengede dur, yerinde koş.
Drama>Pazar Yeri>Çocuklar alıcı ve satıcı olur, besinleri adıyla ister ve teşekkür eder.
Aile>Birlikte Hazırlayalım>Aile çocukla birlikte basit bir salata ya da meyve tabağı hazırlar.
Değerlendirme>Günün Sonunda>Tabağında hangi renkler vardı? Ellerimizi neden sabunla yıkarız? Bugün hangi hareketi yaptın?`),
  t("doga-ve-cevre", "Doğa ve Çevre", "cicek", "#DDEFD2", "sayma", "Bitkilerin büyümesi, böcekler ve yakın çevreye özen.",
    "Doğa ve Çevre teması çocukların okul bahçesinden başlayarak bitkileri, böcekleri ve toprağı incelemesini sağlar. Uzun süreli gözlem ve bakım sorumluluğu temel alınır.",
    "Bir bitkinin gereksinimlerini söyler;Gözlemlerini çizerek kaydeder;Yakın çevresini temiz tutar",
    `Türkçe>Tohumun Hikâyesi>Tohum, filiz, çiçek kartları sıralanır ve çocuklar tohumun ağzından konuşur.
Matematik>Taç Yaprak Sayısı>Kâğıt çiçeklere zar kaç gelirse o kadar taç yaprak eklenir.
Fen>Fasulyem Büyüyor>Pamuğa ekilen fasulyeler ışıklı ve ışıksız yerde büyütülür; iki günde bir çizimle kaydedilir.
Sanat>Toprak Boya>Süzülmüş toprak, su ve tutkalla karıştırılıp fırçayla resim yapılır.
Müzik>Arı Vızıltısı>Kaynağı saklanan ses yaklaştıkça ritim hızlanır, uzaklaştıkça yavaşlar.
Hareket>Tırtıldan Kelebeğe>Sürünen tırtıl koza olur, döner ve kanatlarını açarak dans eder.
Drama>Bahçedeki Karar>Karıncalar yuvalarının önünde çöp bulur. Birlikte ne yapacaklarına karar verirler.
Aile>Pencere Bahçesi>Aile bir tohum eker; sulama görevi çocuğa aittir.
Değerlendirme>Günün Sonunda>Bitkinin büyümek için neye ihtiyacı var? Bahçede hangi canlıları gördün? Bugün çevren için ne yaptın?`),
  t("renkler", "Renkler", "balon", "#F9D0DC", "renkleri-bul", "Ana ve ara renkleri tanıma, karıştırma ve çevrede bulma.",
    "Renkler teması çocukların renkleri ayırt etmesini, karışımlarla yeni renkler elde etmesini ve sanat yoluyla kendini ifade etmesini destekler.",
    "Ana renkleri adlandırır;İki rengi karıştırarak yeni renk elde eder;Nesneleri rengine göre gruplar",
    `Türkçe>Renk Avcısı>"Gözümle bir şey görüyorum, rengi sarı" oyunuyla sınıftaki nesneler betimlenir.
Matematik>Renkli Küpler>Küpler renklerine göre gruplanır, sayılır ve kırmızı-mavi-kırmızı-mavi örüntüsü kurulur.
Fen>Renkler Buluşuyor>Şeffaf bardaklardaki sarı, mavi ve kırmızı sular karıştırılır; önce tahmin yapılır.
Sanat>Parmak Boyası Bahçesi>İki ana renk kullanılarak parmakla çiçekler yapılır, oluşan ara renkler fark edilir.
Müzik>Renk Orkestrası>Her renge bir ses verilir. Gösterilen renk kartına göre o ses çalınır.
Hareket>Renk Adası>Yere renkli kartonlar konur. Söylenen renge zıplanır.
Drama>Rengini Kaybeden Kelebek>Kelebeğin renkleri solmuştur. Çiçekler ona birer renk armağan eder.
Aile>Renk Günü>Evde bir renk seçilir ve o renkte beş eşya birlikte bulunur.
Değerlendirme>Günün Sonunda>Sarı ile mavi karışınca ne oldu? Sınıfta en çok hangi rengi gördün? Bugün hangi rengi hissettin?`),
  t("geometrik-sekiller", "Geometrik Şekiller", "ev", "#D6E2F3", "sekilleri-eslestir", "Daire, üçgen, kare ve dikdörtgeni çevrede keşfetme.",
    "Geometrik Şekiller teması şekilleri yalnızca adlandırmayı değil, kenar ve köşe gibi özelliklerini fark etmeyi ve onlardan yeni bütünler oluşturmayı hedefler.",
    "Temel şekilleri tanır;Şekillerin kenar ve köşelerini sayar;Şekilleri birleştirerek yeni bir resim oluşturur",
    `Türkçe>Şekiller Konuşuyor>Her şekil kendini tanıtır: "Ben üçgenim, üç kenarım var. Çatıya benzerim."
Matematik>Şekil Avı>Sınıfta daire, kare ve üçgene benzeyen nesneler bulunur ve çetele tutulur.
Fen>Hangisi Yuvarlanır?>Top, küp ve silindir eğimli yüzeye bırakılır; hangisinin neden yuvarlandığı tartışılır.
Sanat>Şekillerden Şehir>Kesilmiş renkli şekiller yapıştırılarak ev, araba ve ağaçlardan bir şehir oluşturulur.
Müzik>Kenar Ritmi>Üçgende üç, karede dört kez el çırpılır.
Hareket>İp Şekilleri>Çocuklar uzun bir ipi tutup birlikte üçgen, kare ve daire oluşturur.
Drama>Şekiller Ülkesi>Yuvarlak kapıdan geçemeyen Kare'ye arkadaşları yardım eder.
Aile>Mutfakta Şekiller>Aile mutfakta üç daire ve üç dikdörtgen bulur.
Değerlendirme>Günün Sonunda>Üçgenin kaç köşesi var? Hangi şekillerle ev yaptın? Sınıfta en çok hangi şekli buldun?`),
  t("ailem", "Ailem", "ev", "#F9E0CC", "hikaye-siralama", "Aile bağları, paylaşım ve evdeki sorumluluklar.",
    "Ailem teması farklı aile yapılarına saygılı bir dille yürütülür. Her çocuğun birlikte yaşadığı ve sevildiğini hissettiği kişiler değerlidir; tek bir aile kalıbı sunulmaz.",
    "Birlikte yaşadığı kişileri tanıtır;Evdeki sorumluluklarını söyler;Paylaşma ve yardımlaşmaya örnek verir",
    `Türkçe>Evimizden Bir Anı>Çocuk evden getirdiği bir nesneyi ya da resmi gösterip anısını anlatır. Paylaşım gönüllüdür.
Matematik>Sofrayı Kuralım>Oyuncak sofrada kişi sayısı kadar tabak, kaşık ve bardak bire bir eşlenir.
Fen>Evdeki Kokular>Nane, tarçın ve limon koklanır; evde nerede karşılaşıldığı konuşulur.
Sanat>Sevgi Çerçevesi>Çubuklardan çerçeve yapılır, içine çocuğun seçtiği kişilerin resmi konur.
Müzik>Ninni Zamanı>Farklı ninniler dinlenir, bebek sallama hareketiyle yavaş ritim hissedilir.
Hareket>Birlikte Taşıyalım>İki çocuk bir örtüyü köşelerinden tutup topu düşürmeden taşır.
Drama>Evde Bir Gün>Yemek hazırlama, toplama ve oyun zamanı canlandırılır; roller sırayla değişir.
Aile>Birlikte Bir Görev>Aile çocukla paylaşacağı küçük bir ev görevi seçer ve hafta boyunca birlikte yapar.
Değerlendirme>Günün Sonunda>Evde kime yardım ediyorsun? Birlikte yapmayı sevdiğin şey ne? Birine yardım edince ne hissettin?`),
  t("ulkemi-taniyorum", "Ülkemi Tanıyorum", "bayrak", "#F6CFCB", "ayni-farkli", "Bayrağımız, başkentimiz, kültürel değerlerimiz ve doğal güzelliklerimiz.",
    "Ülkemi Tanıyorum teması bayrağımızı, Atatürk'ü, başkentimizi ve kültürel zenginliklerimizi yaşa uygun biçimde tanıtır. Oyunlar, yöresel ezgiler ve el sanatları öne çıkar.",
    "Türk bayrağını tanır;Ülkemizin başkentini söyler;Kültürel bir oyun ya da el sanatını dener",
    `Türkçe>Ülkemden Kartpostal>Deniz, dağ ve şehir fotoğraflarına bakılır; çocuklar seçtikleri yerden arkadaşlarına kısa bir mesaj söyler.
Matematik>Kilim Örüntüsü>Kâğıt şekillerle kilim desenlerindeki tekrar eden örüntüler oluşturulur.
Fen>Hangi Bölgede Ne Yetişir?>Çay, fındık, portakal ve buğday görselleri incelenir; yetişmesi için gerekenler konuşulur.
Sanat>Ebru Etkisi>Tıraş köpüğüne damlatılan boyalar çubukla desenlenir ve kâğıda aktarılır.
Müzik>Yöresel Ezgiler>Farklı yörelerden kısa ezgiler dinlenir, davul ritmiyle eşlik edilir.
Hareket>Mendil Kapmaca>İki takım arasında mendil kapmaca oynanır; kurallar birlikte belirlenir.
Drama>Ankara Gezisi>Sandalyelerden otobüs yapılır, Ankara'ya hayalî bir gezi düzenlenir ve Anıtkabir ziyareti konuşulur.
Aile>Büyüklerimin Oyunu>Aile büyüklerinden bir çocukluk oyunu öğrenilir ve sınıfta paylaşılır.
Değerlendirme>Günün Sonunda>Bayrağımızda hangi şekiller var? Başkentimiz neresi? Bugün hangi oyunu öğrendin?`),
];
