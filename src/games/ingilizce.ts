/** İngilizce oyunların turları: şarkılar, parmakla sayma, Minik Says, saklambaç, aç hayvanlar, boyacı ve Bingo. Ekranları ingilizce-turlar.tsx dosyasındadır.
 *  Tasarım ilkeleri: yönergeyi Minik Türkçe söyler, öğretilen söz İngilizcedir. Çocuk önce dinler, bedeniyle ya da dokunarak karşılık verir; konuşmaya zorlanmaz. Yanlış seçim de bir sözcük öğretir. */
import { shuffle } from "@/scene/sheets";
import { HIS, sarkiSozleri } from "./sarkilar";
import { cizimUrl, en } from "./varlik";

export type EmirAdi = keyof typeof EMIR;
export type Istek = { art: string; n: number };
export type IngRound =
  | { t: "sarki"; ask: string; /** SARKILAR anahtarı */ sarki: string; /** Şarkı yavaş başlar */ yavas: boolean }
  /** goster: duyulan sayı kadar parmak kaldırılır · kac: kaldırılan parmaklar sayılır */
  | { t: "parmak"; ask: string; is: "goster" | "kac"; n: number; /** 5: tek el, 10: iki el */ ust: 5 | 10; opts: number[] }
  /** sec: çocuk kendi duygusunu seçer, doğrusu yoktur · bul: duyulan duygunun yüzü bulunur */
  | { t: "yuz"; ask: string; is: "sec" | "bul"; hisler: string[]; aranan: string[] }
  /** hemen: hareketi Minik'in arkadaşı aynı anda gösterir · demezse: "Minik says" denmeyen komutta durulur · lider: komutu tahtadaki çocuk verir */
  | { t: "emir"; ask: string; dizi: { k: EmirAdi; dedi: boolean }[]; hemen: boolean; /** Komuttan önce "Minik says" denir */ der: boolean; kural: boolean; lider: boolean; sure: number }
  /** ipucu: kulaklar çalının üstünden görünür · yerdegis: saklandıktan sonra çalılar yer değiştirir */
  | { t: "cali"; ask: string; hayvanlar: string[]; aranan: string[]; ipucu: boolean; yerdegis: [number, number][] }
  /** kontrol: tabak dolunca çocuk "Here you are!" der, eksik ya da fazlayı konuk söyler */
  | { t: "acikan"; ask: string; kim: string; istek: Istek[]; tepsi: string[]; kontrol: boolean }
  | { t: "boyaci"; ask: string; isler: { art: string; renk: string }[]; renkler: string[]; sor: number }
  | { t: "renkavi"; ask: string; renkler: string[] }
  | { t: "bingo"; ask: string; konu: Konu; kartlar: [string[], string[]]; sira: string[]; sutun: number };

const R = Math.random, pick = <T,>(a: readonly T[], n: number) => shuffle(a, R).slice(0, n), one = <T,>(a: readonly T[]) => a[Math.floor(R() * a.length)], times = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));

// ───── Sözcükler ─────
/** Hayvan: [İngilizcesi, Türkçesi] · yiyecek: [tekil, çoğul, Türkçesi] */
export const HAYVAN: Record<string, [string, string]> = { kedi: ["cat", "kedi"], kopek: ["dog", "köpek"], tavsan: ["rabbit", "tavşan"], ayi: ["bear", "ayı"], aslan: ["lion", "aslan"], fil: ["elephant", "fil"], inek: ["cow", "inek"], koyun: ["sheep", "koyun"], kus: ["bird", "kuş"], balik: ["fish", "balık"], kaplumbaga: ["turtle", "kaplumbağa"], zurafa: ["giraffe", "zürafa"], fare: ["mouse", "fare"], kurbaga: ["frog", "kurbağa"], at: ["horse", "at"], ordek: ["duck", "ördek"], maymun: ["monkey", "maymun"], tilki: ["fox", "tilki"], baykus: ["owl", "baykuş"], penguen: ["penguin", "penguen"] };
export const YIYECEK: Record<string, [string, string, string]> = { elma: ["apple", "apples", "elma"], muz: ["banana", "bananas", "muz"], armut: ["pear", "pears", "armut"], portakal: ["orange", "oranges", "portakal"], cilek: ["strawberry", "strawberries", "çilek"], havuc: ["carrot", "carrots", "havuç"], domates: ["tomato", "tomatoes", "domates"], kiraz: ["cherry", "cherries", "kiraz"] };
/** İngilizcesi → [boya rengi, Türkçesi] */
export const RENK_EN: Record<string, [string, string]> = { Red: ["#E5484D", "kırmızı"], Blue: ["#3F7FD0", "mavi"], Yellow: ["#F9CF3A", "sarı"], Green: ["#4CA65A", "yeşil"], Orange: ["#F28B36", "turuncu"], Purple: ["#8656B0", "mor"], Pink: ["#F28FB0", "pembe"] };
export const BOYANAN: Record<string, [string, string]> = { araba: ["car", "arabayı"], balik: ["fish", "balığı"], kelebek: ["butterfly", "kelebeği"], top: ["ball", "topu"], ev: ["house", "evi"], cicek: ["flower", "çiçeği"], balon: ["balloon", "balonu"] };
export const SAYI_EN = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"], SAYI_TR = ["bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz", "on"];
/** Sesli harfle başlayan sözcük "an" alır. */
export const bir = (w: string) => `${/^[aeiou]/.test(w) ? "an" : "a"} ${w}`;
const B = (s: string) => s[0].toUpperCase() + s.slice(1), Bt = (s: string) => s[0].toLocaleUpperCase("tr") + s.slice(1);

/** İngilizce söz ve ekranda küçük yazılan Türkçesi */
export type Cift = [ing: string, tr: string];
export const hayvanSozu = (a: string): Cift => [B(`${bir(HAYVAN[a][0])}!`), `${Bt(HAYVAN[a][1])}!`];
export const nerede = (a: string): Cift => [`Where is the ${HAYVAN[a][0]}?`, `${Bt(HAYVAN[a][1])} nerede?`];
export const istekSozu = ({ art, n }: Istek): Cift => [`${n === 1 ? B(bir(YIYECEK[art][0])) : `${SAYI_EN[n - 1]} ${YIYECEK[art][1]}`}, please!`, `${Bt(SAYI_TR[n - 1])} ${YIYECEK[art][2]}, lütfen!`];
export const yiyecekSozu = (a: string): Cift => [B(`${bir(YIYECEK[a][0])}!`), YIYECEK[a][2]];
export const boyaSozu = (a: string): Cift => [`Paint the ${BOYANAN[a][0]}!`, `${Bt(BOYANAN[a][1])} boya!`];
export const renkSozu = (r: string): Cift => [`${r}!`, RENK_EN[r][1]], renkOldu = (r: string): Cift => [`It's ${r.toLowerCase()}!`, `Rengi ${RENK_EN[r][1]}!`], renkBul = (r: string): Cift => [`Find something ${r.toLowerCase()}!`, `${Bt(RENK_EN[r][1])} bir şey bul!`];
export const sayiSozu = (n: number): Cift => [`${SAYI_EN[n - 1]}!`, SAYI_TR[n - 1]], goster = (n: number): Cift => [`Show me ${SAYI_EN[n - 1].toLowerCase()}!`, `Bana ${SAYI_TR[n - 1]} göster!`];
export const hisSozu = (k: string): Cift => [HIS[k][0], HIS[k][2]];
export const NASILSIN: Cift = ["How are you?", "Nasılsın?"], KAC_PARMAK: Cift = ["How many fingers?", "Kaç parmak?"], ISTE: Cift = ["Here it is!", "İşte burada!"], ACIKTIM: Cift = ["I'm hungry!", "Acıktım!"], YUMMY: Cift = ["Yummy! Thank you!", "Çok lezzetli! Teşekkürler!"], HAYIR: Cift = ["No, thank you!", "Hayır, teşekkürler!"], BUYUR: Cift = ["Here you are!", "Buyur!"], DAHA: Cift = ["More, please!", "Biraz daha, lütfen!"], COK: Cift = ["Too many!", "Çok fazla oldu!"], NE_RENK: Cift = ["What colour is it?", "Ne renk?"], BINGO: Cift = ["Bingo!", "Tamamladık!"], MINIK_DER: Cift = ["Minik says:", "Minik diyor ki:"], AFERIN: Cift = ["Well done!", "Aferin!"];

// ───── Minik Says ─────
/** Beden hareketleri. `poz`: figur.ts'teki duruş. */
export const EMIR = {
  burun: ["Touch your nose!", "Burnuna dokun!"], bas: ["Touch your head!", "Başına dokun!"], kulak: ["Touch your ears!", "Kulaklarına dokun!"], agiz: ["Touch your mouth!", "Ağzına dokun!"], omuz: ["Touch your shoulders!", "Omuzlarına dokun!"], diz: ["Touch your knees!", "Dizlerine dokun!"], ayak: ["Touch your toes!", "Ayak parmaklarına dokun!"],
  alkis: ["Clap your hands!", "Ellerini çırp!"], yukari: ["Hands up!", "Eller yukarı!"], zipla: ["Jump!", "Zıpla!"], don: ["Turn around!", "Kendi etrafında dön!"], tep: ["Stamp your feet!", "Ayaklarını yere vur!"], salla: ["Wave hello!", "El salla!"], goz: ["Close your eyes!", "Gözlerini kapat!"], otur: ["Sit down!", "Otur!"], kalk: ["Stand up!", "Ayağa kalk!"], uc: ["Fly like a bird!", "Kuş gibi uç!"], tekayak: ["Stand on one leg!", "Tek ayak üstünde dur!"], uyu: ["Go to sleep!", "Uyu!"],
} satisfies Record<string, Cift>;
export const DEMEDI = "Minik demedi! Kıpırdamadan duralım.", TEKRARLA = "Şimdi siz söyleyin!", BIRLIKTE = "Haydi birlikte söyleyelim!", BIZDE_YOK = "Bu ikimizde de yok!", HEPIMIZ = "Şimdi hepimiz yüzümüzle gösterelim.", AVLAN = "Haydi sınıfta bulup dokunalım!";
const KOLAY: EmirAdi[] = ["burun", "bas", "kulak", "alkis", "yukari", "zipla", "salla", "uyu"], ORTA: EmirAdi[] = [...KOLAY, "agiz", "diz", "ayak", "don", "tep", "uc", "goz"], ZOR: EmirAdi[] = [...ORTA, "omuz", "tekayak"];
/** Kural turunda en az iki, en çok dizinin yarısı kadar komut "Minik says" demeden gelir; ilk komut hep kurallıdır. */
export function emirDizisi(l: EmirAdi[], n: number, kural: boolean): { k: EmirAdi; dedi: boolean }[] { const d = pick(l, n), y = kural ? new Set(pick(times(n - 1, (i) => i + 1), 2 + Math.floor(R() * (Math.floor(n / 2) - 1)))) : new Set<number>(); return d.map((k, i) => ({ k, dedi: !y.has(i) })); }

// ───── Bingo ─────
export type Konu = "hayvan" | "yiyecek" | "renk" | "sayi";
export const KONU: Record<Konu, string> = { hayvan: "Animals", yiyecek: "Food", renk: "Colours", sayi: "Numbers" };
const HAVUZ: Record<Konu, string[]> = { hayvan: Object.keys(HAYVAN), yiyecek: Object.keys(YIYECEK), renk: Object.keys(RENK_EN), sayi: times(10, (i) => String(i + 1)) };
export const bingoSozu = (konu: Konu, x: string): Cift => (konu === "hayvan" ? hayvanSozu(x) : konu === "yiyecek" ? [yiyecekSozu(x)[0], `${Bt(yiyecekSozu(x)[1])}!`] : konu === "renk" ? renkSozu(x) : sayiSozu(+x));
/** İki takımın kartında aynı resimler farklı yerlerdedir: her sözde iki takımın da işi olur, Bingo'yu birlikte yaparlar. fazla: kartlarda bulunmayan sözler */
function bingo(konu: Konu, kare: number, sutun: number, fazla: number): IngRound {
  const l = pick(HAVUZ[konu], kare + fazla), kart = l.slice(0, kare), a = shuffle(kart, R); let b = shuffle(kart, R); while (b.join() === a.join()) b = shuffle(kart, R);
  const sira = shuffle(l, R); while (!kart.includes(sira[0]) || !kart.includes(sira.at(-1)!)) sira.push(sira.shift()!); // ilk ve son söz karttadır
  return { t: "bingo", ask: "Duyduğumuz resmi kartımızda bulalım!", konu, kartlar: [a, b], sira, sutun };
}

// ───── Turlar ─────
export function ingilizceTurlar(slug: string, L: number): IngRound[] | null {
  const parmak = (is: "goster" | "kac", n: number): IngRound => { const top = L ? 10 : 5 as 5 | 10, y = shuffle([n - 2, n - 1, n + 1, n + 2].filter((x) => x > 0 && x <= top), R).slice(0, L ? 3 : 2); return { t: "parmak", ask: is === "goster" ? "Söylenen sayı kadar parmak kaldıralım!" : "Kaç parmak kaldırdım?", is, n, ust: top, opts: is === "kac" ? [n, ...y].sort((a, b) => a - b) : [] }; };
  const sarki = (k: string, ask: string): IngRound => ({ t: "sarki", ask, sarki: k, yavas: !L });
  switch (slug) {
    case "parmak-sayma-sarkisi": { const s = pick(L ? [2, 3, 4, 5, 6, 7, 8, 9, 10] : [1, 2, 3, 4, 5], 5); return [sarki(L ? "on" : "bes", "Parmaklarımızı sayarak söyleyelim!"), parmak("goster", s[0]), parmak("goster", s[1]), parmak("kac", s[2]), parmak("kac", s[3]), ...(L === 2 ? [parmak("kac", s[4]), sarki("geri", "Şimdi parmaklarımızı uyutalım!")] : [])]; }
    case "merhaba-sarkisi": {
      const hepsi = Object.keys(HIS), l = L === 0 ? ["mutlu", "uzgun", "kizgin"] : L === 1 ? ["mutlu", "uzgun", "kizgin", "saskin"] : hepsi, h = one(L === 0 ? ["mutlu"] : ["mutlu", "saskin", "sakin"]);
      return [sarki(`merhaba-${h}`, "Güne İngilizce bir şarkıyla başlayalım!"), { t: "yuz", ask: "Bugün nasılsın? Yüzünü seç!", is: "sec", hisler: shuffle(l, R), aranan: [] }, { t: "yuz", ask: "Duyduğumuz yüzü bulalım!", is: "bul", hisler: shuffle(l, R), aranan: pick(l, L ? 3 : 2) }, sarki("hosca", "Şarkıyla vedalaşalım!")];
    }
    case "burnuna-dokun-sarkisi": return [{ t: "emir", ask: "Önce hareketleri öğrenelim!", dizi: (["bas", "burun", "diz", "ayak"] as EmirAdi[]).map((k) => ({ k, dedi: true })), hemen: true, der: false, kural: false, lider: false, sure: 3600 }, sarki("dokun", "Hareketleri yaparak söyleyelim!"), { t: "emir", ask: "Şimdi komutu sen ver!", dizi: (["bas", "burun", "diz", "ayak", "don", "zipla"] as EmirAdi[]).map((k) => ({ k, dedi: true })), hemen: true, der: false, kural: false, lider: true, sure: 0 }];
    case "minik-says": { const l = [KOLAY, ORTA, ZOR][L], ask = "Minik ne derse onu yapalım!"; return [{ t: "emir", ask, dizi: emirDizisi(l, [5, 6, 6][L], false), hemen: !L, der: true, kural: false, lider: false, sure: [4200, 3600, 3200][L] }, ...(L === 2 ? [{ t: "emir", ask: "Yalnızca “Minik says” derse yapalım!", dizi: emirDizisi(l, 7, true), hemen: false, der: true, kural: true, lider: false, sure: 3400 } as IngRound] : [{ t: "emir", ask, dizi: emirDizisi(l, 6, false), hemen: false, der: true, kural: false, lider: false, sure: 3800 } as IngRound]), { t: "emir", ask: "Şimdi komutu sen ver!", dizi: emirDizisi(l, 6, false), hemen: true, der: false, kural: false, lider: true, sure: 0 }]; }
    case "saklambac-where-is-it": return times(3, (i) => { const n = [3, 4, 5][L], l = pick(Object.keys(HAYVAN), n), yer = L === 2 && i > 0 ? times(i, () => pick(times(n, (x) => x), 2) as [number, number]) : []; return { t: "cali", ask: "Hayvanlar saklandı, birlikte bulalım!", hayvanlar: l, aranan: pick(l, Math.min(n, L + 2)), ipucu: !L && i < 2, yerdegis: yer }; });
    case "ac-hayvanlar": { const kim = pick(["ayi", "tavsan", "maymun", "fil", "fare", "kaplumbaga"], 4); return times([4, 4, 3][L], (i) => { const ist = pick(Object.keys(YIYECEK), L === 2 ? 2 : 1).map((art) => ({ art, n: L === 0 ? (i < 2 ? 1 : 2) : L === 1 ? 2 + Math.floor(R() * 3) : 1 + Math.floor(R() * 4) })), tepsi = shuffle([...ist.map((x) => x.art), ...pick(Object.keys(YIYECEK).filter((a) => !ist.some((x) => x.art === a)), [1, 2, 2][L])], R); return { t: "acikan", ask: "Konuğumuz acıkmış, ne istiyor?", kim: kim[i], istek: ist, tepsi, kontrol: L === 2 }; }); }
    case "minik-boyaci": { const rk = Object.keys(RENK_EN), l = L === 0 ? pick(rk, 3) : L === 1 ? pick(rk, 5) : rk, n = [2, 3, 3][L], is = (): IngRound => { const r = pick(l, n); return { t: "boyaci", ask: "Duyduğumuz renge boyayalım!", isler: pick(Object.keys(BOYANAN), n).map((art, i) => ({ art, renk: r[i] })), renkler: shuffle(l, R), sor: L ? 2 : 1 }; }; return [is(), is(), { t: "renkavi", ask: "Şimdi sınıfımızda renk avı!", renkler: pick(l, L ? 3 : 2) }]; }
    case "ingilizce-bingo": { const k = pick(["hayvan", "yiyecek", ...(L ? ["renk", "sayi"] : ["renk"])] as Konu[], 2); return k.map((x, i) => bingo(x, L === 0 ? 4 : L === 1 || x === "renk" ? 4 + 2 * i : 6, L === 0 ? 2 : L === 1 && !i ? 2 : x === "renk" && !i ? 2 : 3, x === "renk" ? 1 : L)); }
  }
  return null;
}
const S = (...l: Cift[]) => l.map(([x]) => en(x));
/** Turda söylenebilecek bütün sözler; oyun başlarken indirilir, ses listesi de buradan çıkar. */
export function ingSozler(r: IngRound): string[] {
  switch (r.t) {
    case "sarki": return [...sarkiSozleri(r.sarki), ...(/^(bes|on|geri)$/.test(r.sarki) ? S(...times(r.sarki === "bes" ? 5 : 10, (i) => sayiSozu(i + 1))) : []), TEKRARLA, BIRLIKTE];
    case "parmak": return r.is === "goster" ? S(goster(r.n), ...times(r.ust, (i) => sayiSozu(i + 1)), AFERIN) : S(KAC_PARMAK, ...times(r.ust, (i) => sayiSozu(i + 1)));
    case "yuz": return [...S(NASILSIN, ...r.hisler.map(hisSozu)), HEPIMIZ];
    case "emir": return [...S(...r.dizi.map((x) => EMIR[x.k] as unknown as Cift), ...(r.der ? [MINIK_DER] : [])), ...(r.kural ? [DEMEDI] : [])];
    case "cali": return S(ISTE, ...r.hayvanlar.map(hayvanSozu), ...r.aranan.map(nerede));
    case "acikan": return S(ACIKTIM, YUMMY, HAYIR, ...(r.kontrol ? [BUYUR, DAHA, COK] : []), ...r.istek.map(istekSozu), ...r.istek.flatMap((x) => times(x.n + (r.kontrol ? 2 : 0), (i) => sayiSozu(i + 1))));
    case "boyaci": return S(NE_RENK, ...r.isler.map((x) => boyaSozu(x.art)), ...r.renkler.flatMap((x) => [renkSozu(x), renkOldu(x)]));
    case "renkavi": return [...S(...r.renkler.map(renkBul), AFERIN), AVLAN];
    case "bingo": return [...S(BINGO, ...r.sira.map((x) => bingoSozu(r.konu, x))), BIZDE_YOK];
  }
}
/** Tur İngilizce oyunlardan mı? */
const TURLERI = new Set(["sarki", "parmak", "yuz", "emir", "cali", "acikan", "boyaci", "renkavi", "bingo"] satisfies IngRound["t"][] as string[]);
export const ingMi = <T extends { t: string }>(r: T): r is T & IngRound => TURLERI.has(r.t);
export function ingResimler(r: IngRound): string[] {
  const y = (l: string[]) => l.map((a) => cizimUrl(a));
  switch (r.t) {
    case "yuz": return y(r.hisler);
    case "sarki": return r.sarki.startsWith("merhaba-") ? y([r.sarki.slice(8)]) : r.sarki === "hosca" ? y(["mutlu"]) : [];
    case "cali": return y(r.hayvanlar);
    case "acikan": return y([r.kim, ...r.tepsi]);
    case "boyaci": return r.isler.flatMap((x) => [cizimUrl(x.art, { cizgi: true }), cizimUrl(x.art, { renk: RENK_EN[x.renk][0] })]);
    case "bingo": return r.konu === "hayvan" || r.konu === "yiyecek" ? y(r.kartlar[0]) : [];
    default: return [];
  }
}
/** Sayfadaki sözcük kartları: konu → [çizim ya da renk ya da sayı, İngilizce söz, Türkçesi] */
export const SOZLUK: { ad: string; tr: string; l: { art?: string; renk?: string; sayi?: number; poz?: string; ing: string; tr: string }[] }[] = [
  { ad: "Numbers", tr: "Sayılar", l: times(10, (i) => ({ sayi: i + 1, ing: `${SAYI_EN[i]}!`, tr: SAYI_TR[i] })) },
  { ad: "Colours", tr: "Renkler", l: Object.entries(RENK_EN).map(([k, [renk, tr]]) => ({ renk, ing: `${k}!`, tr })) },
  { ad: "Animals", tr: "Hayvanlar", l: Object.entries(HAYVAN).map(([art, [, tr]]) => ({ art, ing: hayvanSozu(art)[0], tr })) },
  { ad: "Food", tr: "Yiyecekler", l: Object.entries(YIYECEK).map(([art, [, , tr]]) => ({ art, ing: yiyecekSozu(art)[0], tr })) },
  { ad: "Feelings", tr: "Duygular", l: Object.entries(HIS).map(([art, [ing, , tr]]) => ({ art, ing, tr: tr.replace("!", "") })) },
  { ad: "Actions", tr: "Hareketler", l: (Object.entries(EMIR) as [string, Cift][]).map(([poz, [ing, tr]]) => ({ poz, ing, tr: tr.replace("!", "") })) },
];
