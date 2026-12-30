import { KESIM as K } from "./kesim.ts";
import type { CizimEl, El, Page, PathEl, Scene, ShapeEl, ShapeKind, TextEl } from "./types.ts";

/** Minik Atölye: kesilen, katlanan, asılan kalıplar. Her setin üç sürümü vardır; ölçüler punto (1 cm = 28,35). */
export const SURUMLER = {
  boyama: { ad: "Boyamalı", ne: "Çocuk boyar, keser, yapıştırır" },
  renkli: { ad: "Renkli hazır", ne: "Küçük yaş ve kısa süre için" },
  bos: { ad: "Kendi tasarımım", ne: "Boş kalıp: çizimi, dokusu, fikri çocuktan" },
} as const;
export type Surum = keyof typeof SURUMLER;
export const SURUM_KODLARI = Object.keys(SURUMLER) as Surum[];
export const surumOku = (s: string | null | undefined): Surum => (s && Object.hasOwn(SURUMLER, s) ? (s as Surum) : "renkli");

const W = 595, H = 842, INK = "#2F2E41", CIZGI = "#4A4658", GRI = "#6F6C7D", ORTA = W / 2, n = (v: number) => Math.round(v * 100) / 100;
export const KESIM_ANAHTARLARI = Object.keys(K);
export const oranOf = (k: string) => K[k]?.[0] ?? 1;
/** Çizimin çevresindeki kesim çizgisi; w: çizimin eni. Çizgi çizimin biraz dışından geçer. */
export function kesimYolu(k: string, w: number): string {
  const p = K[k][1], N = p.length / 2, q = (i: number) => [(p[((i + N) % N) * 2] / 1000) * w, (p[((i + N) % N) * 2 + 1] / 1000) * w]; let d = `M${n(q(0)[0])} ${n(q(0)[1])}`;
  for (let i = 0; i < N; i++) { const [a, b, c, e] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`; }
  return d + "Z";
}
/** Saat yönünde a derecesindeki nokta (0 = yukarı) */
const uc = (cx: number, cy: number, r: number, a: number) => [n(cx + r * Math.sin((a * Math.PI) / 180)), n(cy - r * Math.cos((a * Math.PI) / 180))] as const;
/** Halka dilimi */
const dilim = (cx: number, cy: number, r0: number, r1: number, a: number, b: number) => { const p = uc(cx, cy, r1, a), q = uc(cx, cy, r1, b), s = uc(cx, cy, r0, b), t = uc(cx, cy, r0, a); return `M${p.join(" ")}A${r1} ${r1} 0 0 1 ${q.join(" ")}L${s.join(" ")}A${r0} ${r0} 0 0 0 ${t.join(" ")}Z`; };

const AD: Record<string, string> = { eldiven: "Eldiven", "kardan-adam": "Kardan adam", kar: "Kar", semsiye: "Şemsiye", kelebek: "Kelebek", cicek: "Çiçek", gunes: "Güneş", top: "Top", karpuz: "Karpuz", yaprak: "Yaprak", mantar: "Mantar", sincap: "Sincap", gokkusagi: "Gökkuşağı", yildiz: "Yıldız", davul: "Davul", zil: "Zil", kus: "Kuş", sabun: "Sabun", portakal: "Portakal", havlu: "Havlu", blok: "Tahta blok", elma: "Elma", pasta: "Pasta", cilek: "Çilek", flut: "Flüt", balik: "Balık", mutlu: "Mutlu", uzgun: "Üzgün", kizgin: "Kızgın", korkmus: "Korkmuş", saskin: "Şaşkın", sakin: "Sakin" };
export const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
export const MEVSIM = [["ilkbahar", "İlkbahar", "s3-1", "#CDE8C0"], ["yaz", "Yaz", "s3-2", "#FFE08A"], ["sonbahar", "Sonbahar", "s3-3", "#F6C08C"], ["kis", "Kış", "s3-4", "#BFDDF0"]] as const;
/** Ayın mevsimi (0 = Ocak) → MEVSIM sırası */
export const ayMevsimi = (ay: number) => (ay < 2 || ay === 11 ? 3 : ay < 5 ? 0 : ay < 8 ? 1 : 2);
export const DUYULAR = [["goz", "Bakıyorum", "parlak kâğıt, folyo, selofan"], ["kulak", "Dinliyorum", "buruşturulmuş kâğıt, jelatin, kum"], ["burun", "Kokluyorum", "kahve, tarçın, kuru çiçek"], ["el", "Dokunuyorum", "pamuk, kumaş, ince zımpara"], ["agiz", "Tadıyorum", "yırtılmış kırmızı ve pembe kâğıt"]] as const;
export const TACLAR = [["tavsan-yuz", "Tavşan", "#D9D3CE"], ["ayi-yuz", "Ayı", "#A8653C"], ["tilki-yuz", "Tilki", "#EE7B30"], ["kurbaga-yuz", "Kurbağa", "#7BB04C"], ["kedi-yuz", "Kedi", "#F0923F"]] as const;
export const GOKKUSAGI = [["Kırmızı", "#E5484D"], ["Turuncu", "#F28B36"], ["Sarı", "#F9CF3A"], ["Yeşil", "#4CA65A"], ["Mavi", "#3F7FD0"], ["Lacivert", "#33508F"], ["Mor", "#8656B0"]] as const;
export const DUYGULAR = ["mutlu", "sakin", "saskin", "uzgun", "kizgin", "korkmus"] as const;
/** Açılan evin kapı ve pencereleri: [x, y, en, boy, arkasında saklanan] */
export const EV = [[222, 175, 150, 105, "kus"], [118, 330, 140, 130, "kedi"], [337, 330, 140, 130, "tavsan"], [118, 520, 105, 120, "fare"], [250, 520, 96, 190, "ayi"], [372, 520, 105, 120, "kopek"]] as const;

/** Bir sürümün çizim araçları. Boyamalı sürümde dolgular beyaza, resimler çizgiye döner; boş sürümde resim yerine yalnızca kesim çizgisi kalır. */
function arac(v: Surum) {
  let no = 0; const id = () => `a${++no}`, renkli = v === "renkli", R = (c: string) => (renkli ? c : "#FFFFFF");
  const KES = { stroke: INK, sw: 1.1, dash: 4.5 }, KATLA = { stroke: GRI, sw: 1.2 };
  const T = (x: number, y: number, w: number, t: string, size = 12, o: Partial<TextEl> = {}): TextEl => ({ id: id(), t: "text", x, y, w, h: size * 1.3, text: t, size, color: INK, align: "center", ...o });
  const S = (shape: ShapeKind, x: number, y: number, w: number, h: number, o: Partial<ShapeEl> = {}): ShapeEl => ({ id: id(), t: "shape", shape, x, y, w, h, stroke: CIZGI, sw: 1.4, ...o });
  const Y = (d: string, x: number, y: number, w: number, h: number, o: Partial<PathEl> = {}): PathEl => ({ id: id(), t: "path", d, vw: w, vh: h, x, y, w, h, ...o });
  const C = (key: string, x: number, y: number, w: number, h: number, o: Partial<CizimEl> = {}): CizimEl => ({ id: id(), t: "cizim", key, x, y, w, h, ...(renkli ? {} : { mode: "cizgi" as const }), ...o });
  /** Kesilecek resimli parça: ortası (cx, cy), verilen kutuya sığar */
  const P = (key: string, cx: number, cy: number, w: number, h = w): El[] => { const o = oranOf(key), en = Math.min(w, h * o), boy = en / o, x = cx - en / 2, y = cy - boy / 2; return [Y(kesimYolu(key, en), x, y, en, boy, { ...KES, fill: "#FFFFFF" }), ...(v === "bos" ? [] : [C(key, x, y, en, boy)])]; };
  /** Kesilecek daire */
  const D = (cx: number, cy: number, r: number, fill?: string): El => S("daire", cx - r, cy - r, r * 2, r * 2, { ...KES, fill: fill ? R(fill) : undefined });
  const nokta = (cx: number, cy: number, t = "Del"): El[] => [S("daire", cx - 3.5, cy - 3.5, 7, 7, { fill: INK, stroke: undefined }), S("daire", cx - 8, cy - 8, 16, 16, { stroke: INK, sw: 0.9 }), ...(t ? [T(cx - 30, cy + 10, 60, t, 9, { color: GRI })] : [])];
  const cizgi = (x1: number, y1: number, x2: number, y2: number, o: Partial<PathEl> = KES): El => { const x = Math.min(x1, x2), y = Math.min(y1, y2), w = Math.max(1, Math.abs(x2 - x1)), h = Math.max(1, Math.abs(y2 - y1)); return Y(`M${n(x1 - x)} ${n(y1 - y)}L${n(x2 - x)} ${n(y2 - y)}`, x, y, w, h, o); };
  /** Kart: kesilecek kutu, resim, ad */
  const kart = (key: string, x: number, y: number, w: number, h: number): El[] => [S("dikdortgen", x, y, w, h, { ...KES, fill: "#FFFFFF", r: 0 }), ...(v === "bos" ? [S("dikdortgen", x + 14, y + 12, w - 28, h - 24, { stroke: "#B9B4C2", sw: 1, r: 10 })] : [C(key, x + 14, y + 10, w - 28, h - 40), T(x + 4, y + h - 27, w - 8, AD[key] ?? key, 13, { bold: true })])];
  const sayfa = (set: string, baslik: string, not: string, els: El[], isaret = "kes katla del"): Page => {
    const i = [["kes", "Kes", KES], ["katla", "Katla", KATLA]].filter(([k]) => isaret.includes(k as string)) as [string, string, Partial<PathEl>][], del = isaret.includes("del"), adet = i.length + (del ? 1 : 0), x0 = ORTA - (adet * 84) / 2;
    return { els: [T(40, 24, 515, set.endsWith("?") ? `${set} (${baslik})` : `${set}: ${baslik}`, 16, { bold: true }), T(50, 47, 495, not, 11, { color: "#55526A" }), ...els, ...i.flatMap(([, ad, o], k) => [cizgi(x0 + k * 84, 793, x0 + k * 84 + 30, 793, o), T(x0 + k * 84 + 35, 786.5, 45, ad, 10, { align: "left", color: GRI })]), ...(del ? [...nokta(x0 + i.length * 84 + 20, 793, ""), T(x0 + i.length * 84 + 35, 786.5, 45, "Del", 10, { align: "left", color: GRI })] : []), T(40, 813, 515, "minikfikirler.com  •  Sınıf içi kullanım içindir", 8, { color: "#8A8796" })] };
  };
  return { v, renkli, bos: v === "bos", R, T, S, Y, C, P, D, KES, KATLA, nokta, cizgi, kart, sayfa };
}
type A = ReturnType<typeof arac>;

/** Tabağın içindeki daire: 17 cm, 23 cm'lik kâğıt tabağın düz bölümüne oturur. */
const TR = 241;
const KAR_TANESI = [[-150, -120], [-90, -175], [-30, -205], [45, -185], [110, -160], [165, -95], [-185, -50], [-110, -70], [-45, -120], [20, -130], [80, -95], [140, -30], [-150, 5], [-70, -15], [5, -65], [70, -30], [190, -10], [-200, 20]];

const KITLER: Record<string, (a: A) => Page[]> = {
  "kar-kuresi": (a) => {
    const { R, T, S, Y, P, D, KES, sayfa, bos, renkli } = a, ad = "Kar Küresi", cy = 335, tepe = (h: number, e: number) => { const x = Math.sqrt(TR * TR - h * h); return `M${n(TR - x)} ${TR + h}C${n(TR - x * 0.5)} ${TR + h - e} ${n(TR + x * 0.1)} ${TR + h + e} ${n(TR + x * 0.45)} ${TR + h - e * 0.3}C${n(TR + x * 0.7)} ${TR + h - e} ${n(TR + x * 0.9)} ${TR + h - e * 0.5} ${n(TR + x)} ${TR + h}A${TR} ${TR} 0 0 1 ${n(TR - x)} ${TR + h}Z`; };
    return [
      sayfa(ad, "zemin", bos ? "Kendi kışını kur: çiz, boya, pamuk ya da yırtılmış kâğıt yapıştır." : "Daireyi kesin, kâğıt tabağın ortasına yapıştırın. Kaideyi alttan ekleyin.", [
        ...(bos ? [] : [S("daire", ORTA - TR, cy - TR, TR * 2, TR * 2, { fill: R("#A9D3EC"), stroke: undefined }), Y(tepe(60, 34), ORTA - TR, cy - TR, TR * 2, TR * 2, { fill: R("#DDEEF8"), ...(renkli ? {} : { stroke: CIZGI, sw: 1.4 }) }), Y(tepe(118, 26), ORTA - TR, cy - TR, TR * 2, TR * 2, { fill: "#FFFFFF", ...(renkli ? {} : { stroke: CIZGI, sw: 1.4 }) }), ...KAR_TANESI.map(([x, y], i) => S("daire", ORTA + x - 4 - (i % 3), cy + y - 4 - (i % 3), 8 + (i % 3) * 2, 8 + (i % 3) * 2, { fill: "#FFFFFF", stroke: renkli ? undefined : CIZGI, sw: 1 }))]),
        D(ORTA, cy, TR), Y("M40 0L280 0Q300 0 304 20L320 96Q322 112 306 112L14 112Q-2 112 0 96L16 20Q20 0 40 0Z", ORTA - 160, 622, 320, 112, { ...KES, fill: R("#C94F45") }), S("dikdortgen", ORTA - 118, 652, 236, 50, { fill: "#FFFFFF", stroke: renkli ? undefined : CIZGI, r: 12 }), T(ORTA - 110, 671, 220, "..................................................", 12, { color: GRI }), T(ORTA - 120, 740, 240, "Adını yaz", 9, { color: GRI })], "kes"),
      bos ? sayfa(ad, "şekiller", "Bu şekillerle ne kurabilirsin? Kes, dene, yerini değiştir, sonra yapıştır.", [D(140, 170, 82), D(330, 150, 62), D(470, 140, 44), D(470, 240, 30), S("ucgen", 60, 290, 170, 150, KES), S("ucgen", 255, 290, 130, 120, KES), S("ucgen", 415, 300, 110, 95, KES), S("dikdortgen", 60, 480, 190, 110, { ...KES, r: 0 }), S("dikdortgen", 290, 480, 90, 90, { ...KES, r: 0 }), S("dikdortgen", 415, 480, 36, 130, { ...KES, r: 0 }), S("dikdortgen", 480, 480, 36, 130, { ...KES, r: 0 }), S("yildiz6", 70, 640, 100, 110, KES), S("yarimdaire", 215, 660, 170, 86, KES), S("yildiz", 430, 645, 100, 100, KES)], "kes")
        : sayfa(ad, "parçalar", "Her çocuk istediği üç parçayı seçsin; hepsini kullanmak gerekmez.", [...P("kardan-adam", 160, 195, 200, 225), ...P("cam-agaci", 425, 195, 190, 225), ...P("iglo", 160, 430, 215, 170), ...P("kutup-ayisi", 430, 430, 170, 180), ...P("kizak", 165, 660, 210, 150), ...P("cam-agaci", 345, 670, 95, 120), ...P("eldiven", 485, 665, 100, 130)], "kes")];
  },
  "mevsim-carki": (a) => {
    const { R, T, S, C, D, nokta, kart, sayfa, bos, renkli, KES } = a, ad = "Dört Mevsim Çarkı", cy = 400, d = 134, r = 88;
    return [
      sayfa(ad, "alttaki çark", bos ? "Her daireye bir mevsim çiz. Çizerken sayfayı çevir, resimler hep dik dursun." : "Daireyi kesin. Öndeki çarkı üstüne koyup ortadan çatal pinle tutturun.", [
        S("daire", ORTA - TR, cy - TR, TR * 2, TR * 2, { fill: R("#FFF6E2"), stroke: undefined }), ...MEVSIM.flatMap(([, m, k], i) => { const [x, y] = uc(ORTA, cy, d, i * 90), [tx, ty] = uc(ORTA, cy, d - r + 32, i * 90); return [...(bos ? [] : [C(k, x - r, y - r, r * 2, r * 2, { maske: "daire", doldur: true, rot: i * 90 })]), S("daire", x - r, y - r, r * 2, r * 2, { stroke: CIZGI, sw: 1.6 }), T(tx - 60, ty - 10, 120, m, 15, { bold: true, rot: i * 90, kontur: "#FFFFFF" })]; }), D(ORTA, cy, TR), ...nokta(ORTA, cy, "")], "kes del"),
      sayfa(ad, "öndeki çark", "Dış daireyi ve yukarıdaki pencereyi kesip çıkarın, ortasını delin.", [
        S("daire", ORTA - TR, cy - TR, TR * 2, TR * 2, { fill: R("#FFD98A"), stroke: undefined }), S("daire", ORTA - r + 4, cy - d - r + 4, r * 2 - 8, r * 2 - 8, { ...KES, fill: "#FFFFFF" }), T(ORTA - 60, cy - d - 8, 120, "Kes, çıkar", 12, { color: GRI }),
        ...(bos ? [T(ORTA - 150, cy + 70, 300, "............................... mevsim çarkı", 13, { color: GRI })] : [T(ORTA - 170, cy + 42, 340, "Mevsim Çarkım", 32, { bold: true, color: renkli ? "#8A4B12" : INK }), T(ORTA - 150, cy + 84, 300, "Şimdi hangi mevsimdeyiz?", 15), C("cicek", 105, cy - 62, 74, 92), C("gunes", 412, cy - 66, 84, 84), C("yaprak", 172, cy + 118, 72, 90), C("kar", 352, cy + 118, 82, 90)]), D(ORTA, cy, TR), ...nokta(ORTA, cy, "")], "kes del"),
      sayfa(ad, "eşleştirme kartları", bos ? "Her mevsime üç şey çiz, arkadaşın doğru mevsimi çevirsin." : "Kart çekin, çarkı o mevsime çevirin. Birden çok mevsime uyan kartı birlikte konuşun.", ["cicek", "kelebek", "semsiye", "gunes", "karpuz", "top", "yaprak", "mantar", "sincap", "kar", "eldiven", "kardan-adam"].flatMap((k, i) => kart(k, 50 + (i % 3) * 165, 80 + Math.floor(i / 3) * 170, 165, 170)), "kes")];
  },
  "on-iki-ay": (a) => {
    const { R, T, S, Y, C, D, P, KES, sayfa, bos } = a, ad = "On İki Ay", cy = 340;
    return [...[0, 4, 8].map((b) => sayfa(ad, `${AYLAR[b]} – ${AYLAR[b + 3]}`, bos ? "Bu ayda neler olur? Her ayın resmini çocuklar çizsin." : "Kartları kesip ipe dizin. Aynı ağaç her ay nasıl değişmiş, birlikte bakın.", [0, 1, 2, 3].flatMap((i) => {
      const ay = b + i, x = 42 + (i % 2) * 256, y = 72 + Math.floor(i / 2) * 356, m = MEVSIM[ayMevsimi(ay)];
      return [S("dikdortgen", x, y, 255, 355, { ...KES, fill: R(m[3]), r: 0 }), ...(bos ? [S("dikdortgen", x + 14, y + 40, 227, 227, { fill: "#FFFFFF", r: 10 })] : [C(`ay-${ay + 1}`, x + 14, y + 40, 227, 227, { maske: "yuvarlak", doldur: true }), S("dikdortgen", x + 14, y + 40, 227, 227, { sw: 1, r: 27 })]), S("daire", x + 120, y + 14, 15, 15, { fill: "#FFFFFF", sw: 1 }), T(x + 8, y + 278, 239, AYLAR[ay], 32, { bold: true }), T(x + 8, y + 322, 239, `${ay + 1}. ay  •  ${m[1]}`, 13, { color: "#55526A" })];
    }), "kes del")),
    sayfa(ad, "yıl çemberi", "Çemberi mukavvaya yapıştırın. Minik'i kesip ayın üstüne koyun; her ay bir adım ilerlesin.", [
      ...AYLAR.flatMap((ay, i) => { const o = i * 30, [x, y] = uc(ORTA, cy, 194, o); return [Y(dilim(TR, TR, 148, TR, o - 15, o + 15), ORTA - TR, cy - TR, TR * 2, TR * 2, { fill: R(MEVSIM[ayMevsimi(i)][3]), stroke: CIZGI, sw: 1.2 }), T(x - 50, y - 9, 100, ay, 15, { bold: true, rot: o > 90 && o < 270 ? o - 180 : o })]; }),
      ...MEVSIM.flatMap(([, m, k], i) => { const [x, y] = uc(ORTA, cy, 82, 45 + i * 90 + 15); return [...(bos ? [] : [C(k, x - 46, y - 46, 92, 92, { maske: "daire", doldur: true })]), S("daire", x - 46, y - 46, 92, 92, { sw: 1.2 }), T(x - 46, y + 28, 92, m, 11, { bold: true, kontur: "#FFFFFF" })]; }), D(ORTA, cy, TR),
      S("dikdortgen", 60, 620, 96, 150, { ...KES, r: 0 }), C("minik-goster", 66, 628, 84, 112), T(60, 748, 96, "Bugün buradayız", 9.5, { bold: true }), S("dikdortgen", 180, 620, 96, 150, { ...KES, r: 0 }), T(180, 740, 96, "Doğum günü", 9.5, { bold: true }), ...(bos ? [] : [C("pasta", 190, 636, 76, 92)]), ...P("kar", 335, 690, 80, 100), ...P("cicek", 420, 690, 80, 105), ...P("yaprak", 500, 690, 76, 100)], "kes")];
  },
  "bes-duyu": (a) => {
    const { T, S, Y, C, KES, kart, sayfa, bos, R, renkli } = a, ad = "Beş Duyu";
    return [...DUYULAR.map(([k, b, m]) => { const o = oranOf(k), w = Math.min(430, 500 * o); return sayfa(ad, b.toLocaleLowerCase("tr"), bos ? `Şeklin içini dokularla doldurun. Deneyin: ${m}.` : `${renkli ? "Kesin" : "Boyayın, kesin"}; çevresine o duyuyla keşfettiklerinizi yapıştırın.`, [T(40, 84, 515, b, 40, { bold: true }), Y(kesimYolu(k, w), ORTA - w / 2, 400 - w / o / 2, w, w / o, { ...KES, fill: "#FFFFFF" }), ...(bos ? [] : [C(k, ORTA - w / 2, 400 - w / o / 2, w, w / o)]), T(60, 706, 475, "En çok ................................................................ hoşuma gitti.", 15)], "kes"); }),
      sayfa(ad, "duyu çemberleri", "Kartları çemberlere dağıtın. Bir kart iki çembere de uyabilir: “Neden böyle düşündün?” diye sorun.", DUYULAR.flatMap(([k, b], i) => { const x = [160, 435, ORTA, 160, 435][i], y = [200, 200, 422, 644, 644][i], o = oranOf(k), w = Math.min(64, 56 * o); return [S("daire", x - 124, y - 118, 248, 236, { fill: R(["#DCEBF7", "#FDE9C9", "#E3F0DB", "#F9DFE3", "#E8E0F3"][i]), sw: 2 }), C(k, x - w / 2, y - 106, w, w / o), T(x - 90, y - 44, 180, b, 17, { bold: true })]; }), ""),
      sayfa(ad, "keşif kartları", bos ? "Sınıfta duyularınızla keşfettiklerinizi çizin." : "Kartları kesin. Yanına gerçek nesneler de koyun: çan, limon, sünger, baharat torbası.", ["gokkusagi", "yildiz", "kelebek", "davul", "zil", "kus", "cicek", "sabun", "portakal", "eldiven", "havlu", "blok", "elma", "pasta", "cilek"].flatMap((k, i) => kart(k, 50 + (i % 3) * 165, 78 + Math.floor(i / 3) * 139, 165, 139)), "kes")];
  },
  "sallanan-penguen": (a) => {
    const { T, S, Y, D, KES, KATLA, cizgi, sayfa, bos, R, renkli } = a, ad = "Sallanan Penguen", koyu = R("#34466B"), kir = "#E5564E", cy = 330, k = { stroke: CIZGI, sw: 1.4 };
    const yuz = (x: number, y: number, r: number): El[] => [D(x, y, r, "#34466B"), ...(bos ? [] : [Y([["M", 0.7, 0.18], ["C", 0.82, 0, 1.4, 0, 1.4, 0.58], ["C", 1.4, 1.02, 1.06, 1.28, 0.7, 1.28], ["C", 0.34, 1.28, 0, 1.02, 0, 0.58], ["C", 0, 0, 0.58, 0, 0.7, 0.18]].map(([c, ...q]) => c + q.map((z) => n((z as number) * r)).join(" ")).join("") + "Z", x - r * 0.7, y - r * 0.58, r * 1.4, r * 1.28, { fill: "#FFFFFF", ...(renkli ? {} : { stroke: CIZGI, sw: 1.4 }) }), ...[-1, 1].flatMap((q) => [S("daire", x + q * r * 0.3 - 8, y - r * 0.12, 16, 19, { fill: INK, stroke: undefined }), S("daire", x + q * r * 0.3 - 3.5, y - r * 0.09, 6, 7, { fill: "#FFFFFF", stroke: undefined }), S("daire", x + q * r * 0.45 - 9, y + r * 0.22, 18, 12, { fill: R("#F6A8A0"), stroke: renkli ? undefined : CIZGI, sw: 1 })]), Y("M0 0Q17 -7 34 0Q28 20 17 24Q6 20 0 0Z", x - 17, y + r * 0.14, 34, 24, { ...k, fill: R("#F5A33B") })])];
    return [
      sayfa(ad, "gövde", "Daireyi kesin, düz çizgiden ikiye katlayın. Yuvarlak kenar altta kalınca penguen sallanır.", [
        S("daire", ORTA - TR, cy - TR, TR * 2, TR * 2, { fill: koyu, stroke: undefined }), ...(bos ? [] : [Y(`M0 0L320 0A160 172 0 0 1 0 0Z`, ORTA - 160, cy, 320, 172, { ...k, fill: "#FFFFFF", ...(renkli ? { stroke: undefined } : {}) }), ...[-1, 0, 1].flatMap((q) => [0, 1].map((s) => S("daire", ORTA + q * 62 - 7 + s * 16, cy + 44 + s * 46, 14, 14, { fill: R("#DCE8F4"), stroke: renkli ? undefined : CIZGI, sw: 1 })))]), cizgi(ORTA - TR, cy, ORTA + TR, cy, { ...KATLA, ...(renkli ? { stroke: "#FFFFFF" } : {}) }), T(ORTA - 100, cy - 26, 200, "Buradan katla", 11, { color: renkli ? "#FFFFFF" : GRI }), D(ORTA, cy, TR),
        ...[190, 405].map((x) => Y("M10 60Q-6 60 4 40Q18 6 46 0Q76 6 88 40Q98 60 82 60Q70 66 62 58Q46 68 30 58Q22 66 10 60Z", x - 46, 610, 92, 66, { ...KES, fill: R("#F5A33B") })), T(40, 690, 515, "Ayaklar", 10, { color: GRI })], "kes katla"),
      sayfa(ad, "baş, kanatlar ve atkı", bos ? "Yüzünü, desenlerini ve giysisini sen tasarla." : "Parçaları kesin. Atkı ve bereyi çocuk kendi seçsin ya da yenisini tasarlasın.", [
        ...yuz(170, 210, 112), ...[330, 455].map((x) => Y("M40 0Q84 40 84 120Q82 190 44 206Q4 190 0 120Q0 40 40 0Z", x, 100, 84, 206, { ...KES, fill: koyu })), T(330, 316, 210, "Kanatlar", 10, { color: GRI }),
        Y("M0 22Q130 60 260 22L272 62Q130 104 -10 62Z", 60, 375, 260, 90, { ...KES, fill: R(kir) }), Y("M0 0L58 0L64 128L48 120L36 130L22 120L8 130Z", 345, 372, 64, 130, { ...KES, fill: R(kir) }), ...(bos ? [] : [0, 1, 2].map((q) => S("dikdortgen", 347 + q * 1.5, 392 + q * 32, 58, 12, { fill: R("#FFE3A8"), stroke: renkli ? undefined : CIZGI, sw: 1, r: 0 }))), T(60, 480, 260, "Atkı", 10, { color: GRI }),
        Y("M14 96Q14 0 110 0Q206 0 206 96L220 96Q228 96 228 106L228 128Q228 138 218 138L2 138Q-8 138 -8 128L-8 106Q-8 96 2 96Z", 70, 560, 220, 138, { ...KES, fill: R("#4CA65A") }), D(180, 540, 24, "#FFE3A8"), T(70, 712, 220, "Bere ve ponpon", 10, { color: GRI }),
        S("dikdortgen", 335, 540, 200, 200, { ...KES, r: 0 }), T(345, 632, 180, "Buraya kendi aksesuarını çiz", 10, { color: GRI })], "kes")];
  },
  "duygu-penceresi": (a) => {
    const { T, S, C, KES, cizgi, sayfa, bos, R, renkli } = a, ad = "Duygu Penceresi";
    return [
      sayfa(ad, "çerçeve", "Çerçeveyi kesin, iki kesik çizgiyi maket bıçağıyla siz açın. Şerit alttan öne çıkar, üstten arkaya geçer.", [
        S("dikdortgen", 80, 76, 435, 690, { ...KES, fill: R("#CFE6F5"), r: 24 }), T(90, 106, 415, bos ? "................................................" : "Bugün nasılım?", bos ? 18 : 38, { bold: true, color: renkli ? "#27507A" : INK }), ...(bos ? [] : [C("gunes", 100, 170, 84, 84), C("bulut", 400, 180, 98, 64), C("yagmur", 96, 420, 82, 92), C("gokkusagi", 392, 430, 110, 80)]),
        S("dikdortgen", ORTA - 100, 244, 200, 190, { fill: "#FFFFFF", stroke: CIZGI, sw: 3, r: 16 }), cizgi(ORTA - 80, 280, ORTA + 80, 280), cizgi(ORTA - 80, 398, ORTA + 80, 398), T(ORTA - 90, 260, 180, "Üstten arkaya", 9, { color: GRI }), T(ORTA - 90, 332, 180, "Yüz burada görünecek", 10, { color: GRI }), T(ORTA - 90, 408, 180, "Şeridi buradan öne çıkar", 9, { color: GRI }),
        S("dikdortgen", 116, 546, 363, 184, { fill: "#FFFFFF", stroke: renkli ? undefined : CIZGI, r: 18 }), T(130, 562, 335, "Böyle hissediyorum, çünkü...", 17, { bold: true }), ...[0, 1, 2].map((i) => cizgi(140, 626 + i * 36, 455, 626 + i * 36, { stroke: "#B9B4C2", sw: 1 }))], "kes"),
      sayfa(ad, "duygu şeritleri", "Şeritleri dış çizgisinden kesin. İkinci şeride çocuk kendi yüzlerini çizsin.", [0, 1].flatMap((s) => { const x = 110 + s * 225; return [S("dikdortgen", x, 76, 150, 696, { ...KES, fill: "#FFFFFF", r: 0 }), ...DUYGULAR.flatMap((k, i) => [...(s || bos ? [S("daire", x + 32, 86 + i * 115, 86, 86, { stroke: "#8A8796" })] : [C(k, x + 30, 87 + i * 115, 90, 87)]), T(x + 5, 175 + i * 115, 140, s || bos ? "........................" : AD[k], s || bos ? 11 : 14, { bold: true }), ...(i ? [cizgi(x, 80 + i * 115, x + 150, 80 + i * 115, { stroke: "#D8D3DE", sw: 0.8 })] : [])])]; }), "kes")];
  },
  "tirtil-kitabi": (a) => {
    const { T, S, Y, C, KES, KATLA, cizgi, sayfa, bos, R, renkli } = a, ad = "Tırtıldan Kelebeğe", G = 165, B = 300, metin = ["", "Tırtıl yaprak yedi.", "Koza ördü.", "Kozadan çıktı.", "Kelebek uçtu!", "Benim kelebeğim"], w = 500, o = oranOf("kelebek");
    return [
      sayfa(ad, "katlanan kitap", bos ? "Hikâyeyi çocuk çizsin, siz onun sözlerini altına yazın." : "İki şeridi kesin, uçtan yapıştırın, düz çizgilerden bir öne bir arkaya katlayın.", [0, 1].flatMap((s) => { const y = 90 + s * 338; return [S("dikdortgen", 38, y, G * 3 + (s ? 0 : 22), B, { ...KES, fill: "#FFFFFF", r: 0 }), ...(s ? [] : [S("dikdortgen", 38 + G * 3, y, 22, B, { fill: R("#E9E4EE"), stroke: undefined, r: 0 }), T(38 + G * 3 + 11 - 60, y + B / 2 - 7, 120, "Yapıştır", 9, { rot: 90, color: GRI })]), ...[1, 2, ...(s ? [] : [3])].map((i) => cizgi(38 + G * i, y, 38 + G * i, y + B, KATLA)), ...[0, 1, 2].flatMap((i) => { const no = s * 3 + i, x = 38 + i * G; return no === 0 ? [S("dikdortgen", x + 8, y + 8, G - 16, B - 16, { fill: R("#D8ECC9"), stroke: renkli ? undefined : CIZGI, r: 14 }), T(x + 12, y + 34, G - 24, "Tırtıldan Kelebeğe", 23, { bold: true }), ...(bos ? [] : [C("kelebek", x + 28, y + 122, G - 56, 100)]), T(x + 12, y + 262, G - 24, "Yazan ve çizen:", 10, { color: GRI }), T(x + 12, y + 284, G - 24, "......................", 12)]
        : [...(no === 5 || bos ? [S("dikdortgen", x + 9, y + 40, G - 18, G - 18, { stroke: "#8A8796", r: 14 })] : [C(`s12-${no}`, x + 9, y + 40, G - 18, G - 18, { maske: "yuvarlak", doldur: true })]), T(x + 10, y + 14, G - 20, String(no), 14, { bold: true, color: GRI }), T(x + 8, y + 214, G - 16, bos ? "..........................\n.........................." : metin[no], bos ? 12 : 17, { bold: !bos })]; })]; }), "kes katla"),
      sayfa(ad, "simetri kelebeği", bos ? "Kesin, ortadan katlayın. Bir kanada boya damlatıp kapatın, bastırın, açın: iki kanat aynı oldu mu?" : renkli ? "Kesin, ortadan katlayıp kanat çırptırın. Boya baskısı için boş kelebeği “Kendi tasarımım”dan yazdırın." : "Kesin, ortadan katlayın. İki kanadın aynı yerlerini aynı renge boyayabilir misiniz?", [Y(kesimYolu("kelebek", w), ORTA - w / 2, 250, w, w / o, { ...KES, fill: "#FFFFFF" }), ...(bos ? [] : [C("kelebek", ORTA - w / 2, 250, w, w / o)]), cizgi(ORTA, 232, ORTA, 262 + w / o, KATLA), T(60, 676, 475, "Bu kelebek benziyor: ................................................................", 13)], "kes katla")];
  },
  "orman-taclari": (a) => {
    const { T, S, P, KES, sayfa, bos, R, renkli } = a, ad = "Hayvan Taçları";
    return TACLAR.map(([k, isim, c]) => sayfa(ad, isim.toLocaleLowerCase("tr"), bos ? "Bu hangi hayvan olsun? Yüzünü, desenini, rengini çocuk belirlesin." : "Yüzü ve iki şeridi kesin. Şeritleri çocuğun başına göre birleştirin, yüzü öne yapıştırın.", [...P(k, ORTA, 330, 440, 460), ...[0, 1].flatMap((i) => [S("dikdortgen", 40, 610 + i * 78, 515, 66, { ...KES, fill: R(c), r: 0 }), T(505, 610 + i * 78 + 27, 44, "yapıştır", 8.5, { color: renkli && k !== "tavsan-yuz" ? "#FFFFFF" : GRI })])], "kes"));
  },
  "yagmur-bulutu": (a) => {
    const { T, S, Y, D, KES, nokta, cizgi, sayfa, bos, R, renkli } = a, ad = "Yağmur Bulutu", k = { stroke: CIZGI, sw: 1.4 };
    return [
      sayfa(ad, "bulut", "Bulutu kesin, alt kenarına yedi delik açın. Damla ve şeritleri iple buradan asın.", [
        S("bulut", 48, 130, 500, 330, { ...KES, fill: R("#E6F1F9") }), ...(bos ? [T(180, 300, 240, "Bulutun yüzü nasıl olsun?", 12, { color: GRI })] : [...[-1, 1].flatMap((q) => [S("daire", ORTA + q * 58 - 11, 300, 22, 26, { fill: INK, stroke: undefined }), S("daire", ORTA + q * 58 - 4, 304, 8, 9, { fill: "#FFFFFF", stroke: undefined }), S("daire", ORTA + q * 98 - 19, 332, 38, 22, { fill: R("#F9B9B4"), stroke: renkli ? undefined : CIZGI, sw: 1 })]), Y("M0 0Q30 32 60 0", ORTA - 30, 334, 60, 20, { stroke: INK, sw: 3.4 })]),
        ...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => nokta(132 + i * 55.5, 426, "")), ...nokta(ORTA, 216, ""), T(ORTA - 80, 228, 160, "Asma ipi", 9, { color: GRI }),
        ...[150, 300, 450].map((x, i) => D(x, 600, [44, 58, 44][i])), T(60, 680, 475, "Bu dairelere pamuk yapıştırıp bulutun üstüne kabartma yapabilirsiniz.", 11, { color: GRI })], "kes del"),
      sayfa(ad, "damlalar", bos ? "Her damlaya bir iyi dilek ya da bir çizim." : "Damlaları kesin. Ön ve arka için iki tane yapıştırın ya da arkasına adını yazın.", Array.from({ length: 9 }, (_, i) => { const x = 70 + (i % 3) * 165, y = 80 + Math.floor(i / 3) * 232; return [S("damla", x, y, 132, 208, { ...KES, fill: R(["#8CC7EA", "#5FA9DC", "#B7DDF3"][i % 3]) }), ...(bos ? [] : [Y("M4 40Q-4 18 12 0", x + 30, y + 130, 14, 42, { stroke: renkli ? "#FFFFFF" : CIZGI, sw: renkli ? 5 : 1.6 })]), S("daire", x + 63, y + 22, 6, 6, { ...k, sw: 1 })]; }).flat(), "kes"),
      sayfa(ad, "gökkuşağı şeritleri", bos ? "Şeritleri kendi örüntünle boya: hangi renkten sonra hangisi gelsin?" : "Yedi şeridi kesin, uçlarını kaleme sarıp kıvırın.", GOKKUSAGI.flatMap(([r, c], i) => [S("dikdortgen", 59 + i * 68, 76, 68, 696, { ...KES, fill: R(c), r: 0 }), ...(bos ? [cizgi(59 + i * 68 + 34, 100, 59 + i * 68 + 34, 750, { stroke: "#E4DFE9", sw: 0.8 })] : [T(59 + i * 68, 90, 68, r, 11.5, { bold: true, color: renkli && i !== 2 ? "#FFFFFF" : INK })])]), "kes")];
  },
  "aslanin-yelesi": (a) => {
    const { T, S, Y, C, D, KES, cizgi, sayfa, bos, R, renkli } = a, ad = "Aslanın Yelesi", cy = 370, ic = 142;
    const serit = (y: number, tur: "duz" | "dalga" | "zikzak"): El => Y(tur === "duz" ? "M0 0L515 0" : Array.from({ length: 13 }, (_, i) => { const x = i * 39.6; return tur === "dalga" ? `${i ? "" : "M0 0"}Q${n(x + 9.9)} -14 ${n(x + 19.8)} 0Q${n(x + 29.7)} 14 ${n(x + 39.62)} 0` : `${i ? "" : "M0 0"}L${n(x + 9.9)} -12L${n(x + 29.7)} 12L${n(x + 39.62)} 0`; }).join(""), 40, y, 515, 1, KES);
    return [
      sayfa(ad, "yüz ve yele", "Dış daireyi kesin. Kesik çizgilerden yüze kadar makas vurun; saçakları kaleme sarıp kıvırın.", [
        S("daire", ORTA - TR, cy - TR, TR * 2, TR * 2, { fill: R("#E98A32"), stroke: undefined }), ...Array.from({ length: 28 }, (_, i) => { const p = uc(ORTA, cy, ic + 8, i * (360 / 28)), q = uc(ORTA, cy, TR, i * (360 / 28)); return cizgi(p[0], p[1], q[0], q[1], KES); }), S("daire", ORTA - ic, cy - ic, ic * 2, ic * 2, { fill: R("#F7C35F"), stroke: renkli ? undefined : CIZGI }), ...(bos ? [T(ORTA - 90, cy - 8, 180, "Bu kimin yüzü?", 13, { color: GRI })] : [C("aslan-yuz", ORTA - 137, cy - 112, 274, 219)]), D(ORTA, cy, TR), T(60, 640, 475, "36-48 ay: düz kesikler   •   48-60 ay: saçakları kıvırma   •   60-72 ay: sonraki sayfadaki şeritler", 10.5, { color: GRI }), T(60, 690, 475, "Aslanım bugün ................................................ hissediyor.", 15)], "kes"),
      sayfa(ad, "makas yolları", "Kolaydan zora: düz, dalgalı, zikzak. Kestiğiniz şeritleri yelenin arkasına yapıştırın.", [
        ...(renkli ? [S("dikdortgen", 40, 86, 515, 220, { fill: "#F7C35F", stroke: undefined, r: 0 }), S("dikdortgen", 40, 306, 515, 220, { fill: "#EFA142", stroke: undefined, r: 0 }), S("dikdortgen", 40, 526, 515, 220, { fill: "#D9762A", stroke: undefined, r: 0 })] : []), S("dikdortgen", 40, 86, 515, 660, { ...KES, r: 0 }), ...[130, 174, 218, 262, 306].map((y) => serit(y, "duz")), ...[350, 394, 438, 482, 526].map((y) => serit(y, "dalga")), ...[570, 614, 658, 702].map((y) => serit(y, "zikzak"))], "kes")];
  },
  "acilan-ev": (a) => {
    const { T, S, Y, C, KES, KATLA, cizgi, sayfa, bos, R, renkli } = a, ad = "Kim Var İçeride?", dis = "M257 0L515 200L455 200L455 670L60 670L60 200L0 200Z";
    return [
      sayfa(ad, "evin önü", "Kapı ve pencereleri üç kenarından kesin, düz kenardan dışarı açın. Dış çizgiyi en son kesin.", [
        Y("M257 0L515 200L0 200Z", 40, 82, 515, 200, { fill: R("#D9624F"), stroke: CIZGI, sw: 1.4 }), S("dikdortgen", 100, 282, 395, 470, { fill: R("#FFE9BF"), r: 0 }), ...(bos ? [] : [C("cicek", 104, 652, 62, 96), C("cicek", 430, 652, 62, 96)]),
        ...EV.flatMap(([x, y, w, h], i) => { const kapi = i === 4, c = R(kapi ? "#5B8DB8" : i ? "#A8CF8E" : "#F6C445"); return [S("dikdortgen", x, y, w, h, { fill: c, stroke: undefined, r: 0 }), ...(bos ? [] : kapi ? [S("dikdortgen", x + 16, y + 16, w - 32, 60, { fill: R("#CFE6F5"), sw: 1.2, r: 8 }), S("daire", x + w - 20, y + 98, 11, 11, { fill: R("#F6C445"), sw: 1.2 })] : [S("dikdortgen", x + 12, y + 12, w / 2 - 17, h - 24, { fill: R("#FFFFFF"), sw: 1.2, r: 5 }), S("dikdortgen", x + w / 2 + 5, y + 12, w / 2 - 17, h - 24, { fill: R("#FFFFFF"), sw: 1.2, r: 5 })]), cizgi(x, y, x + w, y), cizgi(x + w, y, x + w, y + h), ...(kapi && y + h > 700 ? [cizgi(x, y + h, x + w, y + h)] : [cizgi(x, y + h, x + w, y + h)]), cizgi(x, y, x, y + h, { ...KATLA, stroke: renkli ? "#FFFFFF" : GRI, sw: 2 })]; }),
        Y(dis, 40, 82, 515, 670, KES)], "kes katla"),
      sayfa(ad, "evin içi", bos ? "Kapıların arkasında kim olsun? Aileni, arkadaşlarını ya da hayal kahramanını çiz." : "Evin önünü bu sayfanın üstüne, yalnızca kenarlarından yapıştırın. Pencereler açık kalsın.", [
        ...EV.flatMap(([x, y, w, h, k]) => [S("dikdortgen", x - 6, y - 6, w + 12, h + 12, { fill: R("#FFF6E2"), stroke: "#B9B4C2", sw: 1, r: 8 }), ...(bos ? [T(x, y + h / 2 - 12, w, "?", 22, { color: "#B9B4C2", bold: true })] : [C(k, x + 4, y + 4, w - 8, h - 8)])]), Y(dis, 40, 82, 515, 670, KES)], "kes")];
  },
  "ruzgar-gulu": (a) => {
    const { T, S, C, KES, nokta, cizgi, sayfa, bos, R, renkli, Y } = a, ad = "Rüzgâr Gülü";
    const kare = (x: number, y: number, s: number, c: readonly string[], desen: ShapeKind): El[] => { const o = [x + s / 2, y + s / 2], g = s * 0.09, q = s * 0.11;
      return [...[[0, 0, s, 0], [s, 0, s, s], [s, s, 0, s], [0, s, 0, 0]].map(([x1, y1, x2, y2], i) => Y(`M${x1} ${y1}L${x2} ${y2}L${s / 2} ${s / 2}Z`, x, y, s, s, { fill: R(c[i]), stroke: bos ? undefined : CIZGI, sw: 0.8 })), ...(bos ? [] : [[0.5, 0.13], [0.34, 0.17], [0.66, 0.17], [0.5, 0.29], [0.87, 0.5], [0.83, 0.34], [0.83, 0.66], [0.71, 0.5], [0.5, 0.87], [0.34, 0.83], [0.66, 0.83], [0.5, 0.71], [0.13, 0.5], [0.17, 0.34], [0.17, 0.66], [0.29, 0.5]].map(([px, py]) => S(desen, x + px * s - s * 0.032, y + py * s - s * 0.032, s * 0.064, s * 0.064, { fill: "#FFFFFF", stroke: renkli ? undefined : CIZGI, sw: 1 }))),
        ...[[0, 0], [1, 0], [1, 1], [0, 1]].map(([a1, b1]) => cizgi(x + a1 * s, y + b1 * s, o[0] + (a1 ? g : -g), o[1] + (b1 ? g : -g), KES)), S("dikdortgen", x, y, s, s, { ...KES, r: 0 }), ...nokta(o[0], o[1], ""), ...[[q * 1.9, q * 0.75], [s - q * 0.75, q * 1.9], [s - q * 1.9, s - q * 0.75], [q * 0.75, s - q * 1.9]].flatMap(([a1, b1]) => nokta(x + a1, y + b1, ""))]; };
    return [
      sayfa(ad, "büyük boy", bos ? "İki yüzünü de çocuk süslesin. Dönünce renkler nasıl karışacak, tahmin edin." : "Kareyi kesin, köşelerden ortaya doğru kesin. Noktalı dört ucu ortaya getirip pinle tutturun.", [...kare(67, 86, 460, ["#E5564E", "#F6C445", "#4F9BD0", "#69B26B"], "daire"), T(60, 566, 475, "Pini pipete ya da silgili kalemin arkasına takın; ucunu mutlaka bantla kapatın.", 11, { color: GRI }), ...(bos ? [] : [C("ruzgar", 90, 610, 130, 110), C("bulut", 380, 620, 130, 90)]), T(150, 730, 295, "Rüzgâr gülüm .................... rüzgârda döndü.", 12)], "kes del"),
      sayfa(ad, "iki küçük boy", "Aynı kalıbın küçüğü daha mı hızlı döner? Tahmin edin, deneyin.", [...kare(148, 80, 300, ["#8656B0", "#F28FB0", "#8656B0", "#F28FB0"], "yildiz"), ...kare(188, 430, 220, ["#F28B36", "#4CA65A", "#F28B36", "#4CA65A"], "kalp"), T(60, 680, 475, "Tahminim: ........................................     Denedim: ........................................", 12)], "kes del")];
  },
};
export const ATOLYE_KODLARI = Object.keys(KITLER);
export const atolyeVar = (k: string) => Object.hasOwn(KITLER, k);
export const atolyeSahnesi = (k: string, v: Surum = "renkli"): Scene => ({ w: W, h: H, pages: KITLER[k](arac(v)) });
