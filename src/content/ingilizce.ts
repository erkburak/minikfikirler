/** İngilizce oyunlar bölümünün adresi ve metinleri. Oyunların kendisi src/games/ingilizce.ts dosyasındadır. */
export const ING_KAT = "ingilizce-oyunlar", ING_YOL = "/okul-oncesi-ingilizce-oyunlar";
/** Bakanlığın özel okul öncesi kurumları için 2016'da yayımladığı program; sözcük konuları seçilirken yararlanıldı. */
export const ING_PROGRAM = "https://ookgm.meb.gov.tr/meb_iys_dosyalar/2021_03/17161127_23023701_ozel_okul_oncesi_ingilizce_ogretim_programi.pdf";
/** Beş günlük kullanım örneği: gün → oyun */
export const ING_HAFTA: [gun: string, slug: string][] = [["Pazartesi", "merhaba-sarkisi"], ["Salı", "parmak-sayma-sarkisi"], ["Çarşamba", "minik-boyaci"], ["Perşembe", "minik-says"], ["Cuma", "ingilizce-bingo"]];
export const ING_ADIM: [baslik: string, metin: string][] = [
  ["Önce dinlesinler", "Sözü iki üç kez duymadan tekrar istemeyin. Hiç konuşmayan çocuk da öğrenir; göstermesi ya da hareketi yapması yeterlidir."],
  ["Bedenleriyle yanıtlasınlar", "Parmak kaldırma, dokunma, zıplama… Söz bir hareketle birleşince çeviriye gerek kalmaz."],
  ["Az söz, çok tekrar", "Bir seferde üç ile beş yeni söz yeter. On dakikadan uzun sürmesin, ertesi gün aynı şarkıyla başlayın."],
  ["Ekranı kapatıp sürdürün", "Sıraya girerken sayın, otururken “Sit down!” deyin. Söz sınıfın gününe karışınca kalıcı olur."],
];
export const ING_YAS: { yas: string; ad: string; renk: string; metin: string; sluglar: string[] }[] = [
  { yas: "3-4 yaş", ad: "Dinle ve göster", renk: "bg-deniz-l", metin: "Beşe kadar sayı, üç renk, üç duygu. Hareketi ekrandaki çocuk aynı anda gösterir; çocuklar taklit ederek katılır.", sluglar: ["parmak-sayma-sarkisi", "burnuna-dokun-sarkisi", "saklambac-where-is-it"] },
  { yas: "4-5 yaş", ad: "Duy ve yap", renk: "bg-gunes-l", metin: "Ona kadar sayı, beş renk, dört hayvan. Söz önce duyulur, hareket sonra gösterilir; çocuk kulağına güvenir.", sluglar: ["minik-says", "minik-boyaci", "ac-hayvanlar"] },
  { yas: "5-6 yaş", ad: "Aklında tut ve söyle", renk: "bg-yaprak-l", metin: "Geri sayma, iki yiyecekli istekler, yer değiştiren çalılar ve “Minik says” kuralı. İsteyen çocuk komutu kendisi verir.", sluglar: ["ingilizce-bingo", "ac-hayvanlar", "minik-says"] },
];
/** `acik`: üye olmadan oynanan oyunların adları */
export const ingSorular = (acik: string[]): [soru: string, yanit: string][] => [
  ["Okul öncesinde İngilizce nasıl öğretilir?", "Oyunla, şarkıyla ve hareketle. Çocuk sözü önce birçok kez duyar, sonra bedeniyle karşılık verir, hazır olduğunda kendisi söyler. Günde beş on dakika ve bir seferde üç ile beş yeni söz yeterlidir."],
  ["İngilizce bilmiyorum, bu oyunları sınıfımda oynatabilir miyim?", "Evet. Yönergeler Türkçedir; İngilizce sözleri oyun okur, ekranda hem İngilizcesi hem Türkçesi yazar. Siz çocuklarla birlikte tekrar edersiniz."],
  ["Çocuklar İngilizce konuşmuyorsa ne yapmalıyım?", "Beklemek yeterli. İkinci dilde uzun bir dinleme dönemi olması doğaldır. Çocuğu söylemeye zorlamayın; doğru resme dokunması ya da hareketi yapması anladığını gösterir."],
  ["Oyunlar hangi yaşlar için uygun?", "3-6 yaş için üç düzey vardır. 3-4 yaşta beşe kadar sayı, üç renk ve üç duygu; 5-6 yaşta ona kadar ve geriye sayma, yedi renk ve kurallı oyunlar bulunur."],
  ["İngilizce, Maarif Modeli okul öncesi programında var mı?", "Türkiye Yüzyılı Maarif Modeli okul öncesi programında ayrı bir yabancı dil alanı yoktur. Oyunlar; programdaki sayma, şarkı söyleme, hareket ve dinleme çalışmalarının yanında kullanılabilir. minikfikirler bağımsız bir hizmettir, oyunlar Bakanlık onayı taşımaz."],
  ["İngilizce oyunlar ücretsiz mi?", acik.length ? `${acik.join(", ")} ücretsizdir ve üye olmadan açılır. Öteki oyunlar Premium üyelikte oynanır; sözcük kartlarını dinlemek herkese açıktır.` : "Oyunlar Premium üyelikte oynanır; sözcük kartlarını dinlemek herkese açıktır."],
];
