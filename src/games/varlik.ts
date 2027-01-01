/** Oyun varlıkları: üretilmiş çizim, sahne, zemin ve sesin adresleri. Yayında bir hâli yoksa adres elle çizilmiş yedeği döndürür; ses yoksa cihazın sesi okur. */
/** Metnin kısa ve kararlı özeti (cyrb53). Ses kaydının anahtarıdır. */
export function ozet(s: string) {
  let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
/** Boyanabilen renkler; oyun motorundaki COL ile aynıdır (sınama bakar). */
export const RENKLER = new Set(["#E5484D", "#3F7FD0", "#F9CF3A", "#4CA65A", "#F28B36", "#8656B0", "#F28FB0"]);
const KOK = "/api/oyun-varlik";
/** yedek: kendi çizimi olmayan anahtarlar (sahne, karakter) için gösterilecek çizim. */
export function cizimUrl(key: string, o: { golge?: boolean; /** Boyama sayfası: yalnızca siyah çizgi */ cizgi?: boolean; renk?: string; yedek?: string } = {}) {
  const q = [o.golge && "g=1", o.cizgi && "c=1", o.renk && `r=${o.renk.replace("#", "").toLowerCase()}`, o.yedek && o.yedek !== key && `y=${o.yedek}`].filter(Boolean).join("&"); return `${KOK}/cizim/${key}${q && `?${q}`}`;
}
export const sesUrl = (metin: string) => `${KOK}/ses/${ozet(metin)}`;
/** ElevenLabs'te bir sözün harcadığı harf; sözler arasındaki boşluk da sayılır. */
export const harfSay = (metin: string) => yalin(metin).length + 2, EFEKT_HARF = 80;
export const efektUrl = (art: string) => `${KOK}/ses/efekt-${art}`;

/** Hikâye ve günlük yaşam adımlarının sahneleri: adım metni → çizim anahtarı. */
export const SAHNE: Record<string, string> = {
  "Gökyüzü bulutlandı": "s1-1", "Yağmur yağdı": "s1-2", "Güneş açtı": "s1-3", "Çiçek büyüdü": "s1-4", "Sabah uyandık": "s2-1", "Ellerimizi yıkadık": "s2-2", "Kahvaltı yaptık": "s2-3", "Okula gittik": "s2-4",
  "İlkbahar geldi": "s3-1", "Yaz oldu": "s3-2", "Sonbahar geldi": "s3-3", "Kış oldu": "s3-4", "Kutuyu bulduk": "s4-1", "Kutuyu boyadık": "s4-2", "Roket yaptık": "s4-3", "Ay'a uçtuk": "s4-4", "Bahçede oynadık": "s5-1", "Dişlerimizi fırçaladık": "s5-2", "Hikâye dinledik": "s5-3", "Uyuduk": "s5-4",
  "Boyaları hazırlarız": "s6-1", "Resim yaparız": "s6-2", "Pastayı hazırladık": "s6-3", "Mumları üfledik": "s6-4", "Gökkuşağı çıktı": "s7-1", "Kutuyu kestik": "s7-2",
  "Tohumu ektik": "s8-1", "Tohumu suladık": "s8-2", "Filiz çıktı": "s8-3", "Çiçek açtı": "s8-4", "Kar yağdı": "s9-1", "Kartopu yuvarladık": "s9-2", "Kardan adam yaptık": "s9-3", "Güneşte eridi": "s9-4", "Hamuru yoğurduk": "s10-1", "Kurabiyeleri kestik": "s10-2", "Fırında pişirdik": "s10-3", "Birlikte yedik": "s10-4",
  "Tavuk yumurtladı": "s11-1", "Yumurta çatladı": "s11-2", "Civciv çıktı": "s11-3", "Civciv büyüdü": "s11-4", "Tırtıl yaprak yedi": "s12-1", "Koza ördü": "s12-2", "Kozadan çıktı": "s12-3", "Kelebek uçtu": "s12-4",
  "Ellerimizi yıkarız": "s2-2", "Yemeğimizi yeriz": "s2-3", "Masal dinleriz": "s5-3", "Uyuruz": "s5-4", "Bulutlar gelir": "s1-1", "Yağmur yağar": "s1-2", "Gece uyuduk": "s5-4", "Roketle oynadık": "s4-3", "İlkbahar": "s3-1", "Yaz": "s3-2", "Sonbahar": "s3-3", "Kış": "s3-4",
};
/** Yapbozda kullanılan sahneler: [anahtar, ad, yedek çizim] */
export const YAPBOZ: [string, string, string][] = [["s1-3", "Güneş açtı", "gunes"], ["s2-4", "Okula gidiyoruz", "otobus"], ["s3-1", "İlkbahar", "cicek"], ["s3-4", "Kış", "kar"], ["s4-3", "Kutudan roket", "roket"], ["s4-4", "Uzayda", "ay"], ["s5-1", "Bahçede oyun", "top"], ["s6-2", "Resim yapıyoruz", "boya"], ["s6-4", "Doğum günü", "pasta"], ["s7-1", "Gökkuşağı", "gokkusagi"], ["s7-3", "Çiftlik", "inek"], ["s7-4", "Denizin altı", "balik"],
  ["s1-4", "Çiçekli bahçe", "cicek"], ["s2-2", "Ellerimizi yıkıyoruz", "sabun"], ["s3-2", "Yaz", "gunes"], ["s3-3", "Sonbahar", "yaprak"], ["s5-3", "Masal saati", "kitap"], ["s6-1", "Boya hazırlığı", "kalem"], ["s6-3", "Pasta yapıyoruz", "pasta"], ["s9-3", "Kardan adam", "sapka"], ["s10-2", "Kurabiye yapıyoruz", "asci"], ["s11-3", "Yumurtadan çıkan civciv", "ordek"], ["s12-4", "Uçan kelebek", "kelebek"]];

/** Kategori → arka plan sahnesi */
const Z: Record<string, string> = {
  "sanat-atolyesi": "sinif", "hikaye-ve-kukla": "oda", "deney-ve-kesif": "deniz", "saglikli-aliskanliklar": "gokyuzu",
  "hareket-ve-ritim": "gokyuzu", "ilk-kodlama": "cayir", "hafiza-oyunlari": "orman", "gorsel-eslestirme": "deniz", "golge-eslestirme": "gece", "renkleri-kesfediyorum": "gokyuzu", "sekilleri-taniyorum": "sinif", "oruntu-olusturuyorum": "cayir", "sayma-ve-miktar": "pazar", "siralama-ve-gruplama": "kasaba", "parca-butun": "sinif", "hikayeyi-sirala": "oda", "ingilizce-oyunlar": "gokyuzu", "dikkat-ve-gorsel-algi": "orman", "sesleri-kesfediyorum": "oda", "doga-ve-canlilar": "cayir", "duygulari-taniyorum": "oda", "yon-ve-mekansal-algi": "kasaba",
};
export const ZEMINLER = ["orman", "deniz", "gece", "gokyuzu", "sinif", "cayir", "pazar", "kasaba", "oda"] as const;
export const zemin = (kategori?: string) => `zemin-${(kategori && Z[kategori]) || ZEMINLER[kategori ? [...kategori].reduce((n, c) => n + c.charCodeAt(0), 0) % ZEMINLER.length : 5]}`;

/** Rehber karakterin (logodaki ampul) duruşları */
export type Durus = "selam" | "anlat" | "sevin" | "dusun";
export const minik = (d: Durus) => cizimUrl(`minik-${d}`, { yedek: "yildiz" });

// ───── Seslendirilen sözler ─────
/** İngilizce oyunlarda öğretilen sözler bu işaretle yazılır; kaydın anahtarı, cihazın sesi ve üretimin dili buna göre ayrılır. */
export const en = (t: string) => `en|${t}`, ingilizceMi = (t: string) => t.startsWith("en|"), yalin = (t: string) => (ingilizceMi(t) ? t.slice(3) : t);
/** Övgü yapılan işe uyar: aranıp bulunan bir şey yoksa "Birlikte bulduk!" denmez. */
export const OVGU = ["Birlikte bulduk!", "Harika gidiyoruz!", "İşte bu!", "Çok dikkatli baktınız!", "Güzel düşündünüz!", "Aferin size!"], OVGU_HAREKET = ["Birlikte yaptık!", "Harika gidiyoruz!", "İşte bu!", "Aferin size!"], TEKRAR = ["Bir daha bakalım.", "Acele yok, birlikte düşünelim.", "Başka birini deneyelim mi?"], BITIS = ["Birlikte tamamladık! Hepimize kocaman bir alkış.", "Oyunu bitirdik! Çok güzel çalıştınız."];
export const SELAM = "Merhaba çocuklar, ben Minik! Hadi birlikte oynayalım.", BIR_DAHA = "Bir tane daha var!", BASKA = "Başka var mı?", SAYALIM = "Birlikte bir daha sayalım.", ANLATALIM = "Şimdi hikâyeyi birlikte anlatalım.", SIRA_SIZDE = "Şimdi sıra sizde!", DINLEYIN = "Önce dinleyelim.";
export const SAYILAR = ["Bir", "İki", "Üç", "Dört", "Beş", "Altı", "Yedi", "Sekiz", "Dokuz", "On"];
/** Bulunan nesnenin adı da söylenir; çocuk sözcüğü resimle birlikte duyar. */
export const evet = (ad: string) => `Evet, ${ad.toLocaleLowerCase("tr")}!`;
/** Birbirinden bağımsız iki bölümü olan yönergeler ayrı kayıtlardan art arda çalınır; yoksa binlerce birleşim gerekir. */
export function parca(t: string): string[] { if (ingilizceMi(t)) return [t]; const son = t.match(/^(.+) (Fenerle bulalım!|Haydi davulla söyleyelim!)$/); if (son) return [son[1], son[2]]; return /^Sepete .+, |^(Önce|En sona) .+(, |\. )|^En üstte .+, | masanın .+, .+ Hangi resim/.test(t) ? t.split(/(?<=[,.])\s+/) : [t]; }
/** Rakam ve tırnaklar okunuşuyla yazılır. */
/** Yönetimin yazdığı okunuşlar: bir sözcüğün her yerdeki okunuşu ve tek bir sözün (anahtarıyla) okunuşu */
export type Okunuslar = { sozcuk: Record<string, string>; soz: Record<string, string> };
const kucuk = (t: string) => t.toLocaleLowerCase("tr"), uyar = (s: string, sozcuk: string) => { const k = kucuk(s); return k === sozcuk || (sozcuk.length >= 4 && k.startsWith(sozcuk)); };
/** Sözcük metinde geçiyor mu? Dört harften uzun sözcükler ekleriyle de aranır: zürafa, zürafanın. */
export const gecer = (t: string, sozcuk: string) => !ingilizceMi(t) && (t.match(/\p{L}+/gu) ?? []).some((s) => uyar(s, sozcuk));
/** Sözlükteki sözcükleri okunuşuyla değiştirir; ek ve büyük harf korunur. */
export function okunusla(t: string, sozluk: Record<string, string>): string {
  const l = Object.keys(sozluk).sort((a, b) => b.length - a.length);
  return t.replace(/\p{L}+/gu, (s) => { const k = l.find((x) => uyar(s, x)); if (!k) return s; const y = sozluk[k] + s.slice(k.length); return s[0] === kucuk(s[0]) ? y : y[0].toLocaleUpperCase("tr") + y.slice(1); });
}
export const okunus = (t: string) => ingilizceMi(t) ? yalin(t) : t.replace(/\d+/g, (n) => SAYILAR[+n - 1]?.toLocaleLowerCase("tr") ?? n).replace(/[“”"]/g, "").trim();
/** Seslendirmeye giden metin. Türkçe okunuş sözlüğü İngilizce sözlere uygulanmaz. */
export const okunacak = (metin: string, sozluk: Record<string, string>) => (ingilizceMi(metin) ? yalin(metin) : okunusla(okunus(metin), sozluk));
