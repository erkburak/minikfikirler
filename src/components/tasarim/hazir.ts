import { PALETLER } from "@/scene/cizimler";
import { sigdir } from "@/scene/draw";
import { DIGITS, mazePath } from "@/scene/sheets";
import type { El, ShapeEl, ShapeKind, TakvimEl, TextEl } from "@/scene/types";
import { uid } from "./islem";

/** Stüdyonun soldaki panellerinden eklenen hazır parçalar. */
export const T = (text: string, x: number, y: number, w: number, size: number, o: Partial<TextEl> = {}): El => sigdir({ id: uid(), t: "text", text, x, y, w, h: size, size, color: "#2F2E41", ...o });
const S = (shape: ShapeKind, x: number, y: number, w: number, h: number, o: Partial<ShapeEl> = {}): El => ({ id: uid(), t: "shape", shape, x, y, w, h, ...o });
const C = (key: string, x: number, y: number, w: number, h = w, mode?: "cizgi" | "golge"): El => ({ id: uid(), t: "cizim", key, x, y, w, h, mode });
const P = (d: string, x: number, y: number, w: number, h: number, vw: number, vh: number, o: object = {}): El => ({ id: uid(), t: "path", d, x, y, w, h, vw, vh, stroke: "#6F6C7D", sw: 3, ...o });
const cizgi = (x: number, y: number, w: number, dash = 3, c = "#2F2E41"): El => S("cizgi", x, y, w, 2, { stroke: c, sw: 1.4, dash });

/** Yazı biçimleri: önizlemesi ve eklenişi aynı veridir. */
export const YAZI_BICIM: { ad: string; metin: string; o: Partial<TextEl> & { size: number } }[] = [
  { ad: "Etiket yazısı", metin: "Merhaba", o: { size: 64, font: "tombul", color: "#C4502B", kontur: "#FFFFFF", golge: "#F7B79C" } },
  { ad: "Kabarık", metin: "Süper!", o: { size: 70, font: "afis", color: "#F9CF6A", kontur: "#53351A" } },
  { ad: "Gölgeli", metin: "Aferin", o: { size: 66, font: "neseli", color: "#2874A8", golge: "#8CCDEB" } },
  { ad: "Kemer", metin: "Hoş geldiniz", o: { size: 48, font: "tombul", color: "#377F4E", kavis: 45 } },
  { ad: "Gülümseme", metin: "İyi ki doğdun", o: { size: 46, font: "neseli", color: "#C93D72", kavis: -40 } },
  { ad: "Süslü", metin: "Sevgiyle", o: { size: 58, font: "suslu", color: "#7252B0" } },
  { ad: "Fırça", metin: "Sonbahar", o: { size: 66, font: "firca", color: "#D9661F" } },
  { ad: "Üzerinden geç", metin: "Ali", o: { size: 96, font: "tombul", color: "#3B3A4A", nokta: true } },
  { ad: "İçi boş harf", metin: "ABC", o: { size: 84, font: "tombul", color: "#FFFFFF", kontur: "#3B3A4A" } },
  { ad: "Okul yazısı", metin: "Günün sorusu", o: { size: 34, font: "okul", color: "#2F2E41" } },
  { ad: "El yazısı", metin: "Bugün çok güzel geçti", o: { size: 30, font: "elyazisi", color: "#1B3B59" } },
  { ad: "Uzun ince", metin: "Kitap köşesi", o: { size: 60, font: "ince", color: "#56213C", ara: 4 } },
];
export const SOZLER = ["Hoş geldiniz", "Günaydın", "Sınıf kurallarımız", "Günün öğrencisi", "Doğum günlerimiz", "Hava bugün nasıl?", "Bugün nasıl hissediyorum?", "Kitap köşemiz", "Sanat köşemiz", "Çalışmalarımız", "Aferin sana", "Teşekkürler", "Birlikte daha güzel", "Elimi kaldırırım", "Arkadaşımı dinlerim", "İyi tatiller"];

export const SEKILLER: [ShapeKind, string][] = [["dikdortgen", "Dikdörtgen"], ["daire", "Daire"], ["ucgen", "Üçgen"], ["baklava", "Baklava"], ["besgen", "Beşgen"], ["altigen", "Altıgen"], ["sekizgen", "Sekizgen"], ["yamuk", "Yamuk"], ["paralel", "Paralelkenar"], ["yarimdaire", "Yarım daire"], ["ceyrek", "Çeyrek daire"], ["arti", "Artı"], ["yildiz", "Yıldız"], ["yildiz4", "Parıltı"], ["yildiz6", "Altı köşeli yıldız"], ["patlama", "Patlama"], ["rozet", "Rozet"], ["cicek", "Çiçek"], ["kalp", "Kalp"], ["damla", "Damla"], ["hilal", "Ay"], ["bulut", "Bulut"], ["balon", "Konuşma balonu"], ["dusunce", "Düşünce balonu"], ["serit", "Şerit"], ["etiket", "Etiket"], ["flama", "Flama"], ["kemer", "Kemer"], ["dalga", "Dalgalı kutu"], ["ok", "Ok"], ["ciftok", "Çift yönlü ok"], ["cizgi", "Çizgi"]];
export const MASKE_AD: Record<string, string> = { yuvarlak: "Yuvarlak köşe", daire: "Daire", kalp: "Kalp", yildiz: "Yıldız", bulut: "Bulut", cicek: "Çiçek", altigen: "Altıgen", kemer: "Kemer", dalga: "Dalga", rozet: "Rozet" };

const p = PALETLER[1];
/** İçinde bulunulan ayın takvimi (2027'den önce Ocak 2027); ay, yıl ve biçim eklendikten sonra değiştirilir. */
const takvim = (stil: TakvimEl["stil"], w: number, h: number, o: Partial<TakvimEl> = {}): El => { const d = new Date(), eski = d.getFullYear() < 2027; return { id: uid(), t: "takvim", x: 0, y: 0, w, h, yil: eski ? 2027 : d.getFullYear(), ay: eski ? 1 : d.getMonth() + 1, stil, vurgu: p.vurgu, koyu: p.koyu, dolgu: p.zemin, font: "tombul", tatil: true, ozel: true, ...o }; };
/** Bloklardaki çizimlerin hepsi ücretsizdir; öğretmen eklendikten sonra değiştirebilir. */
export const BLOKLAR: { ad: string; grup: "Çalışma" | "Sınıf" | "Yazma"; yap: () => El[] }[] = [
  { ad: "Eşleştirme", grup: "Çalışma", yap: () => ["kedi", "balik", "kus"].flatMap((a, i) => [C(a, 0, i * 112, 96), S("daire", 118, i * 112 + 43, 11, 11, { fill: p.vurgu }), S("daire", 262, i * 112 + 43, 11, 11, { fill: p.vurgu }), C(["kus", "kedi", "balik"][i], 294, i * 112, 96, 96, "golge")]) },
  { ad: "Say ve işaretle", grup: "Çalışma", yap: () => [S("dikdortgen", 0, 0, 480, 124, { r: 24, fill: "#FFFFFF", stroke: p.orta, sw: 2.5 }), ...[0, 1, 2].map((i) => C("elma", 16 + i * 88, 20, 80, 84)), ...["2", "3", "4"].map((s, i) => T(s, 296 + i * 58, 30, 54, 50, { font: "tombul", align: "center" }))] },
  { ad: "Örüntü", grup: "Çalışma", yap: () => [...[0, 1, 0, 1].map((k, i) => C(["araba", "otobus"][k], i * 96, 0, 88, 84)), S("dikdortgen", 388, 0, 88, 84, { r: 16, fill: "#FFFFFF", stroke: p.vurgu, sw: 2.6, dash: 7 })] },
  { ad: "Farklı olanı bul", grup: "Çalışma", yap: () => ["cicek", "cicek", "yaprak", "cicek"].flatMap((k, i) => [S("dikdortgen", i * 118, 0, 108, 118, { r: 20, fill: p.zemin }), C(k, i * 118 + 10, 10, 88, 98)]) },
  { ad: "Boyama", grup: "Çalışma", yap: () => [S("dikdortgen", 0, 0, 300, 330, { r: 20, stroke: "#3B3A4A", sw: 2 }), C("kelebek", 24, 24, 252, 220, "cizgi"), T("Kelebek", 20, 258, 260, 48, { font: "tombul", nokta: true, align: "center", color: "#3B3A4A" })] },
  { ad: "Labirent", grup: "Çalışma", yap: () => [C("ari", 0, 0, 62), P(mazePath(7, Math.floor(Math.random() * 9999) + 1).d, 70, 0, 300, 300, 7, 7, { sw: 0.08, stroke: "#2F2E41" }), C("cicek", 378, 240, 60, 64)] },
  { ad: "Kes ve yapıştır", grup: "Çalışma", yap: () => ["elma", "muz", "cilek", "havuc"].flatMap((a, i) => [S("dikdortgen", i * 118, 0, 118, 118, { stroke: "#6F6C7D", sw: 1.4, dash: 6 }), C(a, i * 118 + 15, 15, 88)]) },
  { ad: "Büyük ve küçük", grup: "Çalışma", yap: () => [C("top", 0, 0, 190), C("top", 240, 100, 90)] },
  { ad: "Yarısını tamamla", grup: "Çalışma", yap: () => [S("dikdortgen", 0, 0, 300, 300, { r: 18, stroke: p.orta, sw: 2 }), ...[1, 2, 3, 4, 5].flatMap((i) => [S("cizgi", 0, i * 50, 300, 2, { stroke: "#E5E0D6", sw: 1 }), { ...S("cizgi", i * 50 - 150, 149, 300, 2, { stroke: i === 3 ? p.vurgu : "#E5E0D6", sw: i === 3 ? 2 : 1, dash: i === 3 ? 6 : undefined }), rot: 90 }]), { ...S("yarimdaire", 25, 100, 200, 100, { fill: p.orta }), rot: -90, x: 0, y: 100 }] },
  { ad: "Çizgi takibi", grup: "Yazma", yap: () => [C("ari", 0, 0, 80), P("M0 40Q27 -10 55 40Q82 90 110 40Q137 -10 165 40Q192 90 220 40", 92, 4, 290, 72, 220, 80, { dash: 7, stroke: p.vurgu, sw: 3.4 }), C("cicek", 394, 0, 74, 80)] },
  { ad: "Zikzak takibi", grup: "Yazma", yap: () => [C("araba", 0, 8, 88, 70), P("M0 70L30 10L60 70L90 10L120 70L150 10L180 70L210 10", 98, 0, 286, 84, 210, 80, { dash: 7, stroke: p.vurgu, sw: 3.4 }), C("ev", 394, 0, 82, 84)] },
  { ad: "Sayı yazma", grup: "Yazma", yap: () => [0, 1, 2, 3, 4].map((i) => P(DIGITS[1], i * 92, 0, 70, 98, 100, 140, i ? { dash: 6 } : { stroke: "#F0A35E", sw: 6 })) },
  { ad: "Adını yaz", grup: "Yazma", yap: () => [T("Adım:", 0, 0, 70, 20, { font: "okul" }), cizgi(76, 24, 330)] },
  { ad: "Yazı satırları", grup: "Yazma", yap: () => [0, 1, 2, 3, 4].map((i) => cizgi(0, i * 40, 480, 0, "#C9C3D3")) },
  { ad: "Soru ve cevap", grup: "Yazma", yap: () => [S("dikdortgen", 0, 0, 480, 150, { r: 24, fill: p.zemin }), T("Sorunuzu buraya yazın", 24, 16, 432, 24, { font: "neseli", color: p.koyu }), cizgi(24, 88, 432), cizgi(24, 124, 432)] },
  { ad: "Çizim alanı", grup: "Yazma", yap: () => [S("dikdortgen", 0, 0, 480, 300, { r: 22, fill: "#FFFFFF", stroke: p.orta, sw: 3, dash: 9 }), T("Buraya çizelim", 20, 14, 440, 20, { font: "okul", color: "#6F6C7D" })] },
  { ad: "Başlık şeridi", grup: "Sınıf", yap: () => [S("serit", 0, 0, 480, 112, { fill: "#C4502B" }), T("Sınıfımız", 90, 12, 300, 52, { font: "tombul", color: "#FFFFFF", align: "center" })] },
  { ad: "Kural kartı", grup: "Sınıf", yap: () => [S("dikdortgen", 0, 0, 480, 112, { r: 56, fill: "#A3D08D" }), S("daire", 8, 8, 96, 96, { fill: "#FFFFFF" }), C("minik-selam", 20, 18, 72, 76), T("Arkadaşımı dinlerim", 122, 32, 340, 34, { font: "neseli", color: "#22412B" })] },
  { ad: "Konuşan karakter", grup: "Sınıf", yap: () => [C("minik-selam", 0, 90, 150, 200), S("balon", 140, 0, 320, 170, { fill: "#FFFFFF", stroke: "#3B3A4A", sw: 2.5 }), T("Bugün ne öğrendik?", 164, 28, 272, 34, { font: "neseli", align: "center" })] },
  { ad: "Fotoğraf çerçevesi", grup: "Sınıf", yap: () => [S("dikdortgen", 0, 0, 250, 300, { r: 10, fill: "#FFFFFF", stroke: "#E0D9CC", sw: 2 }), S("dikdortgen", 18, 18, 214, 206, { r: 4, fill: "#F3F1F6" }), T("Adım", 18, 238, 214, 34, { font: "elyazisi", align: "center" })] },
  { ad: "Takvim yaprağı", grup: "Sınıf", yap: () => [S("dikdortgen", 0, 0, 260, 290, { r: 24, fill: "#FFFFFF", stroke: "#C4502B", sw: 4 }), S("dikdortgen", 0, 0, 260, 76, { r: 24, fill: "#C4502B" }), T("Pazartesi", 14, 12, 232, 36, { font: "tombul", color: "#FFFFFF", align: "center" }), T("1", 20, 96, 220, 130, { font: "tombul", align: "center", color: "#4A2216" })] },
  { ad: "Ay takvimi", grup: "Sınıf", yap: () => [takvim("kutu", 440, 330, { panel: "#FFFFFF", ad: true })] },
  { ad: "Aylık planlayıcı", grup: "Sınıf", yap: () => [takvim("cizgili", 500, 400)] },
  { ad: "Haftanın günleri", grup: "Sınıf", yap: () => ["Pzt", "Sal", "Çar", "Per", "Cum"].flatMap((g, i) => [S("dikdortgen", i * 98, 0, 90, 126, { r: 18, fill: ["#F2836B", "#F9CF6A", "#7FC8A9", "#7CB8E4", "#B79CE0"][i] }), S("dikdortgen", i * 98 + 8, 42, 74, 76, { r: 12, fill: "#FFFFFF" }), T(g, i * 98 + 4, 4, 82, 24, { font: "tombul", align: "center", color: "#2F2E41" })]) },
  { ad: "Yıldız çizelgesi", grup: "Sınıf", yap: () => [T("Bu haftanın yıldızları", 0, 0, 480, 30, { font: "neseli", align: "center" }), ...[0, 1, 2, 3, 4].map((i) => S("yildiz", 8 + i * 94, 50, 84, 84, { fill: "#FFFFFF", stroke: "#D9A21B", sw: 2.4 }))] },
];
