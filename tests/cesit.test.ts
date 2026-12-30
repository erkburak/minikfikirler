import { describe, expect, it } from "vitest";
import { BOS, cesitle, izler, siradakiZemin, type Bellek } from "@/games/cesit";
import { GAMES } from "@/games/catalog";
import { makeRounds } from "@/games/engine";
import { BAGLI, hasLab, labRounds } from "@/games/lab";
import type { Level, Round } from "@/games/engine";

/** Sınama her koşuda aynı sonucu versin diye tohumlu rastgelelik. */
const zar = (t: number) => () => { t |= 0; t = (t + 0x6d2b79f5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const oyna = (uret: () => Round[], kez: number, bagli = false) => { const r = zar(7), l: Round[][] = []; let b: Bellek = BOS; for (let i = 0; i < kez; i++) { const c = cesitle(uret, b, bagli, 16, r); l.push(c.turlar); b = c.bellek; } return l; };
const ayni = (l: Round[][]) => { let n = 0, t = 0; l.slice(1).forEach((x, i) => { const once = new Set(l[i].map((y) => izler(y).tam)); for (const y of x) { t++; if (once.has(izler(y).tam)) n++; } }); return n / t; };
const DUZEY: Level[] = ["36-48", "48-60", "60-72"];

describe("her tekrarda farklı oyun", () => {
  it("bir önceki oyundaki sorular yeniden gelmez", () => {
    for (const [slug, d] of [["golge-eslestirme", "48-60"], ["renkleri-bul", "36-48"], ["eksik-parca", "60-72"], ["terazi", "48-60"], ["hafiza-kartlari", "60-72"]] as const) { expect(GAMES.some((g) => g.slug === slug), slug).toBe(true); expect(ayni(oyna(() => makeRounds(slug, d), 12)), slug).toBeLessThan(0.1); }
    for (const [slug, d] of [["ozellik-dedektifi", "60-72"], ["once-ve-sonra", "48-60"], ["mevsimleri-ayir", "48-60"], ["satir-satir-tara", "60-72"]] as const) { const r = zar(5); expect(ayni(oyna(() => labRounds(slug, d, r), 12)), slug).toBeLessThan(0.05); }
  });
  it("tur sayısı ve zorluk sırası korunur", () => {
    for (const slug of GAMES.map((g) => g.slug).filter((s) => !hasLab(s))) for (const d of DUZEY) { const once = makeRounds(slug, d); for (const l of oyna(() => makeRounds(slug, d), 3)) { expect(l.length, slug).toBe(once.length); expect(l.map((x) => x.t).sort(), slug).toEqual(once.map((x) => x.t).sort()); } }
  });
  it("birbirine bağlı turlar aynı oyundan gelir", () => {
    expect(BAGLI.has("kurali-degistir")).toBe(true);
    for (const l of oyna(() => labRounds("kurali-degistir", "60-72"), 8, true)) { const ad = (r: Round) => (r.t === "grupla" ? r.items.map((x) => x.pic.label).sort() : []); expect(l).toHaveLength(2); expect(new Set(ad(l[0]).concat(ad(l[1]))).size).toBeLessThanOrEqual(4); }
  });
  it("arka plan ilk oyunda oyunun kendi zemini, sonra her seferinde başkadır", () => { const z = Array.from({ length: 9 }, (_, i) => siradakiZemin("hafiza-oyunlari", i)); expect(new Set(z).size).toBe(9); expect(siradakiZemin("hafiza-oyunlari", 9)).toBe(z[0]); });
  it("bozuk ya da eski bellek oyunu durdurmaz", () => { expect(cesitle(() => makeRounds("golge-eslestirme", "36-48"), { n: 3, g: { "?": 2 } }).turlar.length).toBeGreaterThan(0); });
});
