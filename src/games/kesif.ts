/** Programın yedi öğrenme alanından birer oyun: ebru (sanat), oylama (veri), su deneyi (fen), kroki (sosyal), kukla sahnesi (sözlü anlatım), orkestra (müzik), el yıkama (sağlık).
 *  Ekranları kesif-turlar.tsx dosyasındadır. Çoğunda tek doğru yanıt yoktur: çocuk üretir, oy verir, dener, anlatır. */
import { ART } from "@/scene/art";
import { shuffle } from "@/scene/sheets";
import type { OrkestraCalgi } from "./ses";
import { cizimUrl, evet, SAYILAR } from "./varlik";

export type Calgi = OrkestraCalgi;
export type Hiz = "yavas" | "hizli"; export type Guc = "hafif" | "kuvvetli";
export type Bolge = "avuc" | "sirt" | "parmak" | "tirnak";
export type Oy = { art: string; ad: string; foto?: string; renk?: string };
export type Secilen = "cok" | "az" | "fark";
export type Esya = { art: string; /** Izgaradaki yeri: 4 sütun, 3 sıra */ s: number; k: number };
export type KesifRound =
  /** hazir: tekneye önceden boya serpilmiş olur. gorev: hangi araçların açılacağını belirler */
  | { t: "ebru"; ask: string; gorev: "damlat" | "biz" | "tarak" | "cicek" | "serbest"; hazir: boolean; /** Kaçıncı ebru; sonunda hepsi yan yana sergilenir */ no: number }
  | { t: "oylama"; ask: string; opts: Oy[]; tahmin: boolean; sorular: Secilen[] }
  | { t: "su"; ask: string; dizi: { art: string; yuzer: boolean }[] }
  | { t: "hamur"; ask: string; sekiller: Sekil[] }
  /** Kayıkların batmadan taşıdığı bilye sayısı */
  | { t: "kayik"; ask: string; dar: number; genis: number }
  /** bul: haritadaki işaretin sahnedeki yeri · isaretle: sahnede görülen hazinenin haritadaki yeri · tamamla: krokide eksik olan işaretin yeri */
  | { t: "harita"; ask: string; yer: "bahce" | "sinif"; esyalar: Esya[]; hedef: number; sembol: boolean; is: "bul" | "isaretle" | "tamamla" }
  | { t: "kukla"; ask: string; kac: number; kimler: string[]; yerler: string[]; olaylar: string[]; bolumler: number[] }
  | { t: "orkestra"; ask: string; calgilar: Calgi[]; emirler: { hiz?: Hiz; guc?: Guc }[] }
  /** sustu: hepsi çalarken biri susar, o bulunur; değilse çalanlar bulunur */
  | { t: "kulak"; ask: string; calgilar: Calgi[]; ara: Calgi[]; sustu: boolean }
  | { t: "el"; ask: string; /** Araç seçilince söylenen adım */ anlat?: string; is: "islat" | "ov" | "say" | "durula" | "kurula"; bolge?: Bolge; /** Adımın aracını önce çocuklar seçer */ sec: boolean; /** Sayarak ovma kaça kadar sürer */ kac: number };
export type Sekil = "top" | "yilan" | "tabak" | "kayik";

const R = Math.random, pick = <T,>(a: readonly T[], n: number) => shuffle(a, R).slice(0, n), one = <T,>(a: readonly T[]) => a[Math.floor(R() * a.length)], times = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));

// ───── Ebru Teknesi ─────
export const EBRU_OLDU = "Ebrumuz kâğıda geçti! Ne güzel oldu.";
const EBRU: Record<Extract<KesifRound, { t: "ebru" }>["gorev"], string> = { damlat: "Suya renk renk boya damlatalım!", biz: "Çubuğu boyaların arasında gezdirelim!", tarak: "Tarağı suda çekelim, bakalım ne olacak?", cicek: "Şimdi teknede bir çiçek açtıralım!", serbest: "Bu ebruyu istediğimiz gibi yapalım!" };

// ───── Haydi Oylayalım ─────
export const EN_COK = "En çok hangisi seçildi?", EN_AZ = "En az hangisi seçildi?", FARK = "İkisinin arasında kaç oy fark var?", OY_TAHMIN = "Önce tahmin edelim: En çok hangisi seçilecek?", OY_SASIRTTI = "Oylama bizi şaşırttı!", OY_ESIT = "Hepsi eşit çıktı!", OY_SAY = "Haydi oyları birlikte sayalım!", OY_TUTTU = "Tahminimiz doğru çıktı!";
/** 11-20: sınıf kalabalıksa sütunlar ondan uzun olur */
export const SAYILAR20 = [...SAYILAR, "On bir", "On iki", "On üç", "On dört", "On beş", "On altı", "On yedi", "On sekiz", "On dokuz", "Yirmi"];
const o = (art: string, ad = ART[art].name): Oy => ({ art, ad });
/** Sonucu sınıfta işe yarayan ya da çocuğun kendisini anlattığı sorular. tam: seçeneklerin hepsi birlikte gösterilir */
const SORU: { ask: string; opts: Oy[]; tam?: boolean }[] = [
  { ask: "En çok hangi meyveyi seviyoruz?", opts: ["elma", "muz", "cilek", "karpuz", "portakal", "uzum", "kiraz", "armut"].map((a) => o(a)) },
  { ask: "Hangi hayvanın masalını dinleyelim?", opts: ["tilki", "baykus", "sincap", "ayi", "kaplumbaga", "kurbaga", "tavsan", "aslan"].map((a) => o(a)) },
  { ask: "Hangi taşıtla geziye çıkalım?", opts: ["tren", "gemi", "ucak", "otobus", "bisiklet", "roket"].map((a) => o(a)) },
  { ask: "En çok hangi rengi seviyoruz?", opts: ([["Kırmızı", "#E5484D"], ["Mavi", "#3F7FD0"], ["Sarı", "#F9CF3A"], ["Yeşil", "#4CA65A"], ["Turuncu", "#F28B36"], ["Mor", "#8656B0"], ["Pembe", "#F28FB0"]] as const).map(([ad, renk]) => ({ art: "balon", ad, renk })) },
  { ask: "Bugün ne çizelim?", opts: ["ev", "gunes", "kelebek", "araba", "roket", "agac", "gokkusagi", "balik"].map((a) => o(a)) },
  { ask: "Hangi çalgıyı çalmak isteriz?", opts: ["davul", "zil", "marakas", "flut", "baglama", "ksilofon"].map((a) => o(a)) },
  { ask: "Bir günlüğüne hangi hayvan olmak isterdik?", opts: ["kus", "yunus", "zurafa", "kelebek", "aslan", "penguen", "maymun", "at"].map((a) => o(a)) },
  { ask: "Bugün okula nasıl geldik?", tam: true, opts: [o("ayak", "Yürüyerek"), o("araba", "Arabayla"), o("otobus", "Servisle"), o("bisiklet", "Bisikletle")] },
  { ask: "En çok hangi mevsimi seviyoruz?", tam: true, opts: [{ art: "cicek", ad: "İlkbahar", foto: "s3-1" }, { art: "gunes", ad: "Yaz", foto: "s3-2" }, { art: "yaprak", ad: "Sonbahar", foto: "s3-3" }, { art: "kar", ad: "Kış", foto: "s3-4" }] },
];

// ───── Yüzer mi, Batar mı? ─────
/** Gerçekte suda ne olduğu tartışmasız nesneler. Kararsız kalanlar (armut, domates, çilek) bilerek yok; sınıfta denenince ekran yanıltmasın. */
const YUZER = ["elma", "portakal", "muz", "yaprak", "top", "blok", "kalem", "sise", "patlican"], BATAR = ["tas", "kasik", "bilye", "anahtar", "makas", "havuc", "uzum"];
/** Büyük ama yüzen, küçük ama batan: "Ağır olan batar" düşüncesini sınatır. */
const SASIRTICI: [string, string][] = [["karpuz", "bilye"], ["karpuz", "uzum"], ["patlican", "anahtar"], ["ananas", "bilye"], ["karpuz", "anahtar"], ["ananas", "uzum"]];
export const suSozu = (yuzer: boolean, bildi: boolean) => `${yuzer ? "Yüzdü" : "Battı"}! ${bildi ? "Tahminimiz doğru çıktı." : "Su bizi şaşırttı!"}`;
export const HAMUR_BATTI = "Battı! Başka bir şekil deneyelim.", HAMUR_YUZDU = "Kayık yapınca hamur yüzdü!", KAYIK_BATTI = "Kayık battı! Kaç bilye taşımıştı?", KAYIK_GENIS = "Geniş kayık daha çok mu taşır, daha az mı?", KAYIK_SONUC = "Geniş kayık daha çok bilye taşıdı!";
export const SEKIL_ADI: Record<Sekil, string> = { top: "Top", yilan: "Uzun yılan", tabak: "Yassı pide", kayik: "Kenarlı kayık" };

// ───── Hazine Haritası ─────
export const HARITA_YOK = "Burada yokmuş. Haritaya bir daha bakalım.", HARITA_BULDUK = "Hazineyi bulduk!", HARITA_TAMAM = "Haritamız doğru oldu!", HARITA_DEGIL = "Haritada orası başka bir yer. Yeniden bakalım.";
export const SUTUN = [13, 38, 62, 87], SIRA = [16, 50, 84];
const YERLER: Record<"bahce" | "sinif", { tek: string[]; cok: string[] }> = { bahce: { tek: ["ev", "kovan", "mantar", "top", "tas"], cok: ["agac", "cicek"] }, sinif: { tek: ["masa", "kitap", "davul", "canta", "sapka"], cok: ["blok", "top"] } };
/** Aynı cinsten birkaç eşya olunca çocuk resme değil konuma bakmak zorunda kalır. */
function yerlestir(yer: "bahce" | "sinif", tek: number, cok: [number, number]): Esya[] {
  const h = shuffle(times(12, (i) => i), R), y = YERLER[yer], l = [...pick(y.tek, tek), ...times(cok[0], () => y.cok[0]), ...times(cok[1], () => y.cok[1])]; return l.map((art, i) => ({ art, s: h[i] % 4, k: Math.floor(h[i] / 4) }));
}

// ───── Hayal Sahnesi ─────
export const BOLUM = ["Bir varmış, bir yokmuş... Hikâyemiz nasıl başlıyor?", "Derken bir şey oldu! Ne oldu acaba?", "Arkadaşlarımız ne hissetti, birbirine ne söyledi?", "Peki bu işi nasıl çözdüler?", "Hikâyemiz nasıl bitiyor?"], ALKIS = "Perde! Oyuncularımıza kocaman bir alkış!", BASKA_SON = "Bu hikâye başka nasıl bitebilirdi?";
const KAHRAMAN = ["kedi", "kopek", "tavsan", "ayi", "aslan", "fil", "tilki", "baykus", "maymun", "penguen", "kurbaga", "zurafa", "ordek", "fare", "sincap", "ahtapot", "at", "asci", "itfaiyeci", "ciftci"], OLAY = ["sandik", "kutu", "anahtar", "yagmur", "roket", "pasta", "balon", "ruzgar", "semsiye", "kar", "kitap", "gemi", "gokkusagi", "davul", "sapka", "yaprak"];

// ───── Minik Orkestra ─────
export const CALGILAR: Calgi[] = ["davul", "zil", "marakas", "flut", "baglama", "ksilofon"];
export const EMIR: Record<Hiz | Guc, string> = { yavas: "Yavaş çalalım!", hizli: "Hızlı çalalım!", hafif: "Hafif çalalım!", kuvvetli: "Kuvvetli çalalım!" }, KONSER = "Ne güzel bir konser oldu!", HALA = "Bu hâlâ çalıyor. Bir daha dinleyelim.", BU_DEGIL = "Bunun sesi böyle. Bir daha dinleyelim.", SUSTU = "Hangi çalgı sustu?";

// ───── Köpük Köpük ─────
const OV: Record<Bolge, string> = { avuc: "Avuç içlerimizi köpürtelim!", sirt: "Şimdi ellerimizin üstünü ovalım!", parmak: "Parmak aralarımızı unutmayalım!", tirnak: "Tırnaklarımızın ucunu da ovalım!" };
export const SIRADA = "Sırada ne var?", ILK_ARAC = "Ellerimizi yıkayalım! Önce ne gerekir?", TERTEMIZ = "Tertemiz oldu!", SAY10 = "Haydi, ona kadar sayarak ovalım!", SAY20 = "Haydi, yirmiye kadar sayarak ovalım!";

/** Okuma bilmeyen çocuk, suya bırakılacak nesnenin adını duyar. */
export const siradaki = (art: string) => `Sırada ${ART[art].name.toLocaleLowerCase("tr")} var!`;
const ile = <T extends KesifRound>(r: T, sozler: string[]): T & { sozler: string[] } => ({ ...r, sozler: [...new Set(sozler)] });
/** Bu dosyadaki oyunlardan biriyse turlarını, değilse null verir. L: 0 kolay, 1 orta, 2 zor */
export function kesifTurlar(slug: string, L: number): (KesifRound & { sozler: string[] })[] | null {
  switch (slug) {
    case "ebru-teknesi": return ([["damlat", "biz", "serbest"], ["damlat", "tarak", "serbest"], ["tarak", "cicek", "serbest"]] as const)[L].map((gorev, i) => ile({ t: "ebru", ask: EBRU[gorev], gorev, hazir: gorev !== "damlat" && gorev !== "serbest", no: i }, [EBRU_OLDU]));
    case "haydi-oylayalim": return pick(SORU.filter((s) => L === 2 || !s.tam), 2).map((s) => ile({ t: "oylama", ask: s.ask, opts: s.tam ? s.opts : pick(s.opts, L + 2), tahmin: L > 0, sorular: (["cok", "az", "fark"] as Secilen[]).slice(0, L + 1) }, [OY_SAY, EN_COK, OY_ESIT, ...(L ? [OY_TAHMIN, OY_TUTTU, OY_SASIRTTI, EN_AZ] : []), ...(L > 1 ? [FARK] : []), ...SAYILAR20]));
    case "yuzer-mi-batar-mi": {
      const su = (l: string[]) => ile({ t: "su", ask: "Yüzer mi, batar mı? Önce tahmin edelim.", dizi: shuffle(l, R).map((art) => ({ art, yuzer: !BATAR.includes(art) })) }, [...l.map(siradaki), ...[true, false].flatMap((a) => [suSozu(a, true), suSozu(a, false)])]);
      const kar = (n: number) => { const y = 1 + Math.floor(R() * (n - 1)); return [...pick(YUZER, y), ...pick(BATAR, n - y)]; }, sas = () => { const s = one(SASIRTICI); return [...s, ...pick(YUZER.filter((a) => a !== s[0]), 1), ...pick(BATAR.filter((a) => a !== s[1]), 1)]; };
      const hamur = ile({ t: "hamur", ask: "Hamur topu battı! Yüzmesi için ona hangi şekli verelim?", sekiller: [...shuffle(["yilan", "tabak", "kayik"] as Sekil[], R)] }, [HAMUR_BATTI, HAMUR_YUZDU]), dar = 3 + Math.floor(R() * 2), kayik = ile({ t: "kayik", ask: "Kayık batmadan kaç bilye taşır? Birlikte deneyelim.", dar, genis: dar + 3 + Math.floor(R() * 2) }, [...SAYILAR, KAYIK_BATTI, KAYIK_GENIS, KAYIK_SONUC]);
      return L === 0 ? [su(kar(3)), su(kar(4))] : L === 1 ? [su(sas()), hamur] : [su([...sas(), one(["yaprak", "tas", "blok"])].filter((a, i, h) => h.indexOf(a) === i)), hamur, kayik];
    }
    case "hazine-haritasi": {
      const kur = (is: Extract<KesifRound, { t: "harita" }>["is"], yer: "bahce" | "sinif", sembol: boolean, tek: number, cok: [number, number]) => { const esyalar = yerlestir(yer, tek, cok), coklu = esyalar.map((e, i) => ({ e, i })).filter(({ e }) => esyalar.filter((x) => x.art === e.art).length > 1), hedef = coklu.length ? one(coklu).i : Math.floor(R() * esyalar.length); return ile({ t: "harita", ask: is === "bul" ? "Haritadaki işarete bakalım. Hazine nerede saklı?" : is === "isaretle" ? "Hazineyi görüyoruz! Haritada yerini işaretleyelim." : "Haritada biri eksik kalmış. Doğru yerine koyalım.", yer, esyalar, hedef, sembol, is }, is === "bul" ? [HARITA_YOK, HARITA_BULDUK] : [HARITA_DEGIL, HARITA_TAMAM]); };
      const yer = (i: number) => (i % 2 ? "sinif" : "bahce") as "bahce" | "sinif", b = Math.floor(R() * 2);
      return L === 0 ? times(4, (i) => kur("bul", yer(b + i), false, i < 2 ? 3 : 4, [i < 2 ? 0 : 1, 0])) : L === 1 ? times(4, (i) => kur(i === 3 ? "isaretle" : "bul", yer(b + i), true, 2, [2, i ? 2 : 0])) : [kur("bul", yer(b), true, 2, [3, 2]), kur("isaretle", yer(b + 1), true, 2, [3, 2]), kur("tamamla", yer(b), true, 3, [2, 1]), kur("isaretle", yer(b + 1), true, 2, [3, 3])];
    }
    case "hayal-sahnesi": return times(2, () => { const bolumler = [[0, 1, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4]][L]; return ile({ t: "kukla", ask: "Haydi, kendi hikâyemizi oynatalım!", kac: L === 0 ? 2 : 3, kimler: pick(KAHRAMAN, 6), yerler: pick(["orman", "deniz", "gece", "cayir", "kasaba", "pazar", "oda", "sinif"], 4).map((z) => `zemin-${z}`), olaylar: pick(OLAY, 3), bolumler }, [...bolumler.map((b) => BOLUM[b]), ALKIS, ...(L === 2 ? [BASKA_SON] : [])]); });
    case "minik-orkestra": {
      const sef = (n: number, cift: boolean): KesifRound & { sozler: string[] } => { let h: Hiz = "hizli", g: Guc = "kuvvetli"; const emirler = times(n, (i) => { if (cift) { h = h === "hizli" ? "yavas" : "hizli"; g = R() < 0.5 ? "hafif" : "kuvvetli"; return { hiz: h, guc: g }; } if (i % 2) { g = g === "hafif" ? "kuvvetli" : "hafif"; return { guc: g }; } h = h === "hizli" ? "yavas" : "hizli"; return { hiz: h }; }); return ile({ t: "orkestra", ask: "Orkestranın şefi sensin! Çalgıları sahneye çağıralım.", calgilar: L === 0 ? pick(CALGILAR, 4) : [...CALGILAR], emirler }, [...Object.values(EMIR), KONSER]); };
      const kulak = (kart: number, kac: number) => { const calgilar = pick(CALGILAR, kart); return ile({ t: "kulak", ask: kac > 1 ? `İyi dinleyelim. Hangi ${kac === 2 ? "iki" : "üç"} çalgı çalıyor?` : "İyi dinleyelim. Hangi çalgı çalıyor?", calgilar, ara: calgilar.slice(0, kac), sustu: false }, [BU_DEGIL, ...calgilar.map((c) => evet(ART[c].name))]); };
      const sustu = (kart: number) => { const calgilar = pick(CALGILAR, kart); return ile({ t: "kulak", ask: "Hepsi birlikte çalıyor. Bakalım hangisi susacak?", calgilar, ara: [one(calgilar)], sustu: true }, [SUSTU, HALA, ...calgilar.map((c) => evet(ART[c].name))]); };
      const kar = <T extends KesifRound>(r: T): T => (r.t === "kulak" ? { ...r, calgilar: shuffle(r.calgilar, R) } : r);
      return (L === 0 ? [sef(2, false), kulak(3, 1), kulak(3, 1), kulak(4, 1)] : L === 1 ? [sef(3, false), kulak(4, 2), sustu(3), sustu(3)] : [sef(3, true), kulak(5, 3), sustu(4), sustu(5)]).map(kar);
    }
    case "kopuk-kopuk": {
      const adim = (is: Extract<KesifRound, { t: "el" }>["is"], anlat: string, bolge?: Bolge) => { const sec = L === 2 && is !== "say" && (is !== "ov" || bolge === "avuc"); return ile({ t: "el", ask: !sec ? anlat : is === "islat" ? ILK_ARAC : SIRADA, ...(sec ? { anlat } : {}), is, bolge, sec, kac: L ? 20 : 10 }, [TERTEMIZ, ...(sec ? [anlat] : []), ...(is === "say" ? SAYILAR20.slice(0, L ? 20 : 10) : [])]); };
      return [adim("islat", "Önce ellerimizi ıslatalım!"), ...(["avuc", ...(L ? ["sirt"] : []), "parmak", ...(L ? ["tirnak"] : [])] as Bolge[]).map((b) => adim("ov", OV[b], b)), adim("say", L ? SAY20 : SAY10), adim("durula", "Bol suyla durulayalım!"), adim("kurula", "Havluyla güzelce kurulayalım!")];
    }
    default: return null;
  }
}
/** Arka plan çizimi yoksa kartta görünen resim */
export const YER_YEDEK: Record<string, string> = { orman: "agac", deniz: "balik", gece: "ay", cayir: "cicek", kasaba: "ev", pazar: "elma", oda: "masa", sinif: "kitap" };
/** Tur başlarken indirilecek çizimler */
export function kesifResimler(r: KesifRound): string[] {
  // Adres, ekrandakiyle aynı olmalıdır; farklı olursa resim oyun sırasında ikinci kez iner.
  const u = (...l: string[]) => l.map((a) => cizimUrl(a));
  switch (r.t) {
    case "oylama": return r.opts.map((x) => cizimUrl(x.foto ?? x.art, x.foto ? { yedek: x.art } : { renk: x.renk })); case "su": return r.dizi.map((x) => cizimUrl(x.art)); case "kayik": return [cizimUrl("bilye")];
    case "harita": return [...u(...r.esyalar.map((e) => e.art), r.yer === "bahce" ? "zemin-cayir" : "zemin-sinif"), cizimUrl("sandik-acik", { yedek: "sandik" })]; case "kukla": return [...u(...r.kimler, ...r.olaylar, ...(r.bolumler.includes(2) ? ["mutlu", "uzgun", "saskin", "korkmus", "kizgin"] : [])), ...r.yerler.map((z) => cizimUrl(z, { yedek: YER_YEDEK[z.slice(6)] }))];
    case "orkestra": return u(...r.calgilar, "kaplumbaga", "tavsan"); case "kulak": return u(...r.calgilar); case "el": return u("musluk", "sabun", "havlu"); default: return [];
  }
}
