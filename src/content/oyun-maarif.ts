/**
 * Oyunların resmî programla ilişkisi için hazır ÖNERİLER. Yalnızca seed ve testlerde kullanılır; çalışırken kaynak veritabanıdır.
 * Kodlar ve adlar `supabase/curriculum/okul-oncesi-2026.json` içindekilerle birebir aynıdır; test, olmayan kodu ve oyunun yaşına uymayan bileşeni reddeder.
 * Öneriler "Uzman incelemesinde" durumunda eklenir. Uzman onaylamadan öğretmene gösterilmez.
 *
 * Yazım: "MAB.4 KcOdBd" → MAB.4 çıktısının 36-48 ay (K) c, 48-60 ay (O) d, 60-72 ay (B) d süreç bileşeni.
 * Ögeler: "k:" kavram adı, ötekiler doğrudan kodudur (SDB, E, OB, D).
 */
type Oneri = [cikti: string, oge: string, neden: string];
export const OYUN_MAARIF: Record<string, Oneri> = {
  // ── İngilizce oyunlar ── Programda yabancı dil alanı yoktur; öneriler yalnızca oyundaki sayma, şarkı, hareket ve dinleme işiyle ilgilidir.
  "parmak-sayma-sarkisi": ["MAB.1 KabOaçBabç|MSB.1 KcOcçBcç|MSB.2 KaOaBa|MHB.2 KaOaBa", "SDB2.1|E2.5|k:1-20 Arası Sayılar", "Çocuk şarkının temposuna uyarak parmaklarıyla sayar, duyduğu sayı kadar parmağını kaldırır."],
  "merhaba-sarkisi": ["MSB.1 KcOcBc|MSB.2 KaOaBa", "SDB1.2|SDB2.1|E2.1|k:Mutluluk|k:Üzüntü|k:Öfke", "Çocuk selamlaşma şarkısını grupla söyler, duyguları yüz ifadesinden tanır ve kendi duygusunu seçer."],
  "burnuna-dokun-sarkisi": ["HSAB.3 KabOabBa|HSAB.4 KaObBb|MSB.1 KcOcçBcç|MHB.1 KaOaBa|MHB.2 KaOaBa", "E2.5|k:Hızlı-Yavaş", "Çocuk şarkının hızına uyarak söylenen beden bölümüne dokunur ve müzikle birlikte hareket eder."],
  "minik-says": ["HSAB.4 KabObBb|HSAB.5 KabOabBa|HSAB.7 KaOaBb", "SDB1.2|SDB2.1|E2.5|k:Hareketli-Hareketsiz", "Çocuk yönergeyi dinleyip bedeniyle uygular, kural gereği hareketini durdurur."],
  "saklambac-where-is-it": ["TAOB.3 KaOa|FAB.1 KaOa", "SDB1.2|E3.2|OB4", "Çocuk hayvanların saklandığı yeri dikkatle izler, aklında tutar ve sorulan hayvanı bulur."],
  "ac-hayvanlar": ["MAB.1 KbOçBç|MAB.5 OaBa", "SDB2.1|E2.1|k:Az-Çok|k:Aç-Tok", "Çocuk istenen yiyeceği birer birer sayarak hazırlar, eksik ya da fazla olunca düzeltir."],
  "minik-boyaci": ["FAB.2 KabOabBa", "SDB2.1|E3.2", "Çocuk söylenen rengi dinleyip doğru boyayı seçer, aynı renkteki nesneleri çevresinde bulur."],
  "ingilizce-bingo": ["TAOB.3 KaOa|FAB.2 KbOb", "SDB2.2|E3.2|OB4|k:Aynı-Farklı", "Çocuk duyduğu sözü resmiyle eşleştirir, takım arkadaşlarıyla sırasını bekleyerek kartı tamamlar."],
  // ── Akıllı tahta oyunları ──
  "ebru-teknesi": ["SNAB.1 KaOaBab|SNAB.4 KbcçObcçBbcçd|SAB.14 OaBa", "E3.3|OB5|D7.2", "Çocuk ebruyu adıyla tanır, boyasını ve aracını seçer, kendi desenini yapar."],
  "hazine-haritasi": ["TAOB.3 Ka|MAB.3 OçBd|MAB.9 Be|SAB.11 OaBac|SAB.12 Bb", "E1.1|E3.2|OB4|k:Yanında", "Çocuk kuşbakışı haritayı okur, işareti gerçek yerle eşler ve hazinenin yerini tarif eder."],
  "hayal-sahnesi": ["TAKB.2 KbObfgBbef|TAKB.3 KçOçBç", "SDB2.1|SDB2.2|E3.3|k:Başlangıç-Bitiş", "Çocuk seçtiği kahramanı konuşturur, arkadaşının başlattığı hikâyeyi kendi cümleleriyle sürdürür."],
  "minik-orkestra": ["MDB.2 KabOabcBabc|MDB.3 KabOabçBabç|MÇB.1 KaOaBa|MHB.1 KaOabBab", "SDB2.1|E3.2|OB5|k:Hızlı-Yavaş|k:Sesli-Sessiz", "Çocuk çalgıyı sesinden tanır, susan çalgıyı bulur, hız ve güç değişimini bedeniyle gösterir."],
  "yuzer-mi-batar-mi": ["FAB.3 Ka|FAB.4 OabBab|FAB.7 KaObcBbc|FAB.8 Bbc", "E1.1|E3.6|k:Ağır-Hafif", "Çocuk önce tahmin eder, suya bırakarak dener, sonucu tahminiyle karşılaştırıp anlatır."],
  "haydi-oylayalim": ["MAB.1 KbOçBç|MAB.4 Kc|MAB.9 OeBf|MAB.11 OacBbç|MAB.12 ObBb|MAB.13 Bab", "SDB2.3|OB7|k:Az-Çok|k:Eşit|k:1-20 Arası Sayılar", "Sınıf oy vererek veri toplar, grafiği birlikte kurar, sütunları sayıp yorumlar."],
  "kopuk-kopuk": ["HSAB.8 KaOaBa|MAB.1 KaOaBa|SAB.2 ObBb", "D18.1|SDB1.2|k:Kirli-Temiz|k:Islak-Kuru", "Çocuk el yıkama adımlarını sırasıyla ve sayarak yapar, unuttuğu yeri fark eder."],
  "muzik-durunca": ["HSAB.3 KaOaBab|HSAB.4 KbOaBa|MHB.1 KaOaBa|MHB.2 KabOabBab", "SDB1.2|E2.5|k:Hızlı-Yavaş|k:Hareketli-Hareketsiz", "Çocuk müziğin hızına göre dans eder, müzik durunca bedenini durdurup duruşunu korur."],
  "ariya-yol-goster": ["MAB.3 OaBa|MAB.5 OaBa|MAB.7 KabOabBabcç|SAB.11 Bc", "OB2|E1.3|E3.6|k:Sağ-Sol|k:Yukarı-Aşağı", "Çocuk okları sıraya dizerek çözüm önerir, dener, hatalı adımı bulup değiştirir."],
  "fenerle-bul": ["FAB.1 KabOabBab|TADB.2 Bc", "E1.1|E3.2|k:Karanlık-Aydınlık", "Çocuk karanlık sahneyi dikkatle tarar, gördüğünün özelliklerini söyler; büyükler bilmeceden çıkarım yapar."],
  "zurafa-mi-fare-mi": ["HSAB.4 KbOabBab|HSAB.5 KaOaBa|HSAB.7 KaOa", "SDB1.2|SDB2.1|E2.5|k:Alçak-Yüksek|k:Ters-Düz", "Çocuk komutu dinleyip uzanır ya da çömelir, kural değişince alıştığı hareketi durdurur."],
  "renk-mutfagi": ["FAB.4 OabBab|FAB.7 KaObcBbc|SNAB.4 KcOcBcç", "E1.1|E3.3|k:Açık-Koyu", "Çocuk karışımın rengini tahmin eder, boyaları karıştırıp ne olduğunu gözler ve anlatır."],
  "kim-saklandi": ["TAOB.3 KaOaBa|MAB.5 ObBb", "SDB1.2|E3.2|OB4", "Çocuk sahnedeki varlıkları belirler, bir kişi eksilince kimin gittiğini söyler."],
  terazi: ["MAB.1 OçBç|MAB.4 KcOadBa", "E3.6|k:Ağır-Hafif|k:Eşit", "Çocuk ağırlığı tahmin eder, tartınca tahminiyle sonucu karşılaştırır, iki yanı eşitler."],
  "hece-davulu": ["TAEOB.2 KbOcBc|MÇB.1 KbOcBc", "SDB2.1|E3.2", "Çocuk sözcüğü hecelerine ayırır ve her hecede davula bir kez vurur."],
  "hafiza-kartlari": ["MAB.4 KcOdBd", "SDB1.2|SDB2.2|E3.2|OB4|k:Aynı-Farklı", "Çocuk açılan kartları karşılaştırır, aynı olanları bulur ve sırasını bekler."],
  "gorsel-eslestirme": ["MAB.4 KcOd", "SDB2.1|E3.2|OB4|k:Aynı-Farklı", "Çocuk resimleri karşılaştırıp aynı olanları eşler ve benzerliği sözle anlatır."],
  "golge-eslestirme": ["MAB.4 KcOd|FAB.1 KbOb", "E3.2|OB4|k:Aynı-Farklı", "Çocuk nesnenin biçimini inceler ve onu dış çizgisinden tanır."],
  "golgeyi-bul": ["MAB.4 KcOdBd|FAB.1 KbObBb", "E3.2|OB4|k:Aynı-Farklı", "Çocuk gölgeleri karşılaştırır, seçtiği gölgenin neden uyduğunu anlatır."],
  "renkleri-bul": ["FAB.2 KabOab", "SDB2.1|E3.2", "Çocuk söylenen rengi dinler, balonları rengine göre ayırt eder."],
  "sekilleri-eslestir": ["MAB.3 Oc|MAB.9 KaOa|MAB.10 KbOab", "OB4|k:Daire|k:Üçgen|k:Kare", "Çocuk rengi ve dolgusu değişen şekli tanır, köşesini kenarını söyler."],
  "oruntu-tamamla": ["MAB.4 KaObBb", "E3.6|k:Önceki-Sonraki", "Çocuk tekrar eden birimi söyler ve örüntüyü kuralına göre sürdürür."],
  sayma: ["MAB.1 KbOçBç|MAB.3 ObBb|MAB.9 KçOçBç", "E3.2|k:1-20 Arası Sayılar", "Çocuk nesneleri birer kez sayar ve miktarı rakamıyla eşler."],
  "sepete-koy": ["MAB.1 KbOçBç|MAB.9 KçOçBç", "E3.2|k:1-20 Arası Sayılar", "Çocuk istenen sayı kadar nesne ayırır ve sayarak denetler."],
  "az-cok": ["MAB.1 KbOç|MAB.4 KcOd", "k:Az-Çok|k:Eşit", "Çocuk iki grubun miktarını karşılaştırır, hangisinin az ya da çok olduğunu söyler."],
  "buyuk-kucuk": ["MAB.4 KcOd", "OB4|k:Büyük-Orta-Küçük", "Çocuk aynı nesnenin boylarını karşılaştırır ve eşler."],
  "uzun-kisa": ["MAB.4 KcOadBa", "k:Uzun-Kısa", "Çocuk uzunlukları tahmin eder, aynı çizgiden bakarak karşılaştırır ve sıralar."],
  gruplandir: ["FAB.2 OabcçBacç|MAB.11 OcBç", "E3.6", "Çocuk nesneleri ortak özelliğine göre gruplar ve grubun adını söyler."],
  "kim-ait-degil": ["FAB.2 ObçBaç|TAKB.3 OçBç", "SDB2.1|E3.6|k:Aynı-Farklı", "Çocuk grubun ortak yanını bulur, uymayanı seçer ve nedenini açıkça anlatır."],
  "eksik-parca": ["MAB.2 KbObçBbç", "OB4|k:Parça-Bütün", "Çocuk resmin bütününe bakar ve eksik parçayı bulur."],
  "hikaye-siralama": ["SAB.2 KaObBb|TAOB.3 KaObBab|TAKB.2 OdBd", "OB4|k:Önce-Şimdi-Sonra|k:İlk-Orta-Son", "Çocuk olayları oluş sırasına koyar ve hikâyeyi kendi cümleleriyle anlatır."],
  "dikkat-gozlem": ["MAB.4 KcOdBd|FAB.1 KaOaBa", "E3.2|OB4|k:Aynı-Farklı", "Çocuk kalabalık bir resmi dikkatle inceler ve farklı olanı bulur."],
  "ses-gorsel": ["MDB.2 KaOaBa|FAB.1 KçOfBf", "SDB2.1|E3.2", "Çocuk duyduğu sesi dinler, sesin kime ait olduğunu resimde gösterir ve taklit eder."],
  "hayvanlari-siniflandir": ["FAB.1 ObBb|FAB.2 OabcBac", "E1.1", "Çocuk hayvanın özelliklerini söyler ve onu yaşadığı yere göre gruplar."],
  "canli-cansiz": ["FAB.2 OabcBac|FAB.8 Ba", "E3.6|k:Canlı-Cansız", "Çocuk varlıkların özelliklerini karşılaştırır, canlı ve cansız diye ayırır."],
  "duygulari-taniyorum": ["TAOB.2 KaOaBa|TAKB.3 KçOçBç", "SDB1.1|SDB2.3|E2.1|k:Mutluluk|k:Üzüntü|k:Öfke|k:Şaşkınlık", "Çocuk yüzdeki duyguyu adlandırır, kendi yaşadığı bir anla ilişkilendirip anlatır."],
  nerede: ["TAKB.3 KcOcBc|SAB.11 Bc", "OB4|k:Altında-Ortasında-Üstünde|k:İçinde-Dışında|k:Yanında", "Çocuk nesnenin yerini konum sözcükleriyle bulur ve söyler."],
  "yolu-izle": ["MAB.3 OçBd", "E3.2|k:Yukarı-Aşağı|k:Sağ-Sol", "Çocuk okları sırayla izler ve varılacak yeri gösterir."],
  "balon-patlat": ["FAB.2 KbObBa", "SDB1.2|E3.2", "Çocuk yönergeyi aklında tutar, balonları özelliğine göre ayırt eder ve ötekilerde kendini durdurur."],
  "resimli-yapboz": ["MAB.2 KbObcBbc", "SDB2.2|E1.3|k:Parça-Bütün", "Çocuk parçanın yerini tahmin eder ve arkadaşıyla parçaları birleştirip bütünü kurar."],
  "yolu-cizelim": ["HSAB.4 KbObBb", "E3.2|k:Düz-Eğri|k:Başlangıç-Bitiş", "Çocuk tahtanın önünde duruşunu ayarlar, kolunu yol boyunca denetimli biçimde hareket ettirir."],
  "renkli-ziller": ["MÇB.1 KbObcBbc|MÇB.2 OaBa", "SDB2.1|E3.2", "Çocuk kısa ezgiyi dinler ve zillerle aynı sırada yeniden çalar."],
  // ── Görsel algı ──
  "aynisini-bul": ["MAB.4 KcOdBd", "E3.2|OB4|k:Aynı-Farklı", "Çocuk resimleri ayrıntılarıyla karşılaştırır ve aynı olanı bulur."],
  "farkli-olani-bul": ["MAB.4 KcOdBd|FAB.2 KbObBa", "E3.2|k:Aynı-Farklı", "Çocuk grubun ortak yanını fark eder, uymayanı ayırt edip nedenini söyler."],
  "eksik-parcayi-tamamla": ["MAB.2 KbObçBbç", "OB4|k:Parça-Bütün", "Çocuk parçaların resme uygunluğunu karşılaştırır ve eksik olanı bulur."],
  "parca-butun-iliskisi": ["MAB.2 KabOabcBabc", "OB4|k:Parça-Bütün|k:Yarım-Tam", "Çocuk parçadan bütünü tanır, aynı bütüne ait yarımları birleştirir."],
  "golge-avi": ["MAB.4 KcOdBd", "E3.2|OB4|k:Aynı-Farklı", "Çocuk gölgenin biçimini resimlerle karşılaştırıp sahibini bulur."],
  "ayrinti-avcisi": ["MAB.2 KaOabBab|FAB.1 KbObBb", "E3.2|OB4|k:Parça-Bütün", "Çocuk yakından görünen ayrıntının rengini ve çizgisini inceler, hangi resme ait olduğunu bulur."],
  "farklari-kesfet": ["MAB.4 KcOdBd|TAOB.2 Bç", "E3.2|OB4|k:Aynı-Farklı", "Çocuk iki resmi karşılıklı inceler ve aralarındaki farkları gösterir."],
  // ── Dikkat ve odaklanma ──
  "hedefi-bul": ["MAB.1 KbOçBç|MAB.4 KcOdBd", "SDB1.2|E3.2", "Çocuk istenen resimleri kalabalıkta arar, bulduklarını sayarak denetler."],
  "renk-avi": ["FAB.2 KbObcBc", "SDB1.2|E3.2", "Çocuk nesneleri rengine göre ayırt eder; büyükler renk ve boyu birlikte düşünür."],
  "esini-ara": ["MAB.4 KcOdBd", "E3.2|OB4|k:Aynı-Farklı", "Çocuk resimleri sırayla karşılaştırır ve birbirinin aynısı olan ikisini bulur."],
  "ozellik-dedektifi": ["FAB.2 KabOabBac", "E3.2|E3.6", "Çocuk söylenen özelliği düşünür ve ona uyan nesneleri ayırır."],
  "satir-satir-tara": ["MAB.1 KbOçBç|TAEOB.4 KaObBa", "E3.2|OB4", "Çocuk resimleri soldan sağa, satır satır izler ve bulduklarını sayar."],
  "yonergeyi-izle": ["SAB.2 Bb", "SDB1.2|SDB2.1|E3.2|k:Önceki-Sonraki|k:Önce-Şimdi-Sonra", "Çocuk yönergeyi dinler, aklında tutar ve sırasıyla uygular; büyükler olayları oluş sırasına koyar."],
  // ── Örüntü ve mantıksal ilişkiler ──
  "renk-oruntusu": ["MAB.4 KaObBb", "E3.6|k:Önceki-Sonraki", "Çocuk renklerin tekrarındaki kuralı söyler ve örüntüyü sürdürür."],
  "sekil-oruntusu": ["MAB.4 KaObBb", "E3.6|k:Daire|k:Üçgen|k:Kare", "Çocuk şekil dizisindeki kuralı bulur ve sırada ne olduğunu söyler."],
  "nesne-oruntusu": ["MAB.4 KaObcBbc", "E3.6|k:Önceki-Sonraki", "Çocuk örüntüyü sürdürür ve kurala uymayan yeri açıklar."],
  "kurali-degistir": ["FAB.2 KbcOcBc", "SDB1.2|SDB3.1|E3.5", "Çocuk nesneleri önce bir, sonra başka bir özelliğe göre gruplar."],
  "benzerlik-ve-farklilik": ["FAB.2 KbObBa|TAKB.2 OcBc", "E3.6|k:Aynı-Farklı", "Çocuk nesneler arasındaki benzerliği bulur ve karşılaştırarak anlatır."],
  "siraya-dizelim": ["MAB.4 KcOdBd", "E3.6|k:Büyük-Orta-Küçük|k:Uzun-Kısa", "Çocuk nesneleri boylarına göre karşılaştırıp sıraya dizer."],
  // ── Matematiksel kavramlar ──
  "sayi-ve-miktar": ["MAB.1 KbOçBç|MAB.3 ObBb|MAB.5 Bb|MAB.9 KçOçBç", "k:1-20 Arası Sayılar", "Çocuk miktarı sayar, rakamıyla eşler; büyükler bir eklenince kaç olacağını söyler."],
  "az-ve-cok": ["MAB.1 KcOç|MAB.4 KcOd|MAB.5 Ba", "k:Az-Çok|k:Eşit", "Çocuk miktarları karşılaştırır; büyükler eksik olanı bulup iki grubu eşitler."],
  "buyuk-ve-kucuk": ["MAB.4 KcOdBd", "k:Büyük-Orta-Küçük", "Çocuk boyları karşılaştırır, verilen örneğe göre büyük ve küçük olanı seçer."],
  "uzun-ve-kisa": ["MAB.4 KcOdBd", "k:Uzun-Kısa", "Çocuk uzunlukları karşılaştırır, en uzunu ve en kısayı bulur."],
  "agir-ve-hafif": ["MAB.4 KcOaBa", "E3.6|k:Ağır-Hafif", "Çocuk ağırlığı tahmin eder, terazinin gösterdiğiyle karşılaştırır."],
  "once-ve-sonra": ["SAB.2 KaObBb|FAB.8 Bb|TAKB.2 OdBd", "k:Önce-Şimdi-Sonra|k:Önceki-Sonraki", "Çocuk olayları sıraya koyup anlatır; büyükler sonucun nedenini düşünür."],
  "icinde-ve-disinda": ["TAKB.3 KcOcBc|SAB.11 Bc", "k:İçinde-Dışında", "Çocuk nesnenin kutunun içinde mi dışında mı olduğunu bulur ve söyler."],
  "ustunde-ve-altinda": ["TAKB.3 KcOcBc|SAB.11 Bc", "k:Altında-Ortasında-Üstünde|k:Yanında", "Çocuk nesnenin masaya göre yerini konum sözcükleriyle söyler."],
  "yakin-ve-uzak": ["MAB.4 KcOdBd|SAB.11 Bc", "k:Uzak-Yakın", "Çocuk uzaklıkları bir yere göre karşılaştırır, yakın ve uzak olanı söyler."],
  "sag-ve-sol": ["MAB.4 Kc|TAKB.3 OcBc|SAB.11 Bc", "k:Sağ-Sol", "Küçükler aynı yöne bakanı bulur; büyükler sağ ve sol sözcüklerini kullanarak yer söyler."],
  // ── Mekânsal algı ──
  "nerede-duruyor": ["MAB.3 OçBd|MAB.4 Kc|SAB.11 Bc", "OB4|k:Yanında|k:Altında-Ortasında-Üstünde", "Çocuk karelerdeki yeri karşılaştırır, nesnenin konumunu gösterir ve tarif eder."],
  "yol-tarifi": ["MAB.3 OçBd|MAB.7 KaObBb", "E3.2|k:Sağ-Sol|k:Yukarı-Aşağı", "Çocuk okları izler; büyükler hedefe götüren yolu seçip dener."],
  "sekil-yapilari": ["MAB.3 OcBc|MAB.9 KaOaBa", "OB4|k:Altında-Ortasında-Üstünde|k:Yanında", "Çocuk şekilleri tanır, yapıda hangisinin nerede durduğunu karşılaştırır."],
  "resmi-tamamla": ["MAB.2 KbObçBbç", "OB4|k:Yarım-Tam|k:Parça-Bütün", "Çocuk yarım resme uyan öteki yarımı bulur ve bütünü tamamlar."],
  "yapboz-ustasi": ["MAB.2 KbObcBbc", "E1.3|k:Parça-Bütün", "Çocuk parçaların yerini düşünür ve birleştirerek bütünü kurar."],
  // ── Sınıflandırma ve keşif ──
  "canli-ve-cansiz": ["FAB.2 KbcObcBac|FAB.8 Ba", "E1.1|k:Canlı-Cansız", "Çocuk varlıkları canlı ve cansız diye gruplar; büyükler canlıları hayvan ve bitki olarak ayırır."],
  "hayvan-gruplari": ["FAB.1 KbObBb|FAB.2 KbcObcBac", "E1.1", "Çocuk hayvanın özelliğini söyler; yaşadığı yere, kanadına ya da ayaklarına göre gruplar."],
  "meyve-ve-sebze": ["FAB.2 KbcObcBac|HSAB.6 Ob", "E1.1", "Çocuk yiyecekleri özelliklerine göre ayırır, meyve ve sebzeye örnek gösterir."],
  "tasitlari-ayir": ["FAB.2 KbcOacçBcç", "E3.6", "Çocuk taşıtları karada, suda ve havada gidenler diye gruplayıp adlandırır."],
  "mevsimleri-ayir": ["FAB.2 KbcOacBac|SAB.2 Bb", "E1.1", "Çocuk mevsimlerin belirtilerini gruplar; büyükler mevsimleri sıraya koyar."],
  "ortak-ozelligi-bul": ["FAB.2 KaObçBacç", "E3.6", "Çocuk nesnelerin ortak özelliğini bulur, grubun kuralını söyler."],
};

const YAS: Record<string, string> = { K: "36-48", O: "48-60", B: "60-72" };
export type OyunOneri = { slug: string; bilesen: [cikti: string, yas: string, kod: string][]; oge: [tur: string, anahtar: string][]; neden: string };
const TUR = (x: string): [string, string] => x.startsWith("k:") ? ["kavram", x.slice(2)] : [x.startsWith("SDB") ? "sosyal-duygusal" : x.startsWith("OB") ? "okuryazarlik" : x.startsWith("E") ? "egilim" : "deger", x];
export function maarifOneri(o: Oneri): Omit<OyunOneri, "slug"> {
  const bilesen = o[0].split("|").flatMap((s): OyunOneri["bilesen"] => { const [cikti, y] = s.split(" "); return [...y.matchAll(/([KOB])([a-zçğı]+)/g)].flatMap(([, yas, h]) => [...h].map((k): [string, string, string] => [cikti, YAS[yas], k])); });
  return { bilesen, oge: o[1].split("|").map(TUR), neden: o[2] };
}
export const OYUN_ONERILERI: OyunOneri[] = Object.entries(OYUN_MAARIF).map(([slug, o]) => ({ slug, ...maarifOneri(o) }));
