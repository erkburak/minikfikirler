import { ART } from "./art.ts";
import { ZEMIN, type El, type Scene, type ShapeKind } from "./types.ts";

/** Tasarla'daki resimli çizimler. Liste yayındaki çizimlerden gelir; burada yalnızca gruplama, ücretsiz olanlar ve temalar durur. */
export type Cizim = { key: string; ad: string; grup: string; acik: boolean };
const GRUP: Record<string, string> = { hayvan: "Hayvanlar", oyun: "Hayvanlar", deniz: "Deniz", bocek: "Böcekler", doga: "Doğa ve hava", hava: "Doğa ve hava", mevsim: "Doğa ve hava", meyve: "Meyve ve sebze", sebze: "Meyve ve sebze", tasit: "Taşıtlar", uzay: "Uzay", meslek: "Meslekler", duygu: "Duygular", esya: "Sınıf ve eşya", sinif: "Sınıf ve eşya", muzik: "Sınıf ve eşya", atik: "Sınıf ve eşya", saglik: "Sağlık ve vücut", vucut: "Sağlık ve vücut", ozel: "Kutlama" };
const OZEL: Record<string, string> = { kovan: "Doğa ve hava", balonlar: "Kutlama", madalya: "Kutlama", pasta: "Kutlama", sepet: "Sınıf ve eşya", tas: "Doğa ve hava", kasik: "Sınıf ve eşya", bilye: "Sınıf ve eşya", sandik: "Sınıf ve eşya", musluk: "Sağlık ve vücut", havlu: "Sağlık ve vücut", harita: "Sınıf ve eşya", "kardan-adam": "Doğa ve hava", iglo: "Doğa ve hava", "cam-agaci": "Doğa ve hava", kizak: "Doğa ve hava", eldiven: "Sınıf ve eşya", "kutup-ayisi": "Hayvanlar", "aslan-yuz": "Hayvanlar", "tavsan-yuz": "Hayvanlar", "ayi-yuz": "Hayvanlar", "tilki-yuz": "Hayvanlar", "kurbaga-yuz": "Hayvanlar", "kedi-yuz": "Hayvanlar" };
export const GRUPLAR = ["Hayvanlar", "Deniz", "Böcekler", "Doğa ve hava", "Meyve ve sebze", "Taşıtlar", "Uzay", "Duygular", "Meslekler", "Sınıf ve eşya", "Sağlık ve vücut", "Kutlama", "Minik", "Sahneler"];
export const UCRETSIZ_CIZIM = new Set(["kedi", "kopek", "tavsan", "kus", "balik", "kelebek", "ari", "elma", "muz", "cilek", "havuc", "araba", "otobus", "gunes", "bulut", "yagmur", "agac", "cicek", "yaprak", "kar", "ev", "kitap", "kalem", "top", "balon", "yildiz", "mutlu", "uzgun", "bayrak", "kardan-adam", "penguen", "cam-agaci", "minik-selam", "minik-kis", "zemin-cayir", "zemin-gokyuzu"]);
export const ZEMIN_ADI = (ad: string) => { const s = ad.replace(/^Arka plan:\s*/, ""); return s.charAt(0).toLocaleUpperCase("tr") + s.slice(1); };
const GIZLI = new Set(["kart", "kutu-on", "kutu-acik"]);
export function cizimListesi(yayinda: { key: string; title: string }[]): Cizim[] {
  const ad = new Map([...Object.entries(ART).map(([k, a]) => [k, a.name] as const), ...yayinda.filter((x) => !(x.key in ART)).map((x) => [x.key, x.title] as const)]);
  return [...ad].filter(([k]) => !GIZLI.has(k)).map(([key, n]) => ({ key, ad: key.startsWith("zemin-") ? ZEMIN_ADI(n) : n, grup: key.startsWith("zemin-") ? "Arka plan" : key.startsWith("minik-") ? "Minik" : /^(s\d|o-|ay-)/.test(key) ? "Sahneler" : OZEL[key] ?? GRUP[ART[key]?.group] ?? "Sınıf ve eşya", acik: UCRETSIZ_CIZIM.has(key) }));
}
/** Ücretsiz üyenin kullanamayacağı çizimler */
export const premiumCizimler = (s: Scene) => [...new Set(s.pages.flatMap((p) => p.els.flatMap((e) => (e.t === "cizim" && !UCRETSIZ_CIZIM.has(e.key) ? [e.key] : []))))];

const BOYANIR = new Set(["#E5484D", "#3F7FD0", "#F9CF3A", "#4CA65A", "#F28B36", "#8656B0", "#F28FB0"]);
/** Hazır sayfalardaki vektör çizimleri resimli çizimlere çevirir. Parça hâlindeki ve özel renkli olanlar olduğu gibi kalır. */
export const resimli = (s: Scene, acik: (key: string) => boolean = () => true): Scene => ({ ...s, pages: s.pages.map((p) => ({ ...p, els: p.els.map((e): El => (e.t !== "art" || e.kes !== undefined || !acik(e.art) || (e.tint && !(BOYANIR.has(e.tint) && (e.mode ?? "renkli") === "renkli")) ? e : { id: e.id, grp: e.grp, x: e.x, y: e.y, w: e.w, h: e.h, rot: e.rot, t: "cizim", key: e.art, flip: e.flip, renk: e.tint, mode: e.mode === "boyama" ? "cizgi" : e.mode === "golge" ? "golge" : undefined })) })) });
export const zeminResmi = (key: string, w: number, h: number): El => ({ id: ZEMIN, t: "cizim", key, x: 0, y: 0, w, h, doldur: true, kilit: true });

export type Palet = { ad: string; zemin: string; acik: string; orta: string; vurgu: string; koyu: string };
export const PALETLER: Palet[] = [
  { ad: "Narçiçeği", zemin: "#FDEAE0", acik: "#FFFFFF", orta: "#F7B79C", vurgu: "#C4502B", koyu: "#4A2216" }, { ad: "Güneşli", zemin: "#FFF3CF", acik: "#FFFFFF", orta: "#F9CF6A", vurgu: "#D9661F", koyu: "#53351A" },
  { ad: "Deniz", zemin: "#E1F3FB", acik: "#FFFFFF", orta: "#8CCDEB", vurgu: "#2874A8", koyu: "#1B3B59" }, { ad: "Orman", zemin: "#E8F4DF", acik: "#FFFFFF", orta: "#A3D08D", vurgu: "#377F4E", koyu: "#22412B" },
  { ad: "Lavanta", zemin: "#EFEAFA", acik: "#FFFFFF", orta: "#C0AEE6", vurgu: "#7252B0", koyu: "#38295F" }, { ad: "Şeker", zemin: "#FDE8F0", acik: "#FFFFFF", orta: "#F7B0CA", vurgu: "#C93D72", koyu: "#56213C" },
  { ad: "Nane", zemin: "#DFF5EF", acik: "#FFFFFF", orta: "#8FD8C4", vurgu: "#1F8172", koyu: "#173F3A" }, { ad: "Şeftali", zemin: "#FFF1E3", acik: "#FFFFFF", orta: "#FFC48C", vurgu: "#2F7F93", koyu: "#3D3A4E" },
];
export type Tema = { k: string; ad: string; zemin: string; palet: number; cizim: string[]; kahraman: string; sahne?: string; /** Çizimlerin gölgesi birbirinin aynıysa gölge eşleştirme yerine aynısını bulma kurulur. */ golgesiz?: boolean; /** Ana çizim kart olarak kullanılmaz (yüz, "Vücudumuz" kartlarında bir organ değildir). */ kartsiz?: boolean };
/** Resim dosyası olmayan öğeler: geometrik şekiller ve renk çiçekleri. Çizim gibi yerleştirilir, sayfaya şekil olarak basılır. */
export const SEKILLI: Record<string, { ad: string; sekil: ShapeKind; renk: string; yassi?: boolean }> = {
  "sekil-daire": { ad: "Daire", sekil: "daire", renk: "#E5574C" }, "sekil-ucgen": { ad: "Üçgen", sekil: "ucgen", renk: "#3F86CF" }, "sekil-kare": { ad: "Kare", sekil: "dikdortgen", renk: "#F6C445" }, "sekil-dikdortgen": { ad: "Dikdörtgen", sekil: "dikdortgen", renk: "#57AE6B", yassi: true },
  "sekil-altigen": { ad: "Altıgen", sekil: "altigen", renk: "#8E68BD" }, "sekil-besgen": { ad: "Beşgen", sekil: "besgen", renk: "#F28B36" }, "sekil-yildiz": { ad: "Yıldız", sekil: "yildiz", renk: "#F9A826" }, "sekil-kalp": { ad: "Kalp", sekil: "kalp", renk: "#EE7BA4" },
  "renk-kirmizi": { ad: "Kırmızı", sekil: "cicek", renk: "#E5484D" }, "renk-sari": { ad: "Sarı", sekil: "cicek", renk: "#F9CF3A" }, "renk-mavi": { ad: "Mavi", sekil: "cicek", renk: "#3F7FD0" }, "renk-yesil": { ad: "Yeşil", sekil: "cicek", renk: "#4CA65A" },
  "renk-turuncu": { ad: "Turuncu", sekil: "cicek", renk: "#F28B36" }, "renk-mor": { ad: "Mor", sekil: "cicek", renk: "#8656B0" }, "renk-pembe": { ad: "Pembe", sekil: "cicek", renk: "#F28FB0" }, "renk-kahverengi": { ad: "Kahverengi", sekil: "cicek", renk: "#8A5A3B" },
};
export const TEMALAR: Tema[] = [
  { k: "okul", ad: "Okul", zemin: "zemin-sinif", palet: 1, kahraman: "minik-selam", cizim: ["kitap", "kalem", "makas", "boya", "blok", "top", "zil", "davul"], sahne: "s2-4" },
  { k: "sonbahar", ad: "Sonbahar", zemin: "zemin-orman", palet: 0, kahraman: "yaprak", cizim: ["mantar", "elma", "yagmur", "uzum", "salyangoz", "armut", "bulut", "ruzgar"], sahne: "s3-3" },
  { k: "kis", ad: "Kış", zemin: "zemin-gece", palet: 2, kahraman: "agac_kis", cizim: ["kar", "bulut", "ev", "ay", "portakal", "yildiz", "tavsan", "agac_kis"], sahne: "s3-4" },
  { k: "ilkbahar", ad: "İlkbahar", zemin: "zemin-cayir", palet: 3, kahraman: "kelebek", cizim: ["cicek", "kus", "ari", "kelebek", "gokkusagi", "gunes", "agac", "tavsan"], sahne: "s3-1" },
  { k: "yaz", ad: "Yaz", zemin: "zemin-gokyuzu", palet: 1, kahraman: "gunes", cizim: ["top", "cilek", "gemi", "balik", "muz", "portakal", "kelebek", "gunes"], sahne: "s3-2" },
  { k: "deniz", ad: "Deniz altı", zemin: "zemin-deniz", palet: 2, kahraman: "ahtapot", cizim: ["balik", "balina", "kaplumbaga", "ahtapot", "gemi", "kus", "gunes", "bulut"], sahne: "s7-4" },
  { k: "orman", ad: "Orman", zemin: "zemin-orman", palet: 3, kahraman: "ayi", cizim: ["tavsan", "kus", "agac", "mantar", "kelebek", "salyangoz", "ari", "yaprak"] },
  { k: "ciftlik", ad: "Çiftlik", zemin: "zemin-cayir", palet: 3, kahraman: "inek", cizim: ["koyun", "tavuk", "kopek", "kedi", "ciftci", "havuc", "misir", "cicek"], sahne: "s7-3" },
  { k: "hayvan", ad: "Hayvanlar", zemin: "zemin-cayir", palet: 7, kahraman: "aslan", cizim: ["fil", "kedi", "kopek", "tavsan", "ayi", "kus", "kaplumbaga", "koyun"] },
  { k: "uzay", ad: "Uzay", zemin: "zemin-gece", palet: 4, kahraman: "roket", cizim: ["gezegen", "ay", "yildiz", "dunya", "roket", "gunes", "bulut", "gokkusagi"], sahne: "s4-4" },
  { k: "tasit", ad: "Taşıtlar", zemin: "zemin-kasaba", palet: 2, kahraman: "otobus", cizim: ["araba", "tren", "ucak", "gemi", "otobus", "roket", "polis", "ev"], sahne: "s2-4" },
  { k: "meyve", ad: "Meyve ve sebze", zemin: "zemin-pazar", palet: 5, kahraman: "cilek", cizim: ["elma", "muz", "armut", "uzum", "portakal", "havuc", "domates", "misir"], sahne: "s2-3" },
  { k: "kutlama", ad: "Doğum günü", zemin: "zemin-gokyuzu", palet: 5, kahraman: "pasta", cizim: ["balonlar", "yildiz", "balon", "madalya", "kelebek", "cicek", "gokkusagi", "balon"], sahne: "s6-4" },
  { k: "duygu", ad: "Duygular", zemin: "zemin-oda", palet: 6, kahraman: "mutlu", cizim: ["saskin", "sakin", "uzgun", "kizgin", "korkmus", "mutlu", "gunes", "bulut"], golgesiz: true },
  { k: "kitap", ad: "Kitap ve masal", zemin: "zemin-oda", palet: 7, kahraman: "minik-anlat", cizim: ["kitap", "ay", "yildiz", "kedi", "ev", "kelebek", "bulut", "roket"], sahne: "s5-3" },
  { k: "meslek", ad: "Meslekler", zemin: "zemin-kasaba", palet: 6, kahraman: "doktor", cizim: ["asci", "itfaiyeci", "ciftci", "ogretmen", "polis", "doktor", "ev", "otobus"] },
  { k: "bayram", ad: "Millî bayram", zemin: "zemin-gokyuzu", palet: 0, kahraman: "bayrak", cizim: ["balonlar", "yildiz", "balon", "cicek", "bayrak", "davul", "kus", "gunes"] },
  { k: "mevsim", ad: "Mevsimler", zemin: "zemin-gokyuzu", palet: 2, kahraman: "agac", cizim: ["cicek", "gunes", "yaprak", "kar", "yagmur", "kelebek", "agac_kis", "gokkusagi"], sahne: "s3-1" },
  { k: "doga", ad: "Doğa ve çevre", zemin: "zemin-cayir", palet: 3, kahraman: "cicek", cizim: ["ari", "kelebek", "salyangoz", "agac", "gunes", "yagmur", "kus", "yaprak"], sahne: "s1-3" },
  { k: "donusum", ad: "Geri dönüşüm", zemin: "zemin-cayir", palet: 6, kahraman: "dunya", cizim: ["sise", "kavanoz", "kutu", "kitap", "agac", "cicek", "kus", "yaprak"], sahne: "s4-2" },
  { k: "saglik", ad: "Sağlıklı yaşam", zemin: "zemin-oda", palet: 5, kahraman: "dis_fircasi", cizim: ["elma", "sabun", "havuc", "top", "ay", "domates", "armut", "muz"], sahne: "s5-2" },
  { k: "vucut", ad: "Vücudumuz", zemin: "zemin-gokyuzu", palet: 7, kahraman: "mutlu", cizim: ["el", "goz", "kulak", "burun", "agiz", "ayak", "sabun", "dis_fircasi"], sahne: "s2-2", kartsiz: true },
  { k: "aile", ad: "Ailem", zemin: "zemin-oda", palet: 0, kahraman: "ev", cizim: ["kitap", "pasta", "kedi", "cicek", "top", "masa", "elma", "yildiz"], sahne: "s6-3" },
  { k: "renk", ad: "Renkler", zemin: "zemin-gokyuzu", palet: 1, kahraman: "boya", cizim: ["renk-kirmizi", "renk-sari", "renk-mavi", "renk-yesil", "renk-turuncu", "renk-mor", "renk-pembe", "renk-kahverengi"], golgesiz: true },
  { k: "sekil", ad: "Şekiller", zemin: "zemin-sinif", palet: 4, kahraman: "blok", cizim: ["sekil-daire", "sekil-ucgen", "sekil-kare", "sekil-dikdortgen", "sekil-altigen", "sekil-besgen", "sekil-yildiz", "sekil-kalp"] },
];
