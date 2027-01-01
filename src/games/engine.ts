import { ART, SAYFA_DISI, artsIn, type ArtMode } from "@/scene/art";
import type { ShapeKind } from "@/scene/types";
import { derange, shuffle } from "@/scene/sheets";
import { canliTurlar, type CanliRound } from "./canli";
import { kesifTurlar, type KesifRound } from "./kesif";
import { ingilizceTurlar, ingSozler, type IngRound } from "./ingilizce";
import { SAHNE, YAPBOZ } from "./varlik";
export type Dir = "yukari" | "asagi" | "sag" | "sol";
/** Bir oyun görseli. Tek bir tür alan dolu olur; label her zaman ekran okuyucu ve yedek metindir. */
export type Pic = {
  label: string; art?: string; /** Yayında ise art yerine gösterilecek sahne */ foto?: string; mode?: ArtMode; tint?: string; shape?: ShapeKind; fill?: string; img?: string; text?: string;
  crop?: number; hole?: number; scale?: number; rot?: number; flip?: boolean; many?: { art: string; n: number };
  /** Uzunluk karşılaştırma çubuğu (0-1) ve neye benzediği */ bar?: number; cins?: Cins; yer?: { base: "masa" | "kutu"; at: Partial<Record<Yer, string>> }; /** Resmin sol (0) veya sağ (1) yarısı */ yari?: 0 | 1; /** Yakından bakış: [x, y, kenar] */ yakin?: [number, number, number]; sahne?: Sahne; yol?: { n: number; start: [number, number]; steps: Dir[]; cells: { art: string; x: number; y: number }[] };
};
export type Cins = "kalem" | "kurdele" | "solucan";
/** Küçük resim sahnesi: ızgara, terazi, sıra ve konum çizimleri bununla kurulur. */
export type SahneItem = { art?: string; shape?: ShapeKind; fill?: string; tint?: string; text?: string; flip?: boolean; x: number; y: number; s: number };
export type Sahne = { w: number; h: number; items: SahneItem[]; cizgi?: { d: string; fill?: string; stroke?: string; sw?: number; dash?: number }[] };
export type Yer = "ustunde" | "altinda" | "yaninda" | "icinde";
/** snd: öğretmenin eklediği ses dosyasının yolu · sozler: tur içinde söylenebilecek öteki sözler (önceden indirilir) */
export type Round = { snd?: string; sozler?: string[] } & (
  | CanliRound
  | KesifRound
  | IngRound
  | { t: "sec"; ask: string; say: string; show?: Pic[]; gap?: number; opts: Pic[]; ok: number[]; cols?: number; hidden?: boolean; why?: string; /** Varsa yönergeden önce çalınacak gerçek ses */ efekt?: string }
  | { t: "esle"; ask: string; left: Pic[]; right: Pic[]; key: number[] }
  | { t: "hafiza"; ask: string; cards: { p: Pic; k: string }[] }
  | { t: "grupla"; ask: string; bins: { name: string; pic?: Pic }[]; items: { pic: Pic; bin: number }[] }
  | { t: "sirala"; ask: string; steps: Pic[]; order: number[]; tell?: boolean; ek?: Pic[] }
  | { t: "topla"; ask: string; items: { pic: Pic; k: string }[]; want: { k: string; n: number }[]; count: boolean }
  | { t: "sohbet"; ask: string; show?: Pic; opts: Pic[]; sor: string[] }
  | { t: "balon"; ask: string; balonlar: { renk: string; pic?: Pic; ad: string; ok: boolean }[] }
  | { t: "yapboz"; ask: string; foto: string; yedek: string; ad: string; c: number; r: number; golge: number }
  /** yol: 160×84 alanda sık aralıklı noktalar; pay: parmağın yoldan ne kadar uzaklaşabileceği */
  | { t: "iz"; ask: string; kim: string; hedef: string; yol: [number, number][]; pay: number }
  | { t: "zil"; ask: string; dizi: number[]; n: number });
/** 102×92 kutuda nesnenin yeri (sol, üst); nesne 30 birimdir. */
export const PLACE: Record<"masa" | "kutu", Partial<Record<Yer, [number, number]>>> = { masa: { ustunde: [20, 18], altinda: [20, 57], yaninda: [69, 59] }, kutu: { icinde: [20, 28], ustunde: [20, 15], yaninda: [67, 59] } };
/** Yol çizme oyunu: [kim, nereye, yönerge] */
const GIDIS: [string, string, string][] = [["tavsan", "havuc", "Tavşanı havucuna götürelim"], ["ari", "cicek", "Arıyı çiçeğe ulaştıralım"], ["araba", "ev", "Arabayı eve götürelim"], ["kopek", "top", "Köpeği topuna ulaştıralım"], ["roket", "ay", "Roketi Ay'a uçuralım"], ["balik", "gemi", "Balığı geminin yanına götürelim"], ["kelebek", "cicek", "Kelebeği çiçeğe ulaştıralım"], ["otobus", "agac", "Otobüsü ağacın yanına götürelim"],
  ["sincap", "agac", "Sincabı ağacına ulaştıralım"], ["maymun", "muz", "Maymunu muzuna götürelim"], ["ugurbocegi", "yaprak", "Uğur böceğini yaprağına ulaştıralım"], ["kamyon", "kutu", "Kamyonu kutuya götürelim"], ["kedi", "top", "Kediyi topuna ulaştıralım"], ["yunus", "denizyildizi", "Yunusu deniz yıldızına ulaştıralım"], ["inek", "cicek", "İneği çiçeğe götürelim"], ["bisiklet", "ev", "Bisikleti eve götürelim"]];
/** Çizgi öncesi hareketler: 0 yumuşak dalga, 1 sık dalga ve köşeli yol, 2 halkalı ve sarmal yol */
export function izYolu(L: number, i: number, r = Math.random): [number, number][] {
  const n = 90, bas = 18, son = 142, y0 = 42, yon = r() < 0.5 ? 1 : -1, f: (t: number) => [number, number] =
    L === 0 ? (t) => [bas + (son - bas) * t, y0 + yon * (i % 2 ? 20 : 12) * Math.sin(Math.PI * (i % 2 ? 1 : 2) * t)]
    : L === 1 ? (i % 2 ? (t) => { const k = 4, u = t * k, a = Math.abs(((u + 0.5) % 2) - 1) * 2 - 1; return [bas + (son - bas) * t, y0 + yon * 22 * a]; } : (t) => [bas + (son - bas) * t, y0 + yon * 22 * Math.sin(Math.PI * 3 * t)])
    : i % 2 ? (t) => { const a = Math.PI * 2 * 2 * t, R = 34 * (1 - t * 0.82); return [80 + yon * R * 1.7 * Math.cos(a), y0 + R * Math.sin(a)]; } : (t) => { const a = Math.PI * 2 * 3 * t; return [bas + 14 + (son - bas - 28) * t - 14 * Math.cos(a), y0 + yon * 20 * Math.sin(a)]; };
  return Array.from({ length: n + 1 }, (_, j) => f(j / n));
}
/** Düzeyler yaş gruplarıyla aynı anahtarı kullanır; öğretmen isterse yaştan bağımsız değiştirir. */
export const LEVELS = { "36-48": "Kolay", "48-60": "Orta", "60-72": "Zor" } as const;
export type Level = keyof typeof LEVELS;
const R = Math.random, A = (art: string, o: Partial<Pic> = {}): Pic => ({ art, label: ART[art].name, ...o }), pick = <T,>(a: readonly T[], n: number) => shuffle(a, R).slice(0, n), one = <T,>(a: readonly T[]) => a[Math.floor(R() * a.length)];
/** Aynadaki görüntüsü kendisinden belirgin biçimde farklı çizimler. */
export const YONLU = ["araba", "gemi", "ucak", "tren", "balina", "salyangoz", "kus", "balik", "otobus", "at", "ordek", "yunus", "kamyon"], low = (t: string) => t.toLocaleLowerCase("tr"), nm = (a: string) => low(ART[a].name);
const POOL = Object.keys(ART).filter((k) => !["bayrak", "agac_kis", "korkmus"].includes(k) && ART[k].group !== "oyun"), OBJ = artsIn("meyve", "tasit", "hayvan", "deniz", "esya", "doga");
export const COL: [string, string][] = [["kırmızı", "#E5484D"], ["mavi", "#3F7FD0"], ["sarı", "#F9CF3A"], ["yeşil", "#4CA65A"], ["turuncu", "#F28B36"], ["mor", "#8656B0"], ["pembe", "#F28FB0"]];
/** Renkli Ziller: soldan sağa zil renkleri */
export const ZIL_RENK = [0, 2, 3, 1, 5].map((i) => COL[i]);
export const SH: [ShapeKind, string, string][] = [["daire", "Daire", "#F9C35C"], ["ucgen", "Üçgen", "#8CCBE8"], ["dikdortgen", "Kare", "#F2A0B5"], ["yildiz", "Yıldız", "#9BD0A0"], ["kalp", "Kalp", "#E5605A"], ["altigen", "Altıgen", "#C9B2E6"]];
/** Şekil eşleştirmede kullanılan geniş takım */
const SEKILLER: typeof SH = [...SH, ["yarimdaire", "Yarım daire", "#F28B36"], ["besgen", "Beşgen", "#6EB5E0"], ["baklava", "Baklava", "#F9CF3A"], ["damla", "Damla", "#3F7FD0"], ["hilal", "Hilal", "#F2C14E"], ["arti", "Artı", "#4CA65A"], ["cicek", "Çiçek", "#F28FB0"], ["bulut", "Bulut", "#A9CFE8"]];
/** Rengi değişince de doğal duran resimler */
const RENKLENEN = ["araba", "balik", "kelebek", "top", "ev", "cicek"];
const STORIES: [string, string][][] = [
  [["bulut", "Gökyüzü bulutlandı"], ["yagmur", "Yağmur yağdı"], ["gunes", "Güneş açtı"], ["cicek", "Çiçek büyüdü"]], [["gunes", "Sabah uyandık"], ["sabun", "Ellerimizi yıkadık"], ["elma", "Kahvaltı yaptık"], ["otobus", "Okula gittik"]],
  [["cicek", "İlkbahar geldi"], ["gunes", "Yaz oldu"], ["yaprak", "Sonbahar geldi"], ["kar", "Kış oldu"]], [["kutu", "Kutuyu bulduk"], ["kalem", "Kutuyu boyadık"], ["roket", "Roket yaptık"], ["ay", "Ay'a uçtuk"]], [["top", "Bahçede oynadık"], ["dis_fircasi", "Dişlerimizi fırçaladık"], ["kitap", "Hikâye dinledik"], ["ay", "Uyuduk"]],
  [["el", "Tohumu ektik"], ["yagmur", "Tohumu suladık"], ["yaprak", "Filiz çıktı"], ["cicek", "Çiçek açtı"]], [["kar", "Kar yağdı"], ["top", "Kartopu yuvarladık"], ["sapka", "Kardan adam yaptık"], ["gunes", "Güneşte eridi"]], [["el", "Hamuru yoğurduk"], ["yildiz", "Kurabiyeleri kestik"], ["asci", "Fırında pişirdik"], ["agiz", "Birlikte yedik"]],
  [["tavuk", "Tavuk yumurtladı"], ["kutu", "Yumurta çatladı"], ["ordek", "Civciv çıktı"], ["kus", "Civciv büyüdü"]], [["yaprak", "Tırtıl yaprak yedi"], ["agac", "Koza ördü"], ["kelebek", "Kozadan çıktı"], ["cicek", "Kelebek uçtu"]],
];
const OLAY: [string, string, string[]][] = [
  ["balon", "Balonu elinden kaçıp uçtu.", ["Sence neden böyle hissetti?", "Yanında olsan ne yapardın?"]], ["top", "Arkadaşı onu oyuna çağırdı.", ["Sen oyuna çağrılınca ne hissedersin?", "Biz kimi oyuna çağırabiliriz?"]],
  ["yagmur", "Gece çok yüksek bir gök gürültüsü duydu.", ["Böyle olunca sana ne iyi gelir?", "Kimden yardım isteyebilir?"]], ["kutu", "Kapının önünde kocaman bir kutu buldu.", ["Kutuda ne olabilir?", "Sürprizleri sever misin?"]],
  ["kitap", "Kardeşi en sevdiği kitabı çizdi.", ["Bu duyguyu nasıl anlatabilir?", "Birlikte nasıl çözebilirler?"]], ["ay", "Uyumadan önce masal dinliyor.", ["Seni ne sakinleştirir?", "Bedenin sakinken nasıl olur?"]],
  ["otobus", "Yeni bir okula ilk kez gidiyor.", ["Aynı anda iki duygu hissedilebilir mi?", "Ona ne söylerdin?"]], ["kopek", "Karşısına büyük bir köpek çıktı.", ["Köpeği seven biri ne hissederdi?", "Sen olsan ne yapardın?"]],
  ["blok", "Özenle yaptığı kule birden devrildi.", ["Senin yaptığın bir şey hiç bozuldu mu?", "Ona nasıl yardım ederdin?"]], ["kedi", "Kaybolan kedisi eve geri döndü.", ["Kedisi yokken ne hissetmişti?", "Şimdi ona ne söylerdin?"]],
  ["pasta", "Arkadaşları ona sürpriz bir doğum günü hazırladı.", ["Yüzü nasıl olmuştur, gösterir misin?", "Sen kime sürpriz yapmak isterdin?"]], ["boya", "Yaptığı resim sınıfın duvarına asıldı.", ["Sen hangi resmini asmak isterdin?", "Arkadaşına güzel bir söz söyler misin?"]],
];
const SOZ: Record<Yer, string> = { ustunde: "üstünde", altinda: "altında", yaninda: "yanında", icinde: "içinde" };
/** [ortak özellik, uyanlar, uymayan] */
const AIT: [string, string[], string][] = [["Ötekiler uçabilir", ["kus", "kelebek", "ucak"], "balik"], ["Ötekiler suda gider", ["balik", "gemi", "balina"], "araba"], ["Ötekiler kırmızı", ["elma", "cilek", "domates"], "muz"], ["Ötekiler yuvarlak", ["top", "portakal", "dunya"], "kitap"], ["Ötekiler ses çıkarmak için çalınır", ["davul", "zil"], "sabun"], ["Ötekilerin tekerleği var", ["araba", "otobus", "tren"], "gemi"], ["Ötekiler gökyüzünde görülür", ["gunes", "ay", "bulut"], "mantar"],
  ["Ötekiler sarı", ["muz", "gunes", "ordek"], "cilek"], ["Ötekiler mor", ["uzum", "patlican", "ahtapot"], "havuc"], ["Ötekiler denizde yaşar", ["yunus", "yengec", "balik"], "at"], ["Ötekiler ağaçta yetişir", ["elma", "armut", "kiraz"], "havuc"], ["Ötekiler yağmurlu günü hatırlatır", ["semsiye", "yagmur", "bulut"], "gunes"], ["Ötekiler çiftlikte yaşar", ["inek", "koyun", "at"], "balina"], ["Ötekiler okul için gerekir", ["kalem", "kitap", "canta"], "mantar"], ["Ötekiler yeşil", ["kurbaga", "kaplumbaga", "agac"], "portakal"]];
export const DIR: Record<Dir, [number, number, string]> = { yukari: [0, -1, "yukarı"], asagi: [0, 1, "aşağı"], sag: [1, 0, "sağa"], sol: [-1, 0, "sola"] };
/** Okları izleyen yol: ızgara içinde kalır, aynı kareden iki kez geçmez. */
export function makePath(n: number, len: number, r = Math.random): { start: [number, number]; steps: Dir[]; cells: [number, number][] } {
  for (;;) {
    const start: [number, number] = [Math.floor(r() * n), Math.floor(r() * n)], cells = [start], steps: Dir[] = [];
    while (steps.length < len) {
      const [x, y] = cells.at(-1)!, o = shuffle(Object.keys(DIR) as Dir[], r).find((d) => { const a = x + DIR[d][0], b = y + DIR[d][1]; return a >= 0 && b >= 0 && a < n && b < n && !cells.some((c) => c[0] === a && c[1] === b); });
      if (!o) break; steps.push(o); cells.push([x + DIR[o][0], y + DIR[o][1]]);
    }
    if (steps.length === len) return { start, steps, cells };
  }
}
/** Her oyunun turlarını üretir. Düzey, seçilen yaş grubuna göre değişir. */
export function makeRounds(slug: string, level: Level): Round[] {
  const L = level === "36-48" ? 0 : level === "48-60" ? 1 : 2, times = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
  const quiz = (opts: Pic[], ask: string, rest: Partial<Extract<Round, { t: "sec" }>> = {}): Round => { const s = shuffle(opts, R); return { t: "sec", ask, say: ask, opts: s, ok: [s.indexOf(opts[0])], ...rest }; };
  const match = (ask: string, left: Pic[], f: (p: Pic) => Pic): Round => { const idx = derange(left.map((_, i) => i), R); return { t: "esle", ask, left, right: idx.map((i) => f(left[i])), key: idx }; };
  const n = [3, 4, 5][L];
  const canli = canliTurlar(slug, L) ?? kesifTurlar(slug, L); if (canli) return canli; const ing = ingilizceTurlar(slug, L); if (ing) return ing.map((r) => ({ ...r, sozler: ingSozler(r) }));
  switch (slug) {
    case "hafiza-kartlari": return times(2, (i) => { const p = pick(POOL, [3, 6, 8][L] + (i && L === 0 ? 1 : 0)); return { t: "hafiza", ask: "Aynı iki resmi bulalım", cards: shuffle([...p, ...p], R).map((a) => ({ p: A(a), k: a })) }; });
    case "gorsel-eslestirme": return times(3, () => match("Aynı resimleri eşleştirelim", pick(POOL, n).map((a) => A(a)), (p) => p));
    case "golge-eslestirme": return times(3, () => match("Resimleri gölgeleriyle eşleştirelim", pick(OBJ.filter((a) => !["portakal", "domates"].includes(a)), n).map((a) => A(a)), (p) => ({ ...p, mode: "golge", label: "Gölge" })));
    case "sekilleri-eslestir": return times(3, () => match("Aynı şekilleri eşleştirelim", pick(SEKILLER, n).map(([shape, label, fill]) => ({ shape, label, fill })), (p) => ({ ...p, fill: undefined, label: `${p.label} çizgisi` })));
    case "buyuk-kucuk": return times(3, () => match("Büyükleri küçükleriyle eşleştirelim", pick(OBJ, n).map((a) => A(a, { label: `Büyük ${ART[a].name}` })), (p) => ({ ...p, scale: 0.5, label: p.label.replace("Büyük", "Küçük") })));
    // Balondan başka resimler de renklenir; zor düzeyde seçenekler ayrı ayrı nesnelerdir, çocuk nesneye değil renge bakar.
    case "renkleri-bul": return pick(COL, 6).map((c, i) => { const a = i % 3 ? one(RENKLENEN) : "balon", ad = c[0][0].toLocaleUpperCase("tr") + c[0].slice(1), l = [c, ...pick(COL.filter((x) => x !== c), [2, 3, 5][L])], k = L === 2 && a !== "balon" ? pick(RENKLENEN, 6) : null; return quiz(l.map(([label, tint], j) => { const art = k ? k[j % k.length] : a; return { art, tint, label: `${label} ${nm(art)}` }; }), a === "balon" ? `${ad} balonu bulalım` : `${ad} olanı bulalım`); });
    case "oruntu-tamamla": return times(6, (i) => {
      const [a, b, c] = pick(OBJ, 3), u = L === 0 || (L === 1 && i < 3) ? [a, b] : one([[a, b, c], [a, a, b], [a, b, b]]), seq = times(u.length === 2 ? 6 : 8, (j) => u[j % u.length]), gap = L === 2 ? u.length + Math.floor(R() * 3) : seq.length - 1, ok = seq[gap];
      return quiz([A(ok), ...[a, b, c].filter((x) => x !== ok).slice(0, L ? 2 : 1).map((x) => A(x))], L === 2 ? "Eksik yere hangisi gelir?" : "Sırada hangisi var?", { show: seq.filter((_, j) => j !== gap).map((x) => A(x)), gap });
    });
    case "sayma": return times(6, () => { const max = [5, 7, 10][L], k = 1 + Math.floor(R() * max), a = one(OBJ), o = shuffle(times(max, (i) => i + 1).filter((x) => x !== k && Math.abs(x - k) <= 3), R).slice(0, 2); return quiz([k, ...o].map((x) => ({ text: String(x), label: String(x) })), "Kaç tane var?", { show: [{ many: { art: a, n: k }, label: `${k} ${ART[a].name}` }] }); });
    case "az-cok": return times(6, (i) => { const more = i % 2 === 0, lo = 1 + Math.floor(R() * [2, 3, 5][L]), hi = lo + [3, 2, 1][L] + Math.floor(R() * 2), a = one(OBJ), p = (k: number): Pic => ({ many: { art: a, n: k }, label: `${k} ${ART[a].name}` }); return quiz([p(more ? hi : lo), p(more ? lo : hi)], more ? "Hangisinde daha çok var?" : "Hangisinde daha az var?"); });
    case "hayvanlari-siniflandir": { const bins = [{ name: "Çiftlik", art: "ev", l: ["inek", "koyun", "tavuk", "at", "ordek"] }, { name: "Orman", art: "agac", l: ["ayi", "kus", "tavsan", "tilki", "baykus", "sincap"] }, { name: "Deniz", art: "balina", l: ["balik", "ahtapot", "balina", "yunus", "yengec", "denizyildizi"] }], use = L === 2 ? bins : [bins[0], bins[2]]; return times(2, () => ({ t: "grupla", ask: "Hayvanlar nerede yaşar?", bins: use.map(({ name, art }) => ({ name, pic: A(art) })), items: shuffle(use.flatMap((b, bin) => pick(b.l, L === 0 ? 2 : 3).map((a) => ({ pic: A(a), bin }))), R) })); }
    case "gruplandir": { const g: [string, string, string][] = [["Meyveler", "elma", "meyve"], ["Taşıtlar", "araba", "tasit"], ["Hayvanlar", "kedi", "hayvan"], ["Duygular", "mutlu", "duygu"], ["Sebzeler", "havuc", "sebze"], ["Meslekler", "doktor", "meslek"]]; return times(3, () => { const u = pick(g.filter((x) => L === 2 || x[0] !== "Sebzeler"), L === 2 ? 3 : 2); return { t: "grupla", ask: "Doğru gruba koyalım", bins: u.map(([name, art]) => ({ name, pic: A(art) })), items: shuffle(u.flatMap(([, , k], bin) => pick(artsIn(k), L === 0 ? 2 : 3).map((a) => ({ pic: A(a), bin }))), R) }; }); }
    case "hikaye-siralama": return pick(STORIES, 3).map((s) => { const st = (L === 0 ? s.slice(0, 3) : s).map(([a, label]) => A(a, { label, foto: SAHNE[label] })); return { t: "sirala", ask: "Önce ne oldu? Sırayla dokunalım", steps: st, order: derange(st.map((_, i) => i), R), tell: true }; });
    case "eksik-parca": return times(5, () => {
      const q = Math.floor(R() * 4); // Zor düzeyde parçalar aynı resimdendir; çocuk konuma ve çizginin devamına bakar.
      if (L === 2) { const a = one(YONLU); return quiz([q, ...[0, 1, 2, 3].filter((x) => x !== q)].map((x) => A(a, { crop: x, label: x === q ? "Uygun parça" : "Başka parça" })), "Eksik parçayı bulalım", { show: [A(a, { hole: q })] }); }
      const a = one(OBJ); return quiz([a, ...pick(artsIn(ART[a].group, "duygu", "tasit").filter((x) => x !== a), L + 1)].map((x) => A(x, { crop: q, label: x === a ? "Uygun parça" : "Başka parça" })), "Eksik parçayı bulalım", { show: [A(a, { hole: q })] });
    });
    case "dikkat-gozlem": return times(6, (i) => {
      const k = [6, 9, 12][L], rest = { cols: L === 2 ? 4 : 3 }; if (L === 2 && i % 2) { const a = one(YONLU); return quiz([A(a, { flip: true, label: `${ART[a].name}, ters yöne bakıyor` }), ...times(k - 1, () => A(a))], "Başka yöne bakanı bulalım", rest); }
      const [a, b] = pick(artsIn(one(["hayvan", "meyve", "tasit", "duygu"])), 2); return quiz([A(b), ...times(k - 1, () => A(a))], "Farklı olanı bulalım", rest);
    });
    case "golgeyi-bul": return pick(OBJ.filter((a) => !["portakal", "domates", "balon"].includes(a)), 6).map((a) => {
      const same = artsIn(ART[a].group).filter((x) => x !== a && !["portakal", "domates"].includes(x)), pool = L ? [...shuffle(same, R), ...shuffle(OBJ.filter((x) => x !== a && !same.includes(x)), R)] : shuffle(OBJ.filter((x) => x !== a && !same.includes(x)), R);
      return quiz([a, ...pool.slice(0, L ? 3 : 1)].map((x) => A(x, { mode: "golge", rot: L === 2 ? one([90, 180, 270]) : undefined, label: "Gölge" })), "Bu resmin gölgesi hangisi?", { show: [A(a)] });
    });
    case "sepete-koy": return times(5, () => {
      const [a, b, c] = pick(artsIn("meyve", "sebze").filter((k) => !SAYFA_DISI.has(k)), 3), x = 1 + Math.floor(R() * [3, 5, 5][L]), y = 1 + Math.floor(R() * 4), mk = (k: string, n: number) => times(n, () => ({ pic: A(k), k }));
      return { t: "topla", ask: L === 2 ? `Sepete ${x} ${nm(a)}, ${y} ${nm(b)} koyalım` : `Sepete ${x} ${nm(a)} koyalım`, want: L === 2 ? [{ k: a, n: x }, { k: b, n: y }] : [{ k: a, n: x }], count: L === 0, items: shuffle([...mk(a, x + 1 + (L ? 1 : 0)), ...(L ? mk(b, L === 2 ? y + 1 : 2) : []), ...(L === 2 ? mk(c, 1) : [])], R) };
    });
    case "uzun-kisa": return times(5, (i) => {
      const long = i % 2 === 0, fills = pick(COL, 4), cins: Cins = one(["kalem", "kurdele", "solucan"]), l = shuffle(L === 0 ? [0.4, 0.95] : L === 1 ? [0.45, 0.7, 0.95] : [0.4, 0.6, 0.78, 0.96], R), bar = (v: number, j: number): Pic => ({ bar: v, cins, tint: fills[j][1], label: `${fills[j][0]} ${cins}` });
      if (L === 2) { const st = l.map(bar).sort((a, b) => (long ? a.bar! - b.bar! : b.bar! - a.bar!)); return { t: "sirala", ask: long ? "Kısadan uzuna sıralayalım" : "Uzundan kısaya sıralayalım", steps: st, order: derange(st.map((_, j) => j), R) }; }
      return quiz(l.map(bar).sort((a, b) => (long ? b.bar! - a.bar! : a.bar! - b.bar!)), `${L ? (long ? "En uzun" : "En kısa") : long ? "Uzun" : "Kısa"} ${cins} hangisi?`, { cols: 1 });
    });
    case "kim-ait-degil": return L === 2 ? pick(AIT, 5).map(([why, l, x]) => quiz([A(x), ...l.map((y) => A(y))], "Hangisi ötekilere uymuyor?", { why })) : times(5, () => { const [[g, n], [h]] = pick([["meyve", "meyve"], ["tasit", "taşıt"], ["hayvan", "hayvan"], ["meslek", "meslek"]] as const, 2); return quiz([A(one(artsIn(h))), ...pick(artsIn(g), L + 2).map((y) => A(y))], "Hangisi ötekilere uymuyor?", { why: `Ötekiler ${n}` }); });
    case "canli-cansiz": return times(2, () => ({ t: "grupla", ask: "Canlı mı, cansız mı?", bins: [{ name: "Canlı", pic: A("cicek") }, { name: "Cansız", pic: A("kutu") }], items: shuffle([...pick(L === 0 ? artsIn("hayvan") : [...artsIn("hayvan", "deniz", "bocek"), "agac"], L + 2).map((a) => ({ pic: A(a), bin: 0 })), ...pick(["top", "kitap", "kalem", "ev", "sapka", "semsiye", "anahtar", "canta", ...(L ? ["araba", "ucak", "gemi", "bulut", "sabun", "bisiklet", "kamyon"] : [])], L + 2).map((a) => ({ pic: A(a), bin: 1 }))], R) }));
    case "duygulari-taniyorum": {
      const face = (a: string) => A(a), sen = (a: string) => `Biz buna “${nm(a)}” diyoruz. Sen ne zaman böyle hissedersin?`;
      if (L === 0) return pick(["mutlu", "uzgun", "saskin", "kizgin", "sakin"], 4).map((a) => ({ t: "sohbet", ask: "Bu yüze birlikte bakalım", show: face(a), opts: [], sor: ["Sence nasıl hissediyor?", "Aynı yüzü sen de yapar mısın?", sen(a)] }));
      return pick(L === 1 ? OLAY.filter((o) => !["otobus", "kopek"].includes(o[0])) : OLAY, 5).map(([a, olay, sor]) => ({ t: "sohbet", ask: `${olay} Sence nasıl hissetti?`, show: A(a, { foto: `o-${a}` }), opts: (L === 1 ? ["mutlu", "uzgun", "korkmus", "saskin"] : ["mutlu", "uzgun", "kizgin", "saskin", "korkmus", "sakin"]).map(face), sor: L === 2 ? [...sor, "Aynı olayda başka biri farklı hissedebilir mi?"] : sor }));
    }
    case "nerede": return times(5, () => {
      const [a, b] = pick(["kedi", "top", "kitap", "elma", "kus", "balon", "tavsan"], 2), P = (base: "masa" | "kutu", at: Partial<Record<Yer, string>>): Pic => ({ yer: { base, at }, label: Object.entries(at).map(([k, v]) => `${nm(v)} ${base === "masa" ? "masanın" : "kutunun"} ${SOZ[k as Yer]}`).join(", ") });
      if (L === 2) { const [x, y, z] = pick(["ustunde", "altinda", "yaninda"] as const, 3); return quiz([P("masa", { [x]: a, [y]: b }), P("masa", { [y]: a, [x]: b }), P("masa", { [x]: a, [z]: b })], `${ART[a].name} masanın ${SOZ[x]}, ${nm(b)} ${SOZ[y]}. Hangi resim?`, { hidden: true }); }
      const base = L === 1 && R() < 0.4 ? "kutu" : "masa", l = pick(base === "kutu" ? (["icinde", "ustunde", "yaninda"] as const) : L ? (["ustunde", "altinda", "yaninda"] as const) : (["ustunde", "altinda"] as const), 3); return quiz(l.map((k) => P(base, { [k]: a })), `Hangi resimde ${nm(a)} ${base === "masa" ? "masanın" : "kutunun"} ${SOZ[l[0]]}?`, { hidden: true });
    });
    case "yolu-izle": return times(5, () => {
      const n = L === 2 ? 4 : 3, { start, steps, cells } = makePath(n, L === 0 ? 1 : L === 1 ? 2 : 3 + Math.floor(R() * 2)), arts = pick(["havuc", "cicek", "ev", "elma", "agac", "top"], 3), end = cells.at(-1)!, free = shuffle(times(n * n, (i) => [i % n, Math.floor(i / n)]).filter(([x, y]) => !cells.some((c) => c[0] === x && c[1] === y)), R), other = [...(L === 2 ? [cells.at(-2)!] : []), ...free].slice(0, 2);
      return quiz(arts.map((a) => A(a)), "Tavşan okları izlerse nereye varır?", { show: [{ yol: { n, start, steps, cells: [end, ...other].map(([x, y], i) => ({ art: arts[i], x, y })) }, label: `Tavşan önce ${steps.map((d) => DIR[d][2]).join(", sonra ")} gidiyor` }] });
    });
    case "balon-patlat": return times(4, (i) => {
      const n = [7, 9, 11][L], k = [3, 4, 5][L], renk = () => one(COL)[1];
      if (L === 0) { const [h, ...o] = pick(COL, 4); return { t: "balon", ask: `${h[0][0].toLocaleUpperCase("tr") + h[0].slice(1)} balonları patlatalım`, balonlar: shuffle(times(n, (j) => { const c = j < k ? h : one(o); return { renk: c[1], ad: `${c[0]} balon`, ok: j < k }; }), R) }; }
      const g = ([["Meyve", "meyve"], ["Hayvan", "hayvan"], ["Taşıt", "tasit"], ["Sebze", "sebze"]] as const)[i % 4], iyi = pick(artsIn(g[1]), 9), a = one(["elma", "kedi", "araba", "yildiz", "cicek", "top", "balik", "muz", "ordek", "kiraz", "maymun", "bisiklet", "semsiye", "anahtar"]), kotu = OBJ.filter((x) => ART[x].group !== g[1] && !(g[1] === "hayvan" && ["deniz", "bocek"].includes(ART[x].group))); // Balık da hayvandır; yanlış sayılmaz.
      return { t: "balon", ask: L === 1 ? `Üzerinde ${nm(a)} olan balonları patlatalım` : `${g[0]} olan balonları patlatalım`, balonlar: shuffle(times(n, (j) => { const x = j < k ? (L === 1 ? a : iyi[j % iyi.length]) : one(L === 1 ? OBJ.filter((y) => y !== a) : kotu); return { renk: renk(), pic: A(x), ad: `${nm(x)} resimli balon`, ok: j < k }; }), R) };
    });
    case "resimli-yapboz": return pick(YAPBOZ, 3).map(([foto, ad, yedek], i) => { const [c, r] = ([[[2, 1], [2, 2], [2, 2]], [[2, 2], [3, 2], [3, 2]], [[3, 2], [3, 3], [4, 3]]] as const)[L][i]; return { t: "yapboz", ask: "Parçaları yerine koyalım", foto, ad, yedek, c, r, golge: [0.45, 0.25, 0.1][L] }; });
    case "yolu-cizelim": return pick(GIDIS, 4).map(([kim, hedef, ask], i) => ({ t: "iz", ask, kim, hedef, yol: izYolu(L, i, R), pay: [15, 11, 9][L] }));
    case "renkli-ziller": return times(4, (i) => { const n = [3, 4, 5][L], len = [2, 3, 3][L] + Math.floor(i / (L === 2 ? 1 : 2)); const dizi: number[] = []; while (dizi.length < len) { const x = Math.floor(R() * n); if (dizi.at(-1) !== x || (L === 2 && R() < 0.3)) dizi.push(x); } return { t: "zil", ask: "Dinleyelim, sonra aynısını çalalım", dizi, n }; });
    default: return pick(OBJ, 6).map((a) => quiz([A(a), ...pick(OBJ.filter((x) => x !== a), [1, 2, 3][L]).map((x) => A(x))], "Dinleyelim ve bulalım", { say: ART[a].sound ? `${ART[a].sound}! ${ART[a].name} nerede?` : `${ART[a].name} nerede? Bulalım.`, hidden: true, efekt: a }));
  }
}
