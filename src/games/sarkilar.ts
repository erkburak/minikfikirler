/** İngilizce şarkılar. Ezgiler herkesin bildiği, 19. yüzyıldan ya da daha eski anonim ezgilerdir (Twinkle, Frère Jacques, London Bridge, Mary Had a Little Lamb); sözler minikfikirler için yazıldı.
 *  Her hece bir notaya denk gelir (sınama bakar). Notalar ana sese göre yarım sesle, süreler vuruşla yazılır. */
import { en } from "./varlik";

export type Bel = { /** Gösterilen parmak sayısı */ p?: number; /** Çocuğun yaptığı hareket */ poz?: string; /** Minik'in yüzü */ yuz?: string };
export type Dize = { en: string; tr: string; hece: string[]; nota: [ses: number, vurus: number][]; /** [akorun kökü, vuruş] */ akor: [number, number][]; /** Hece sırası → o anda ekranda olan */ an?: Record<number, Bel> };
export type Sarki = { ad: string; ezgi: string; ana: number; /** Dakikadaki vuruş */ tempo: number; dizeler: Dize[] };

const D = 293.66, F = 349.23;
/** "Wig-gle wig-gle fin-gers": sözcük boşlukla, hece tireyle ayrılır; gösterilen metinde tire kalkar. */
const hecele = (s: string) => s.split(" ").flatMap((w) => w.split("-").map((h, i, l) => (i < l.length - 1 ? h : `${h} `)));
const dize = (s: string, tr: string, ses: number[], vurus: number[], akor: [number, number][], an?: Record<number, Bel>): Dize => ({ en: s.replace(/-/g, "").replace(/_/g, "-"), tr, hece: hecele(s).map((h) => h.replace(/_/g, "-")), nota: ses.map((n, i) => [n, vurus[i]]), akor, an });
/** Twinkle: A çıkar, B iner, C orta bölüm */
const T = [1, 1, 1, 1, 1, 1, 2], tA = [0, 0, 7, 7, 9, 9, 7], tB = [5, 5, 4, 4, 2, 2, 0], tC = [7, 7, 5, 5, 4, 4, 2];
const aA: [number, number][] = [[0, 2], [0, 2], [5, 2], [0, 2]], aB: [number, number][] = [[5, 2], [0, 2], [7, 2], [0, 2]], aC: [number, number][] = [[0, 2], [5, 2], [0, 2], [7, 2]];
/** London Bridge ve Mary Had a Little Lamb: 7, 3, 3, 7 heceli dizeler ve kapanış */
const L1 = [7, 9, 7, 5, 4, 5, 7], L1v = [1.5, 0.5, 1, 1, 1, 1, 2], M1 = [4, 2, 0, 2, 4, 4, 4];
const london = (a: string, b: string, c: string, tr: [string, string, string], an: [Record<number, Bel>?, Record<number, Bel>?, Record<number, Bel>?] = []): Dize[] => [
  dize(a, tr[0], L1, L1v, [[0, 4], [0, 4]], an[0]), dize(b, tr[1], [2, 4, 5], [1, 1, 2], [[7, 4]], an[1]), dize(b, tr[1], [4, 5, 7], [1, 1, 2], [[0, 4]], an[1]), dize(a, tr[0], L1, L1v, [[0, 4], [0, 4]], an[0]), dize(c, tr[2], [2, 7, 4, 0], [2, 2, 1, 3], [[7, 4], [0, 4]], an[2]),
];
const mary = (a: string, b: string, c: string, tr: [string, string, string], an: [Record<number, Bel>?, Record<number, Bel>?, Record<number, Bel>?] = []): Dize[] => [
  dize(a, tr[0], M1, T, [[0, 4], [0, 4]], an[0]), dize(b, tr[1], [2, 2, 2], [1, 1, 2], [[7, 4]], an[1]), dize(b, tr[1], [4, 7, 7], [1, 1, 2], [[0, 4]], an[1]), dize(a, tr[0], M1, [1, 1, 1, 1, 1, 1, 1], [[0, 7]], an[0]), dize(c, tr[2], [4, 2, 2, 4, 2, 0], [1, 1, 1, 1, 1, 4], [[0, 1], [7, 4], [0, 4]], an[2]),
];
const say4 = { 0: { p: 1 }, 1: { p: 2 }, 2: { p: 3 }, 3: { p: 4 } }, iki = (d: Dize) => [d, d];

/** Merhaba Şarkısı'nın son dizesi duyguya göre değişir. [İngilizcesi, hecesi, Türkçesi] */
export const HIS: Record<string, [string, string, string]> = { mutlu: ["I am happy!", "I am hap-py!", "Mutluyum!"], uzgun: ["I am so sad!", "I am so sad!", "Çok üzgünüm!"], kizgin: ["I am angry!", "I am an-gry!", "Kızgınım!"], saskin: ["I am surprised!", "I am sur-prised!", "Şaşırdım!"], korkmus: ["I am so scared!", "I am so scared!", "Çok korktum!"], sakin: ["I am so calm!", "I am so calm!", "Çok sakinim!"] };
export const SARKILAR = {
  bes: { ad: "One, Two, Three, Four", ezgi: "Frère Jacques", ana: F, tempo: 92, dizeler: [
    ...iki(dize("One, two, three, four!", "Bir, iki, üç, dört!", [0, 2, 4, 0], [1, 1, 1, 1], [[0, 2], [0, 2]], say4)),
    ...iki(dize("Num-ber five!", "Beş numara!", [4, 5, 7], [1, 1, 2], [[0, 4]], { 0: { p: 4 }, 2: { p: 5 } })),
    ...iki(dize("Wig-gle, wig-gle, fin-gers!", "Kıpır kıpır parmaklar!", [7, 9, 7, 5, 4, 0], [0.5, 0.5, 0.5, 0.5, 1, 1], [[0, 4]], { 0: { p: 5, poz: "kipir" } })),
    ...iki(dize("Say good-bye!", "Hoşça kal de!", [0, -5, 0], [1, 1, 2], [[0, 1], [7, 1], [0, 2]], { 0: { p: 5, poz: "salla" } })),
  ] },
  on: { ad: "Ten Fingers", ezgi: "Twinkle Twinkle", ana: D, tempo: 100, dizeler: [
    dize("One and two and three and four,", "Bir ve iki, üç ve dört,", tA, T, aA, { 0: { p: 1 }, 2: { p: 2 }, 4: { p: 3 }, 6: { p: 4 } }),
    dize("Show me five and count some more!", "Beşi göster, saymaya devam!", tB, T, aB, { 2: { p: 5 } }),
    dize("Six and sev-en, eight and nine,", "Altı, yedi, sekiz, dokuz,", tC, T, aC, { 0: { p: 6 }, 2: { p: 7 }, 4: { p: 8 }, 6: { p: 9 } }),
    dize("All ten fin-gers, yours and mine!", "On parmağın hepsi, senin ve benim!", tC, T, aC, { 1: { p: 10 } }),
    dize("Wig-gle, wig-gle, wave hel-lo,", "Kıpır kıpır, merhaba de,", tA, T, aA, { 0: { p: 10, poz: "kipir" }, 4: { p: 10, poz: "salla" } }),
    dize("Down, down, down and down they go!", "Aşağı, aşağı, iniyorlar!", tB, T, aB, { 0: { p: 7 }, 1: { p: 5 }, 2: { p: 3 }, 4: { p: 1 }, 6: { p: 0 } }),
  ] },
  geri: { ad: "Good Night, Fingers", ezgi: "Twinkle Twinkle", ana: D, tempo: 84, dizeler: [
    dize("Ten, nine, eight and sev-en, six,", "On, dokuz, sekiz, yedi, altı,", tA, T, aA, { 0: { p: 10 }, 1: { p: 9 }, 2: { p: 8 }, 4: { p: 7 }, 6: { p: 6 } }),
    dize("Five, four, three and two and one.", "Beş, dört, üç, iki ve bir.", tB, T, aB, { 0: { p: 5 }, 1: { p: 4 }, 2: { p: 3 }, 4: { p: 2 }, 6: { p: 1 } }),
    dize("Fold your fin-gers one by one,", "Parmaklarını birer birer kapat,", tC, T, aC, { 4: { p: 0 } }),
    dize("Now the count-ing song is done!", "Sayma şarkısı bitti!", tC, T, aC, { 0: { p: 0 } }),
    dize("Good night, fin-gers, sleep, sleep tight,", "İyi geceler parmaklar, uyuyun,", tA, T, aA, { 0: { p: 0, poz: "uyu" } }),
    dize("Good night, fin-gers, good, good night!", "İyi geceler, iyi geceler!", tB, T, aB, { 0: { p: 0, poz: "uyu" } }),
  ] },
  dokun: { ad: "Touch Your Nose", ezgi: "Mary Had a Little Lamb", ana: F, tempo: 96, dizeler: [
    ...mary("Touch your head and touch your nose,", "touch your nose,", "and turn a-round and stop!", ["Başına dokun, burnuna dokun,", "burnuna dokun,", "dön kendi etrafında ve dur!"], [{ 0: { poz: "bas" }, 4: { poz: "burun" } }, { 0: { poz: "burun" } }, { 1: { poz: "don" }, 5: { poz: "dur" } }]),
    ...mary("Touch your knees and touch your toes,", "touch your toes,", "and jump, jump, jump and stop!", ["Dizine dokun, ayağına dokun,", "ayağına dokun,", "zıpla, zıpla, zıpla ve dur!"], [{ 0: { poz: "diz" }, 4: { poz: "ayak" } }, { 0: { poz: "ayak" } }, { 1: { poz: "zipla" }, 5: { poz: "dur" } }]),
  ] },
  hosca: { ad: "Goodbye Song", ezgi: "London Bridge", ana: D, tempo: 108, dizeler: london("Bye-_bye, bye-_bye, see you soon,", "see you soon,", "thank you, chil-dren!", ["Hoşça kalın, görüşürüz,", "görüşürüz,", "teşekkürler çocuklar!"], [{ 0: { poz: "salla" } }, { 0: { poz: "salla" } }, { 0: { yuz: "mutlu" } }]) },
  ...(Object.fromEntries(Object.entries(HIS).map(([k, [, h, tr]]) => [`merhaba-${k}`, { ad: "Hello Song", ezgi: "London Bridge", ana: D, tempo: 108, dizeler: london("Hel-lo, hel-lo, how are you?", "How are you?", h, ["Merhaba, merhaba, nasılsın?", "Nasılsın?", tr], [{ 0: { poz: "salla" } }, { 0: { poz: "salla" } }, { 0: { yuz: k } }]) }])) as Record<`merhaba-${string}`, Sarki>),
} satisfies Record<string, Sarki>;
export type SarkiAdi = keyof typeof SARKILAR;
export const sarkiBul = (k: string): Sarki => (SARKILAR as Record<string, Sarki>)[k];

/** Şarkıda geçen sayılar, kaydı varsa tam vuruşunda söylenir. */
const SAYI = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
export type An = { /** Başlangıç, saniye */ t: number; sure: number; hz: number; dize: number; hece: number; /** Vuruşunda söylenen sözcük */ soz?: string };
export type Cizelge = { anlar: An[]; akorlar: { t: number; sure: number; kok: number }[]; vuruslar: number[]; son: number; /** Bir vuruşun süresi */ v: number };
/** Şarkıyı saniyelere döker. Baştaki `giris` vuruşunda yalnızca tempo duyulur. `bas`: başlanacak dize. */
export function cizelge(s: Sarki, tempo: number, bas = 0, giris = 4): Cizelge {
  const v = 60 / tempo, hz = (n: number) => s.ana * 2 ** (n / 12), anlar: An[] = [], akorlar: Cizelge["akorlar"] = []; let t = giris * v, a = giris * v;
  s.dizeler.forEach((d, i) => { if (i < bas) return; let son = "", k = 0; for (const [j, h] of d.hece.entries()) { son += h; const tam = h.endsWith(" "), w = son.replace(/[^A-Za-z]/g, ""), x = SAYI.findIndex((q) => q.toLowerCase() === w.toLowerCase()); anlar.push({ t, sure: d.nota[j][1] * v, hz: hz(d.nota[j][0]), dize: i, hece: j }); t += d.nota[j][1] * v; if (tam) { if (x >= 0 && d.an?.[k]?.p === x + 1) anlar[anlar.length - 1 - (j - k)].soz = en(`${SAYI[x]}!`); son = ""; k = j + 1; } } for (const [n, u] of d.akor) { akorlar.push({ t: a, sure: u * v, kok: n }); a += u * v; } });
  return { anlar, akorlar, vuruslar: Array.from({ length: Math.round(t / v) }, (_, i) => i * v), son: t, v };
}
/** Verilen anda ekranda ne olmalı: bu heceye kadarki son işaret (önceki dizelerden de sürer). */
export function belir(s: Sarki, di: number, h: number): Bel { let b: Bel = {}; for (let i = 0; i <= di; i++) for (const [k, x] of Object.entries(s.dizeler[i].an ?? {})) if (i < di || +k <= h) b = x; return b; }
export const sarkiSozleri = (k: string) => [...new Set(sarkiBul(k).dizeler.map((d) => en(ilkBuyuk(d.en))))];
/** Tek başına okunan dize büyük harfle başlar, sonu ünlemle biter. */
export const ilkBuyuk = (s: string) => { const t = s.replace(/[,.]$/, "!"); return t[0].toUpperCase() + t.slice(1); };
export const okunanDize = (d: Dize) => en(ilkBuyuk(d.en));
