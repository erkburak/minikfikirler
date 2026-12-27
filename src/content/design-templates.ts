import type { SheetSpec } from "../scene/sheets.ts";
import { ART, artsIn } from "../scene/art.ts";
import type { CardsData, LabelsData } from "../scene/schema.ts";
import type { ShapeKind } from "../scene/types.ts";
export const SHEET_TEMPLATES: { id: string; ad: string; spec: SheetSpec; note: string }[] = [
  { id: "eslestirme", ad: "Eşleştirme", note: "Aynı olanları eşleştirelim.", spec: { g: "eslestirme", arts: ["kedi", "balik", "kus", "ari"] } },
  { id: "golge", ad: "Gölge eşleştirme", note: "Resimleri gölgeleriyle eşleştirelim.", spec: { g: "golge", arts: ["araba", "ucak", "gemi", "tren"] } },
  { id: "sayma", ad: "Sayma", note: "Sayalım, doğru sayıyı daire içine alalım.", spec: { g: "sayma", arts: ["elma", "top", "cicek", "yildiz"], max: 5 } },
  { id: "labirent", ad: "Labirent", note: "Arıyı çiçeğe ulaştıralım.", spec: { g: "labirent", from: "ari", to: "cicek", size: 8, seed: 41 } },
  { id: "cizgi", ad: "Çizgi takip", note: "Kesik çizgilerin üzerinden gidelim.", spec: { g: "cizgi", arts: ["ari", "cicek", "gemi", "balina", "kus", "agac", "ucak", "bulut"] } },
  { id: "kesyapistir", ad: "Kes-yapıştır", note: "Resimleri keselim ve doğru gruba yapıştıralım.", spec: { g: "kesyapistir", bins: [{ ad: "Hayvanlar", arts: ["kedi", "kopek", "fil"] }, { ad: "Taşıtlar", arts: ["araba", "gemi", "ucak"] }] } },
  { id: "oruntu", ad: "Örüntü", note: "Sıradakileri boş kutulara çizelim.", spec: { g: "oruntu", rows: [["elma", "muz"], ["ay", "yildiz"], ["top", "balon"], ["kedi", "kopek", "kus"]] } },
  { id: "sekil", ad: "Şekil izleme", note: "Kesik çizgilerin üzerinden geçelim.", spec: { g: "sekil", shapes: ["daire", "dikdortgen", "ucgen", "yildiz"] } },
  { id: "sayi", ad: "Sayı yazma", note: "Sayının üzerinden geçelim.", spec: { g: "sayi", nums: [3], art: "elma" } },
  { id: "boyama", ad: "Boyama", note: "", spec: { g: "boyama", arts: ["kelebek"] } },
];
const set = (keys: string[]): CardsData["cards"] => keys.map((art) => ({ art, ad: ART[art].name }));
const cols: [string, string][] = [["Kırmızı", "#E5484D"], ["Mavi", "#3F7FD0"], ["Sarı", "#F9CF3A"], ["Yeşil", "#4CA65A"], ["Turuncu", "#F28B36"], ["Mor", "#8656B0"], ["Pembe", "#F28FB0"], ["Kahverengi", "#8A5A3C"], ["Siyah", "#2B2A33"]];
export const CARD_SETS: { id: string; ad: string; art: string; cards: CardsData["cards"] }[] = [
  { id: "hayvanlar", ad: "Hayvanlar", art: "aslan", cards: set(artsIn("hayvan")) }, { id: "meyveler", ad: "Meyveler", art: "elma", cards: set(artsIn("meyve")) }, { id: "sebzeler", ad: "Sebzeler", art: "havuc", cards: set(artsIn("sebze")) },
  { id: "renkler", ad: "Renkler", art: "balon", cards: cols.map(([ad, tint]) => ({ ad, tint })) }, { id: "sekiller", ad: "Şekiller", art: "top", cards: ([["daire", "Daire", "#6EB5E0"], ["ucgen", "Üçgen", "#F2C84B"], ["dikdortgen", "Dikdörtgen", "#8FCB8F"], ["yildiz", "Yıldız", "#F9CF3A"]] as [ShapeKind, string, string][]).map(([sekil, ad, tint]) => ({ sekil, ad, tint })) },
  { id: "meslekler", ad: "Meslekler", art: "doktor", cards: set(artsIn("meslek")) }, { id: "tasitlar", ad: "Taşıtlar", art: "otobus", cards: set(artsIn("tasit")) }, { id: "duygular", ad: "Duygular", art: "mutlu", cards: set(artsIn("duygu")) },
  { id: "mevsimler", ad: "Mevsimler", art: "yaprak", cards: [["cicek", "İlkbahar"], ["gunes", "Yaz"], ["yaprak", "Sonbahar"], ["agac_kis", "Kış"]].map(([art, ad]) => ({ art, ad })) }, { id: "doga", ad: "Doğa", art: "agac", cards: set(artsIn("doga")) },
  { id: "sayilar", ad: "Sayılar", art: "elma", cards: Array.from({ length: 10 }, (_, i) => ({ sayi: i + 1, art: "elma", ad: String(i + 1), tint: "#4F86B5" })) },
  { id: "zit", ad: "Zıt kavramlar", art: "mutlu", cards: [["mutlu", "Mutlu"], ["uzgun", "Üzgün"], ["gunes", "Gündüz"], ["ay", "Gece"], ["gunes", "Sıcak"], ["kar", "Soğuk"], ["tavsan", "Hızlı"], ["kaplumbaga", "Yavaş"], ["fil", "Büyük"], ["ari", "Küçük"]].map(([art, ad]) => ({ art, ad })) },
];
const pano = (id: string, ad: string, color: string, items: [string | null, string, string?][], colsN?: number) => ({ id, ad, spec: { g: "pano", color, cols: colsN, items: items.map(([art, ad, tint]) => ({ art: art ?? undefined, ad, tint })) } as SheetSpec });
export const BOARD_TEMPLATES = [
  pano("kurallar", "Sınıf Kurallarımız", "#FDE0BF", [["kitap", "Arkadaşımızı dinleriz"], ["top", "Oyuncakları paylaşırız"], ["kutu", "Yerine koyarız"], ["sabun", "Ellerimizi yıkarız"], ["salyangoz", "Sınıfta yürürüz"], ["mutlu", "Nazik konuşuruz"]]),
  pano("sorumlu", "Günün Sorumluları", "#D8EEF7", [["cicek", "Çiçek sorumlusu: ........"], ["elma", "Sofra sorumlusu: ........"], ["kitap", "Kitap sorumlusu: ........"], ["kutu", "Oyuncak sorumlusu: ........"], ["zil", "Sıra sorumlusu: ........"], ["gunes", "Takvim sorumlusu: ........"]]),
  pano("hava", "Bugün Hava Nasıl?", "#D8EEF7", [["gunes", "Güneşli"], ["bulut", "Bulutlu"], ["yagmur", "Yağmurlu"], ["kar", "Karlı"]]),
  pano("takvim", "Takvimimiz", "#FCE9A9", [[null, "Gün"], [null, "Ay"], [null, "Mevsim"], [null, "Bugün hava"]]),
  pano("mevsimler", "Mevsimler", "#DDEFD2", [["cicek", "İlkbahar"], ["gunes", "Yaz"], ["yaprak", "Sonbahar"], ["agac_kis", "Kış"]]),
  pano("duygu", "Bugün Nasıl Hissediyorum?", "#FCE9A9", [["mutlu", "Mutluyum"], ["uzgun", "Üzgünüm"], ["kizgin", "Kızgınım"], ["saskin", "Şaşkınım"], ["sakin", "Sakinim"], ["korkmus", "Korkuyorum"]]),
  pano("gunler", "Haftanın Günleri", "#ECE7F7", [["gunes", "Pazartesi"], ["kitap", "Salı"], ["kalem", "Çarşamba"], ["top", "Perşembe"], ["davul", "Cuma"], ["agac", "Cumartesi"], ["ev", "Pazar"]]),
  pano("aylar", "Aylar", "#F9D9B8", ["kar|Ocak", "agac_kis|Şubat", "kus|Mart", "cicek|Nisan", "kelebek|Mayıs", "cilek|Haziran", "gunes|Temmuz", "balik|Ağustos", "kitap|Eylül", "yaprak|Ekim", "yagmur|Kasım", "bulut|Aralık"].map((x) => x.split("|") as [string, string]), 3),
  { id: "sayilar", ad: "Sayılar", spec: { g: "kart", per: 9, cards: Array.from({ length: 9 }, (_, i) => ({ sayi: i + 1, art: "yildiz", ad: String(i + 1), tint: "#4F86B5" })) } as SheetSpec },
  pano("renkler", "Renkler", "#F9D0DC", cols.map(([ad, t]) => [null, ad, t] as [null, string, string]), 3),
];
export const NAME_ARTS = ["kedi", "tavsan", "ayi", "aslan", "fil", "kus", "kelebek", "ari", "balik", "kaplumbaga", "elma", "cicek", "yildiz", "roket", "balon", "gunes", "araba", "agac", "top", "gemi", "cilek", "ucak", "kopek", "balina", "salyangoz"];
const blank = (n: number) => NAME_ARTS.slice(0, n).map((art) => ({ ad: "", art }));
export const LABEL_TEMPLATES: { id: string; ad: string; data: LabelsData }[] = [
  { id: "dolap", ad: "Dolap isimlikleri", data: { boy: "dolap", items: blank(10) } }, { id: "masa", ad: "Masa isimlikleri", data: { boy: "masa", items: blank(3) } },
  { id: "kutu", ad: "Oyuncak kutusu etiketleri", data: { boy: "kutu", items: [["blok", "Bloklar"], ["araba", "Arabalar"], ["top", "Toplar"], ["boya", "Boyalar"], ["kitap", "Kitaplar"], ["davul", "Müzik aletleri"]].map(([art, ad]) => ({ art, ad })) } },
  { id: "merkez", ad: "Merkez tabelaları", data: { boy: "merkez", items: [["blok", "Blok Merkezi"], ["kitap", "Kitap Merkezi"]].map(([art, ad]) => ({ art, ad })) } },
  { id: "kitaplik", ad: "Kitaplık etiketleri", data: { boy: "kitaplik", items: [["aslan", "Hayvanlar"], ["gunes", "Doğa"], ["araba", "Taşıtlar"], ["yildiz", "Masallar"]].map(([art, ad]) => ({ art, ad })) } },
  { id: "gorev", ad: "Görev kartları", data: { boy: "gorev", cizgi: "Bugün:", items: [["cicek", "Çiçekleri sular"], ["elma", "Sofrayı hazırlar"], ["kitap", "Kitapları düzenler"], ["zil", "Sıranın başındadır"]].map(([art, ad]) => ({ art, ad })) } },
];
