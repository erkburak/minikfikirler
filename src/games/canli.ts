/** Bütün sınıfın kalkıp katıldığı, denediği ve kendi kararını verdiği oyunların turları. Ekrandaki karşılıkları canli-turlar.tsx dosyasındadır.
 *  Tasarım ilkeleri: çocuk yalnızca izlemez; seçer, tahmin eder, dener ve yanlış yolu kendisi düzeltir. Yarış ve süre baskısı yoktur. */
import { ART, artsIn } from "@/scene/art";
import { shuffle } from "@/scene/sheets";
import { cizimUrl, evet, SAYILAR } from "./varlik";

export type Komut = "zurafa" | "fare" | "kurbaga";
export type Yonu = "yukari" | "asagi" | "sag" | "sol";
export type Boya = "k" | "s" | "m" | "b";
export type Poz = { art: string; soz: string };
export type CanliRound =
  /** sec: duruşu çocuk seçer ve dans boyunca görür; değilse müzik durunca ortaya çıkar. tempo: dansın bölümleri (dakikadaki vuruş) */
  | { t: "dans"; ask: string; pozlar: Poz[]; sec: boolean; tempo: number[]; ezgi: number }
  /** ters: söylenenin tersi yapılır. lider: komutları tahtadaki çocuk verir */
  | { t: "komut"; ask: string; dizi: Komut[]; ters: boolean; sure: number; lider: boolean }
  | { t: "hece"; ask: string; art: string; hece: string[]; /** Vuruş sayısı önceden görünür */ yardim: boolean }
  | { t: "vurus"; ask: string; n: number; opts: { art: string; hece: string[] }[]; ok: number }
  | { t: "fener"; ask: string; /** Yüzde olarak konum */ nesneler: { art: string; x: number; y: number }[]; ara: number[]; cap: number }
  | { t: "perde"; ask: string; nesneler: string[]; kayip: number[]; opts: string[]; /** Perde açılınca yerler de değişir */ karis: boolean }
  /** hemen: her ok basılınca uygulanır. duraklar sırayla ziyaret edilir. */
  | { t: "kod"; ask: string; c: number; r: number; bas: [number, number]; duraklar: { art: string; x: number; y: number }[]; engel: [number, number][]; hemen: boolean }
  | { t: "tart"; ask: string; iki: [Yuk, Yuk] }
  | { t: "esitle"; ask: string; sol: Yuk[]; kg: number }
  /** hedef boşsa serbest deneme: çocuk istediği iki rengi karıştırır, `kesif` farklı renk bulununca tur biter. */
  | { t: "karisim"; ask: string; renkler: Boya[]; hedef?: string; art?: string; kac: number; kesif: number };
export type Yuk = { art: string; kg: number; /** Terazideki boyu; büyük olan her zaman ağır değildir */ boy: number };

const R = Math.random, pick = <T,>(a: readonly T[], n: number) => shuffle(a, R).slice(0, n), one = <T,>(a: readonly T[]) => a[Math.floor(R() * a.length)], times = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));

// ───── Müzik Durunca ─────
export const DUR = "Dur!", KENDI = "Şimdi herkes istediği gibi dursun!", DURDUK = "Kıpırdamadan durduk! Aferin bize.";
const TEK: Poz[] = [["agac", "Ağaç olalım."], ["yildiz", "Yıldız gibi açılalım."], ["ucak", "Kanatlarını açmış uçak olalım."], ["kelebek", "Kelebek olalım."], ["fil", "Uzun hortumlu fil olalım."], ["aslan", "Kükreyen aslan olalım."], ["top", "Top gibi yuvarlanıp duralım."], ["kus", "Tek ayak üstünde kuş olalım."], ["cicek", "Yeni açan çiçek olalım."], ["ahtapot", "Sekiz kollu ahtapot olalım."], ["at", "Şaha kalkmış at olalım."], ["penguen", "Paytak yürüyen penguen olalım."], ["maymun", "Dala uzanan maymun olalım."], ["baykus", "Kocaman gözlü baykuş olalım."], ["denizyildizi", "Kolları açık deniz yıldızı olalım."], ["semsiye", "Kocaman açılmış şemsiye olalım."]].map(([art, soz]) => ({ art, soz }));
const BIRLIKTE: Poz[] = [["ev", "İki arkadaş bir ev olalım."], ["gemi", "İki arkadaş bir gemi olalım."], ["tren", "Arka arkaya tren olalım."], ["gunes", "Birlikte kocaman bir güneş olalım."], ["masa", "İki arkadaş bir masa olalım."], ["balina", "Hep birlikte dev bir balina olalım."], ["bisiklet", "İki arkadaş bir bisiklet olalım."]].map(([art, soz]) => ({ art, soz }));

// ───── Zürafa mı, Fare mi? ─────
export const KOMUT: Record<Komut, { ad: string; soz: string; eylem: string; yon: "yukari" | "asagi" | "zipla" }> = { zurafa: { ad: "Zürafa", soz: "Zürafa!", eylem: "Uzan", yon: "yukari" }, fare: { ad: "Fare", soz: "Fare!", eylem: "Çömel", yon: "asagi" }, kurbaga: { ad: "Kurbağa", soz: "Kurbağa!", eylem: "Zıpla", yon: "zipla" } };
/** Ters oyunda yapılacak hareket */
export const TERSI: Record<Komut, Komut> = { zurafa: "fare", fare: "zurafa", kurbaga: "kurbaga" };
/** Aynı komut en çok iki kez art arda gelir; her komut en az bir kez geçer. */
export function komutDizisi(l: Komut[], n: number, r = Math.random): Komut[] { for (;;) { const d: Komut[] = []; while (d.length < n) { const k = l[Math.floor(r() * l.length)]; if (d.at(-1) !== k || d.at(-2) !== k) d.push(k); } if (l.every((k) => d.includes(k))) return d; } }

// ───── Hece Davulu ─────
/** Türkçede her hecede bir ünlü vardır; ünlüden hemen önceki ünsüz yeni heceyi başlatır. */
export function hecele(s: string): string[] {
  const U = "aeıioöuüâîû", l = [...s.toLocaleLowerCase("tr").replace(/\s+/g, "")], bas = l.flatMap((c, i) => (U.includes(c) ? [i > 0 && !U.includes(l[i - 1]) ? i - 1 : i] : [])); bas[0] = 0;
  return bas.map((b, i) => l.slice(b, bas[i + 1]).join(""));
}
const SOZCUK = ["top", "kus", "ev", "tren", "kedi", "elma", "balon", "aslan", "tavsan", "kopek", "cilek", "kitap", "balik", "cicek", "roket", "davul", "kelebek", "araba", "portakal", "otobus", "patlican", "ahtapot", "domates", "salyangoz", "kaplumbaga", "gokkusagi", "at", "tilki", "ordek", "maymun", "karpuz", "penguen", "bisiklet", "semsiye", "anahtar", "kurbaga"], H = Object.fromEntries(SOZCUK.map((a) => [a, hecele(ART[a].name)])), heceli = (...n: number[]) => SOZCUK.filter((a) => n.includes(H[a].length));

// ───── Fenerle Bul ─────
/** Bilmeceler özgündür; her birinin karşılığı tek resimdir. */
export const BILMECE: [string, string][] = [["tavsan", "Uzun kulaklıdır, havucu çok sever."], ["ari", "Vızıldar, çiçekten çiçeğe konar, bal yapar."], ["kaplumbaga", "Evini sırtında taşır, yavaş yavaş yürür."], ["balik", "Suda yaşar, kuyruğunu sallayarak yüzer."], ["davul", "Tokmakla vurunca güm güm ses çıkarır."], ["kitap", "Sayfalarının arasında masallar saklıdır."], ["balon", "Üfleyince şişer, elinden kaçarsa göğe uçar."], ["tren", "Rayların üstünde gider, vagonlarını peşinden çeker."], ["fil", "Uzun hortumu, kocaman kulakları vardır."], ["koyun", "Me der, yumuşacık yünü bizi ısıtır."], ["kedi", "Miyav der, sevilince mırıl mırıl mırlar."], ["dis_fircasi", "Sabah akşam dişlerimizi pırıl pırıl yapar."], ["roket", "Ateşler saçarak uzaya fırlar."], ["mantar", "Ormanda büyür, şapkası vardır ama başı yoktur."], ["penguen", "Buzların üstünde paytak paytak yürür."], ["sincap", "Ağaçtan ağaca atlar, fındığa bayılır."], ["semsiye", "Yağmur yağınca açılır, bizi ıslatmaz."], ["anahtar", "Cebe sığar, kilitli kapıları açar."], ["karpuz", "Dışı yeşil, içi kırmızıdır; yazın serinletir."], ["baykus", "Geceleri uyanıktır, kocaman gözleriyle bakar."], ["bisiklet", "İki tekerleği vardır, pedalı çevirince gider."]];
const FENER_EK = ["elma", "top", "ev", "cicek", "kalem", "kutu", "blok", "yaprak", "armut", "araba", "yildiz"];
/** Nesneler görünmez bir ızgaraya dağılır; üst üste binmez, yönergenin altında kalmaz. */
function dagit(l: string[]) { const c = l.length > 6 ? 4 : 3, r = 2, h = shuffle(times(c * r, (i) => i), R); return l.map((art, i) => ({ art, x: Math.round(((h[i] % c) + 0.5) * (92 / c) + 4 + (R() - 0.5) * (30 / c)), y: Math.round(39 + Math.floor(h[i] / c) * 34 + (R() - 0.5) * 9) })); }

// ───── Arıya Yol Göster ─────
export const YONLER: Record<Yonu, [number, number, string]> = { yukari: [0, -1, "Yukarı"], asagi: [0, 1, "Aşağı"], sol: [-1, 0, "Sola"], sag: [1, 0, "Sağa"] };
export const OLMADI = "Olmadı. Hangi oku değiştirelim?", YAGMUR = "Arı yağmura yakalandı. Hangi oku değiştirelim?";
/** Duraklar arasında kestirme bulunmayan yol: ok sayısı düzeye göre artar, çiçek arının dibinde durmaz. */
function kisaYol(yap: () => [number, number][], ara: number[]) { for (;;) { const y = yap(); if (ara.slice(1).every((b, k) => Math.abs(y[b][0] - y[ara[k]][0]) + Math.abs(y[b][1] - y[ara[k]][1]) === b - ara[k])) return y; } }
/** Kendini kesmeyen ve en az bir kez dönen yol */
export function kodYolu(c: number, r: number, len: number, donus = true, rnd = Math.random): [number, number][] {
  for (;;) {
    const y: [number, number][] = [[Math.floor(rnd() * c), Math.floor(rnd() * r)]], d: string[] = [];
    while (y.length <= len) { const [x, z] = y.at(-1)!, o = shuffle(Object.entries(YONLER), rnd).find(([, [a, b]]) => x + a >= 0 && z + b >= 0 && x + a < c && z + b < r && !y.some((q) => q[0] === x + a && q[1] === z + b)); if (!o) break; d.push(o[0]); y.push([x + o[1][0], z + o[1][1]]); }
    if (y.length === len + 1 && (!donus || new Set(d).size > 1)) return y;
  }
}

// ───── Kim Saklandı? ─────
export const KIM = "Kim saklandı?", KIMLER = "Kimler saklandı?";

// ───── Terazi ─────
const Y = (art: string, kg: number, boy: number): Yuk => ({ art, kg, boy });
const TAHMIN: [Yuk, Yuk][] = [[Y("fil", 30, 36), Y("kedi", 4, 25)], [Y("kitap", 4, 25), Y("yaprak", 0.2, 20)], [Y("kopek", 9, 34), Y("elma", 1, 15)], [Y("inek", 26, 36), Y("tavuk", 3, 22)], [Y("kutu", 5, 30), Y("cicek", 0.4, 21)], [Y("portakal", 2, 18), Y("kelebek", 0.1, 21)], [Y("at", 28, 36), Y("ordek", 3, 22)], [Y("karpuz", 7, 30), Y("kiraz", 0.3, 15)], [Y("penguen", 9, 32), Y("yaprak", 0.2, 20)], [Y("maymun", 9, 32), Y("muz", 1, 18)], [Y("canta", 5, 30), Y("sapka", 0.5, 24)]];
/** Büyük ama hafif olanlar: tahmin çoğu zaman yanılır, terazi gösterir. */
const SASIRTAN: [Yuk, Yuk][] = [[Y("elma", 2, 15), Y("balon", 0.2, 36)], [Y("kitap", 5, 21), Y("balon", 0.2, 36)], [Y("portakal", 2.4, 16), Y("yaprak", 0.2, 35)], [Y("kavanoz", 4, 20), Y("kar", 0.2, 35)], [Y("anahtar", 1.5, 16), Y("balon", 0.2, 36)], [Y("armut", 2, 16), Y("kelebek", 0.1, 34)], [Y("blok", 4, 20), Y("semsiye", 1, 36)]];
const YUK: Yuk[] = [Y("top", 2, 24), Y("kitap", 3, 25), Y("davul", 4, 28), Y("kutu", 5, 30), Y("tavsan", 4, 28), Y("blok", 3, 25), Y("canta", 4, 29), Y("ordek", 2, 24), Y("karpuz", 5, 30), Y("kedi", 4, 27), Y("sapka", 1, 24)];
export const TAHMIN_EVET = "Tahminimiz doğru çıktı!", TAHMIN_HAYIR = "Terazi bize başka bir şey gösterdi!", ESIT = "Eşit oldu!";

// ───── Renk Mutfağı ─────
export const BOYA: Record<Boya, [string, string]> = { k: ["Kırmızı", "#E5484D"], s: ["Sarı", "#F9CF3A"], m: ["Mavi", "#3F7FD0"], b: ["Beyaz", "#FFFFFF"] };
/** Kâsedeki renklerin (harf sırasıyla) karışımı. Oran değil, hangi renklerin bulunduğu belirler. */
export const KARISIM: Record<string, [string, string]> = { ...BOYA, ks: ["Turuncu", "#F28B36"], ms: ["Yeşil", "#4CA65A"], km: ["Mor", "#8656B0"], bk: ["Pembe", "#F28FB0"], bm: ["Açık mavi", "#9CC9F0"], bs: ["Açık sarı", "#FCEB9C"], bks: ["Açık turuncu", "#F9BE8A"], bms: ["Açık yeşil", "#A6D8A2"], bkm: ["Açık mor", "#C3A3DC"], kms: ["Kahverengi", "#8A5A3B"], bkms: ["Açık kahverengi", "#BC9376"] };
export const karistir = (l: Boya[]) => [...new Set(l)].sort().join("");
export const olduSozu = (k: string) => `${KARISIM[k][0]} oldu!`;
const RENKSIZ: Record<string, [string, string][]> = { ks: [["havuc", "Havucun"], ["portakal", "Portakalın"], ["tilki", "Tilkinin"], ["balik", "Balığın"]], ms: [["kaplumbaga", "Kaplumbağanın"], ["agac", "Ağacın"], ["kurbaga", "Kurbağanın"]], km: [["uzum", "Üzümün"], ["ahtapot", "Ahtapotun"], ["patlican", "Patlıcanın"]], bk: [["pasta", "Pastanın"], ["semsiye", "Şemsiyenin"]], bm: [["bulut", "Bulutun"], ["yunus", "Yunusun"]], kms: [["ayi", "Ayının"], ["at", "Atın"]] };

/** Söylenmesi olası öteki sözler; seslendirme listesi de buradan çıkar. */
const ile = <T extends CanliRound>(r: T, sozler: string[]): T & { sozler: string[] } => ({ ...r, sozler: [...new Set(sozler)] });
/** Bu dosyadaki oyunlardan biriyse turlarını, değilse null verir. L: 0 kolay, 1 orta, 2 zor */
export function canliTurlar(slug: string, L: number): (CanliRound & { sozler: string[] })[] | null {
  switch (slug) {
    case "muzik-durunca": {
      const p = pick(L === 2 ? [...pick(BIRLIKTE, 3), ...pick(TEK, 3)] : TEK, 6), ask = "Müzik çalınca dans edelim, durunca resimdeki gibi duralım!";
      return [...times(L ? 4 : 3, (i) => { const sec = L === 0 || (L === 1 && i % 2 === 1), pozlar = sec ? (L === 0 ? p.slice(i * 2, i * 2 + 2) : pick(p, 3)) : [p[i]]; return ile({ t: "dans", ask, pozlar, sec, tempo: L === 0 ? [104] : L === 1 ? [i % 2 ? 132 : 100] : i % 2 ? [84, 148] : [148, 84], ezgi: i }, [DUR, DURDUK, ...pozlar.map((x) => x.soz)]); }), ile({ t: "dans", ask: "Son dans! Müzik durunca herkes istediği gibi dursun.", pozlar: [{ art: "minik-dusun", soz: KENDI }], sec: false, tempo: [120], ezgi: 4 }, [DUR, KENDI])];
    }
    case "zurafa-mi-fare-mi": {
      const iki: Komut[] = ["zurafa", "fare"], uc: Komut[] = [...iki, "kurbaga"], s = [3800, 3200, 2700][L], tur = (ask: string, l: Komut[], n: number, o: Partial<Extract<CanliRound, { t: "komut" }>> = {}) => ile({ t: "komut", ask, dizi: komutDizisi(l, n, R), ters: false, sure: s, lider: false, ...o }, l.map((k) => KOMUT[k].soz));
      const A = "Zürafa deyince uzanalım, fare deyince çömelelim!", B = "Bu kez kurbağa da geldi! Kurbağa deyince zıplayalım.", C = "Şimdi tersini yapalım! Zürafa deyince çömelelim, fare deyince uzanalım.", lider = tur("Komutları şimdi tahtadaki arkadaşımız versin!", uc, 6, { lider: true });
      return L === 0 ? [tur(A, iki, 6), tur(A, iki, 8, { sure: 3300 }), lider] : L === 1 ? [tur(A, iki, 6), tur(B, uc, 9), lider] : [tur(A, iki, 6), tur(B, uc, 9), tur(C, iki, 7, { ters: true, sure: 3600 }), tur(C, iki, 8, { ters: true, sure: 3000 }), lider];
    }
    case "hece-davulu": {
      const cal = (l: string[], yardim = false) => l.map((art) => ile({ t: "hece", ask: `${ART[art].name}. Haydi davulla söyleyelim!`, art, hece: H[art], yardim }, [evet(ART[art].name)]));
      const bul = (say: number[]) => { const l = say.map((n) => one(heceli(n))), dogru = one(l), s = shuffle(l, R); return ile({ t: "vurus", ask: "Davulu dinleyelim. Hangi resmin adı böyle söylenir?", n: H[dogru].length, opts: s.map((art) => ({ art, hece: H[art] })), ok: s.indexOf(dogru) }, s.map((a) => evet(ART[a].name))); };
      return L === 0 ? cal([...pick(heceli(2), 4), one(heceli(1))], true) : L === 1 ? [...cal([one(heceli(1)), ...pick(heceli(2), 1), ...pick(heceli(3), 2)]), bul([1, 3]), bul([1, 2, 3])] : [...cal([...pick(heceli(3), 2), one(heceli(4))]), bul([1, 2, 3]), bul([2, 3, 4]), bul([1, 2, 4])];
    }
    case "fenerle-bul": {
      if (L === 2) return pick(BILMECE, 4).map(([art, soz]) => { const o = [...pick(BILMECE.map((b) => b[0]).filter((a) => a !== art), 3), ...pick(FENER_EK.filter((a) => a !== art), 3)]; return ile({ t: "fener", ask: `${soz} Fenerle bulalım!`, nesneler: dagit([art, ...o]), ara: [0], cap: 13 }, [evet(ART[art].name)]); });
      const HAY = artsIn("hayvan", "deniz", "bocek");
      return times(3, () => { const iyi = pick(HAY, L ? 4 : 3), kotu = L ? pick(FENER_EK, 3) : []; return ile({ t: "fener", ask: L ? "Karanlıkta hayvanlar saklanmış. Yalnızca onları bulalım!" : "Karanlıkta kimler saklanmış? Fenerle bulalım!", nesneler: dagit([...iyi, ...kotu]), ara: iyi.map((_, i) => i), cap: L ? 15 : 19 }, iyi.map((a) => evet(ART[a].name))); });
    }
    case "kim-saklandi": return times(5, (i) => {
      const n = [3, 4, 6][L] + (L === 1 && i > 2 ? 1 : 0), l = pick(artsIn("hayvan", "deniz", "bocek", "meyve", "tasit", "esya"), n + 2), k = L === 2 && i > 2 ? 2 : 1, kayip = pick(times(n, (j) => j), k).sort((a, b) => a - b), ek = l.slice(n, n + (L ? 2 : 1));
      return ile({ t: "perde", ask: k > 1 ? "İyi bakalım! Perde kapanınca iki arkadaş saklanacak." : "İyi bakalım! Perde kapanınca biri saklanacak.", nesneler: l.slice(0, n), kayip, opts: shuffle([...kayip.map((j) => l[j]), ...ek], R), karis: L === 2 }, [KIM, KIMLER, ...l.map((a) => evet(ART[a].name))]);
    });
    case "ariya-yol-goster": return times(5, (i) => {
      const [c, r] = ([[3, 3], [4, 3], [5, 3]] as const)[L], len = L === 0 ? 2 + (i > 2 ? 1 : 0) : L === 1 ? 3 + (i > 2 ? 1 : 0) : 5 + (i > 2 ? 1 : 0), ara = L === 2 ? [0, Math.floor(len / 2), len] : [0, len], y = kisaYol(() => kodYolu(c, r, len, L > 0 || i > 0, R), ara), bos = shuffle(times(c * r, (j) => [j % c, Math.floor(j / c)] as [number, number]).filter(([a, b]) => !y.some((q) => q[0] === a && q[1] === b)), R), D = (art: string, j: number) => ({ art, x: y[j][0], y: y[j][1] });
      return ile({ t: "kod", ask: L === 0 ? "Oklara basarak arıyı çiçeğe götürelim!" : L === 1 ? "Okları sıraya dizelim, sonra arıyı uçuralım!" : "Arı önce çiçeğe, sonra kovanına uğrasın!", c, r, bas: y[0], duraklar: L === 2 ? [D("cicek", Math.floor(len / 2)), D("kovan", len)] : [D("cicek", len)], engel: bos.slice(0, [0, 2, 3][L]), hemen: L === 0 }, L ? [OLMADI, YAGMUR] : []);
    });
    case "terazi": {
      const tart = (l: [Yuk, Yuk][]) => l.map((iki) => ile({ t: "tart", ask: "Hangisi daha ağır? Önce tahmin edelim.", iki: shuffle(iki, R) as [Yuk, Yuk] }, [TAHMIN_EVET, TAHMIN_HAYIR])), esitle = (l: Yuk[][]) => l.map((sol) => ile({ t: "esitle", ask: "Teraziyi eşitleyelim! Kaç elma gerekir?", sol, kg: sol.reduce((t, y) => t + y.kg, 0) }, [ESIT, ...SAYILAR]));
      const cift = () => { for (;;) { const l = pick(YUK, 2); if (l[0].kg + l[1].kg <= 8) return l; } };
      return L === 0 ? [...tart(pick(TAHMIN, 4)), ...tart(pick(SASIRTAN, 1))] : L === 1 ? [...tart(pick(TAHMIN, 1)), ...tart(pick(SASIRTAN, 1)), ...esitle(pick(YUK, 3).map((y) => [y]))] : [...tart(pick(SASIRTAN, 1)), ...esitle([[one(YUK)], cift(), cift()])];
    }
    case "renk-mutfagi": {
      const uc: Boya[] = ["k", "s", "m"], hedefli = (k: string, renkler: Boya[]) => { const [art, kimin] = one(RENKSIZ[k]); return ile({ t: "karisim", ask: `${kimin} rengi kaçmış! ${KARISIM[k][0]} boya yapalım.`, renkler, hedef: k, art, kac: k.length, kesif: 0 }, [olduSozu(k), evet(ART[art].name)]); }, serbest = ile({ t: "karisim", ask: "İki renk seçip karıştıralım. Bakalım ne olacak?", renkler: uc, kac: 2, kesif: 3 }, ["ks", "ms", "km"].map(olduSozu));
      const olasi = (l: ReturnType<typeof hedefli>) => ({ ...l, sozler: [...new Set([...l.sozler, ...sonuclar(l.renkler, l.kac).map(olduSozu)])] });
      return L === 0 ? [serbest, ...pick(["ks", "ms", "km"], 2).map((k) => olasi(hedefli(k, uc)))] : L === 1 ? [serbest, ...pick(["ks", "ms", "km"], 2).map((k) => olasi(hedefli(k, uc))), olasi(hedefli("bk", [...uc, "b"]))] : [...shuffle(["ks", "ms", "km", "bk", "bm"], R).slice(0, 3).map((k) => olasi(hedefli(k, [...uc, "b"]))), olasi(hedefli("kms", [...uc, "b"]))];
    }
    default: return null;
  }
}
/** Seçilebilecek bütün karışımların sonuçları (aynı renk iki kez konmaz) */
export function sonuclar(l: Boya[], n: number): string[] { let s: Boya[][] = [[]]; for (let i = 0; i < n; i++) s = s.flatMap((x) => l.filter((b) => !x.includes(b)).map((b) => [...x, b])); return [...new Set(s.map(karistir))]; }
/** Tur başlarken indirilecek çizimler */
export function canliResimler(r: CanliRound): string[] {
  const u = (...l: string[]) => l.map((a) => cizimUrl(a, { yedek: "yildiz" }));
  switch (r.t) {
    case "dans": return u("minik-sevin", ...r.pozlar.map((p) => p.art)); case "komut": return u(...new Set(r.dizi)); case "hece": return u("davul", r.art); case "vurus": return u("davul", ...r.opts.map((o) => o.art));
    case "fener": return [...u(...r.nesneler.map((n) => n.art)), ...r.ara.map((i) => cizimUrl(r.nesneler[i].art, { golge: true }))]; case "perde": return u(...r.nesneler, ...r.opts); case "kod": return u("ari", "yagmur", ...r.duraklar.map((d) => d.art));
    case "tart": return u(...r.iki.map((y) => y.art)); case "esitle": return u("elma", ...r.sol.map((y) => y.art)); case "karisim": return r.art ? [...u(r.art), cizimUrl(r.art, { cizgi: true })] : [];
  }
}
