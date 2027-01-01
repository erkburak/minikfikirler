import { TEMA_ADI, TEMA_SETLERI, temaSeti, type TemaSet } from "../content/tema-setleri.ts";
import { TEMALAR } from "./cizimler.ts";
import { BICIMLER, kur, type Istek } from "./duzen.ts";
import type { Scene } from "./types.ts";

/** Her temanın yazdırılmaya hazır sayfaları. Sayfalar tasarım stüdyosunun düzenleriyle, temanın kendi çizimleriyle kurulur. */
export const SAYFA_GRUP = { masa: ["Çalışma ve boyama sayfaları", "Yazdırın, dağıtın; her sayfa tek bir beceriye odaklanır."], oyun: ["Kart ve masa oyunları", "Kesin, karıştırın, küçük gruplarla oynayın."], sinif: ["Sınıfınızı süsleyin", "Panonuz, kapınız ve duvarlarınız temaya hazır."], aile: ["İsimlik, belge ve veli mektubu", "Çocukların adını siz ekleyin, mektubu aileye gönderin."] } as const;
export type SayfaGrup = keyof typeof SAYFA_GRUP;
type Metin = { baslik: string; alt?: string; liste?: string[] };
export type TemaSayfa = { k: string; ad: string; ne: string; grup: SayfaGrup; bicim: string; no: number | "tema"; /** Ücretsiz üyelere de açık */ acik?: boolean; metin: (s: TemaSet, ad: string) => Metin };
const y = (k: string, ad: string, ne: string, grup: SayfaGrup, bicim: string, no: TemaSayfa["no"], metin: TemaSayfa["metin"], acik?: boolean): TemaSayfa => ({ k, ad, ne, grup, bicim, no, metin, acik }), B = (baslik: string) => () => ({ baslik });
export const TEMA_SAYFALARI: TemaSayfa[] = [
  y("boyama", "Boyama sayfası", "Büyük çizim ve noktalı yazı", "masa", "boyama", 0, (_, ad) => ({ baslik: ad }), true),
  y("sayma", "Say bakalım", "1-5 arası sayma", "masa", "calisma", 1, B("Say bakalım"), true),
  y("bul-say", "Bul ve say", "Resimde ara, sayısını yaz", "masa", "calisma", 6, B("Bul ve say")),
  y("golge", "Eşini bul", "Eşleştirme ve görsel algı", "masa", "calisma", 0, B("Eşini bul")),
  y("oruntu", "Sırada ne var?", "Örüntüyü tamamlama", "masa", "calisma", 2, B("Sırada ne var?")),
  y("farkli", "Farklı olanı bul", "Dikkat ve karşılaştırma", "masa", "calisma", 4, B("Farklı olanı bul")),
  y("cizgi", "Çizgiyi izle", "Kalem kontrolü", "masa", "calisma", 3, B("Çizgiyi izle")),
  y("boy", "Büyük mü, küçük mü?", "Boyutları karşılaştırma", "masa", "calisma", 5, B("Büyük mü, küçük mü?")),
  y("labirent", "Yolu bul", "Labirent ve planlama", "masa", "calisma", 7, B("Yolu bul")),
  y("kartlar", "Kavram kartları", "Resimli ve yazılı", "oyun", "kart", "tema", (_, ad) => ({ baslik: ad })),
  y("hafiza", "Hafıza oyunu", "12 kart, arkası desenli", "oyun", "hafiza", "tema", B("Hafıza kartları")),
  y("tombala", "Tombala", "6 oyuncu kartı ve çağrı kartları", "oyun", "tombala", "tema", B("Tombala")),
  y("pano", "Pano başlığı", "Renkli, tam sayfa", "sinif", "pano", "tema", (s) => ({ baslik: s.pano }), true),
  y("flama", "Harfli flama", "Kes, ipe diz, asın", "sinif", "flama", "tema", (s) => ({ baslik: s.flama })),
  y("afis", "Kapı afişi", "A4 ya da A3 basılır", "sinif", "afis", "tema", (s) => ({ baslik: s.afis[0], alt: s.afis[1] })),
  y("isimlik", "İsimlikler", "Dolap ve masa için sekiz adet", "aile", "isimlik", "tema", () => ({ baslik: "İsimlikler", liste: Array.from({ length: 8 }, () => " ") })),
  y("ayrac", "Kitap ayracı", "Bir sayfada dört ayraç", "aile", "ayrac", "tema", (s) => ({ baslik: s.pano })),
  y("belge", "Başarı belgesi", "Hafta sonunda verin", "aile", "belge", "tema", (s) => ({ baslik: s.belge[0], alt: s.belge[1] })),
  y("mektup", "Veli mektubu", "Evde yapılacak öneriyle", "aile", "duyuru", "tema", (s, ad) => ({ baslik: "Sevgili Veliler", alt: `Bu haftaki temamız: ${ad}`, liste: [...s.veli, "Katkınız için teşekkür ederiz."] })),
];
export const temaSayfasi = (k: string) => TEMA_SAYFALARI.find((s) => s.k === k);
export type TemaBilgi = { slug: string; name: string; summary: string; stil?: string | null; grup?: string | null; game_slug?: string | null };
/** Düzenin arka plan resmi temaya yakışmadığında elle seçilen düzen */
const DUZEN: Record<string, number> = { "sonbahar/pano": 3, "sonbahar/afis": 1, "sonbahar/mektup": 1 };
const sayi = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
/** Aynı temanın aynı sayfası her açılışta aynı çıkar; önizleme ile PDF bu yüzden birbirini tutar. */
export function temaIstegi(t: TemaBilgi, p: TemaSayfa): Istek {
  const s = temaSeti(t), m = p.metin(s, t.name), h = sayi(t.slug), L = BICIMLER.find((b) => b.k === p.bicim)!.duzen.length;
  // Bütün set temanın tek renginde kalır; düzen ve yazı tipi temaya göre değişir. Harfleri tanımaya uygun olmayan süslü yazı tipi atlanır.
  const no = p.no === "tema" ? DUZEN[`${t.slug}/${p.k}`] ?? (h + sayi(p.k)) % L : p.no; let tohum = h % 900; if ((no + tohum) % 5 === 4) tohum++;
  return { bicim: p.bicim, tema: TEMALAR.some((x) => x.k === s.stil) ? s.stil : "okul", baslik: m.baslik, alt: m.alt ?? "", liste: m.liste ?? [], no, tohum };
}
/** Yönetim adını ya da stilini değiştirmediyse sayfaların önceden hazırlanmış önizleme resmi kullanılır. */
export const hazirOnizleme = (t: TemaBilgi) => TEMA_ADI[t.slug] === t.name && (!t.stil || t.stil === TEMA_SETLERI[t.slug].stil);
/** Tema paketinin kartında temanın resimli kapağı kullanılır (adresi "<tema>-tema-paketi"). */
export const paketKapagi = (slug: string) => { const t = slug.replace(/-tema-paketi$/, ""); return t !== slug && Object.hasOwn(TEMA_ADI, t) ? `/temalar/${t}-k.webp` : null; };
export const kapakResmi = (t: TemaBilgi, boy: "" | "-k" = "-k") => (TEMA_ADI[t.slug] === t.name ? `/temalar/${t.slug}${boy}.webp` : null);
export const temaSahnesi = (t: TemaBilgi, p: TemaSayfa, ad?: Istek["ad"]): Scene => kur({ ...temaIstegi(t, p), ad });
