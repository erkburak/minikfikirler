import { describe, expect, it } from "vitest";
import { ACIK_OYUNLAR, GAMES } from "@/games/catalog";
import { LEVELS, makeRounds, type Level } from "@/games/engine";
import { bingoSozu, EMIR, ingMi, ingResimler, ingSozler, SOZLUK } from "@/games/ingilizce";
import { belir, cizelge, SARKILAR, sarkiBul, type Sarki } from "@/games/sarkilar";
import { en, gecer, ingilizceMi, okunacak, okunus, ozet, parca, yalin } from "@/games/varlik";
import { SOZLER } from "@/server/oyun-varlik";
import { POZ } from "@/games/figur";
import { ING_HAFTA, ING_YAS } from "@/content/ingilizce";
import { ART } from "@/scene/art";
import { ingOynanir } from "./ingilizce-ortak";

const OYUNLAR = GAMES.filter((g) => g.cat === "ingilizce-oyunlar"), YASLAR = Object.keys(LEVELS) as Level[], sarkilar = Object.entries(SARKILAR) as [string, Sarki][];

describe("İngilizce şarkılar", () => {
  it.each(sarkilar)("%s: her hecenin bir notası vardır, akorlar ezgiyle aynı uzunluktadır", (_, s) => {
    for (const d of s.dizeler) { const n = d.nota.reduce((t, [, v]) => t + v, 0), a = d.akor.reduce((t, [, v]) => t + v, 0); expect(d.hece.length, d.en).toBe(d.nota.length); expect(a, d.en).toBeCloseTo(n); expect(d.nota.every(([x, v]) => Number.isFinite(x) && v > 0), d.en).toBe(true); Object.keys(d.an ?? {}).forEach((k) => expect(+k).toBeLessThan(d.hece.length)); expect(d.hece.join("").trim().replace(/[^a-z]/gi, "").toLowerCase()).toBe(d.en.replace(/[^a-z]/gi, "").toLowerCase()); expect(d.tr.length).toBeGreaterThan(1); }
  });
  it.each(sarkilar)("%s: çocuk sesine uygun aralıkta ve kısadır", (_, s) => {
    const c = cizelge(s, s.tempo), hz = c.anlar.map((a) => a.hz); expect(Math.min(...hz)).toBeGreaterThan(250); expect(Math.max(...hz)).toBeLessThan(600); expect(c.son).toBeGreaterThan(12); expect(c.son).toBeLessThan(60); c.anlar.forEach((a, i) => i && expect(a.t).toBeGreaterThan(c.anlar[i - 1].t)); expect(c.anlar[0].t).toBeCloseTo((4 * 60) / s.tempo);
  });
  it("söylenen sayı ile gösterilen parmak aynı anda değişir", () => {
    for (const k of ["bes", "on", "geri"]) { const s = sarkiBul(k), soz = cizelge(s, s.tempo).anlar.filter((a) => a.soz); expect(soz.length).toBeGreaterThan(3); for (const a of soz) { const i = ["One!", "Two!", "Three!", "Four!", "Five!", "Six!", "Seven!", "Eight!", "Nine!", "Ten!"].indexOf(yalin(a.soz!)) + 1; expect(belir(s, a.dize, a.hece).p, `${k} ${a.soz}`).toBe(i); } }
    const say = (k: string) => new Set(cizelge(sarkiBul(k), 90).anlar.flatMap((a) => a.soz ?? [])); expect(say("bes").size).toBe(5); expect(say("on").size).toBe(10); expect(say("geri").size).toBe(10);
  });
  it("yavaş söylenince bütün şarkı aynı oranda uzar", () => { const s = sarkiBul("bes"), a = cizelge(s, 100), b = cizelge(s, 50); expect(b.son).toBeCloseTo(a.son * 2); expect(b.anlar).toHaveLength(a.anlar.length); });
});

describe("İngilizce oyunlar", () => {
  it("sekiz oyun üç yaş grubunda da sonuna kadar oynanır", () => {
    expect(OYUNLAR).toHaveLength(8);
    for (const g of OYUNLAR) for (const y of YASLAR) for (let i = 0; i < 60; i++) { const l = makeRounds(g.slug, y); expect(l.length, g.slug).toBeGreaterThan(1); for (const r of l) { expect(ingMi(r), `${g.slug} ${r.t}`).toBe(true); if (ingMi(r)) { ingOynanir(r); expect(r.sozler).toEqual(ingSozler(r)); expect(ingResimler(r).every((u) => u.startsWith("/api/oyun-varlik/cizim/")), JSON.stringify(ingResimler(r))).toBe(true); } } }
  });
  it("yönerge Türkçedir, öğretilen söz İngilizcedir ve her zaman Türkçesiyle birlikte yazılır", () => {
    for (const g of OYUNLAR) for (const y of YASLAR) for (const r of makeRounds(g.slug, y)) if (ingMi(r)) { expect(ingilizceMi(r.ask)).toBe(false); expect(r.ask).toMatch(/[!?]$/); expect(ingSozler(r).some(ingilizceMi), r.t).toBe(true); }
    for (const [ing, tr] of [...Object.values(EMIR), ...["kedi", "fil"].map((x) => bingoSozu("hayvan", x)), bingoSozu("sayi", "3"), bingoSozu("renk", "Red")]) { expect(ing).not.toMatch(/[çğıöşüÇĞİÖŞÜ]/); expect(tr.length).toBeGreaterThan(1); }
    expect(bingoSozu("hayvan", "fil")[0]).toBe("An elephant!"); expect(bingoSozu("hayvan", "kedi")[0]).toBe("A cat!");
  });
  it("yalnızca Parmak Sayma Şarkısı üye olmadan oynanır", () => { expect([...ACIK_OYUNLAR]).toEqual(["parmak-sayma-sarkisi"]); expect(GAMES.some((g) => ACIK_OYUNLAR.has(g.slug))).toBe(true); });
  it("sözcük sayfasındaki her sözün sesi ve çizimi listededir", () => {
    const l = new Set(SOZLER.map((s) => s.metin)); for (const k of SOZLUK) for (const x of k.l) { expect(l.has(en(x.ing)), x.ing).toBe(true); if (x.art) expect(ART[x.art], x.art).toBeTruthy(); expect(x.tr, x.ing).toBeTruthy(); if (x.poz) expect(POZ[x.poz], x.poz).toBeTruthy(); }
  });
});

it("tanıtım sayfası yalnızca var olan oyunları anar", () => { const s = new Set(OYUNLAR.map((g) => g.slug)); for (const x of [...ING_HAFTA.map(([, g]) => g), ...ING_YAS.flatMap((y) => y.sluglar)]) expect(s.has(x), x).toBe(true); });
it("her hareketin ve şarkı işaretinin çizimi vardır", () => { for (const k of Object.keys(EMIR)) expect(POZ[k], k).toBeTruthy(); for (const [ad, s] of sarkilar) if (!/^(bes|on|geri)$/.test(ad)) for (const d of s.dizeler) for (const a of Object.values(d.an ?? {})) if (a.poz) expect(POZ[a.poz], a.poz).toBeTruthy(); });

describe("İngilizce sözlerin seslendirilmesi", () => {
  it("İngilizce söz Türkçe okunuş kurallarından geçmez", () => {
    expect(okunacak(en("Touch your 2 ears!"), { ears: "x", your: "y" })).toBe("Touch your 2 ears!"); expect(okunus(en("One!"))).toBe("One!"); expect(gecer(en("A cat!"), "cat")).toBe(false); expect(parca(en("Bye-bye, see you!"))).toHaveLength(1);
    expect(ozet(en("Fil"))).not.toBe(ozet("Fil"));
  });
  it("ses listesinde her sözün dili bellidir", () => { const i = SOZLER.filter((s) => s.dil === "en"); expect(i.length).toBeGreaterThan(80); for (const s of i) { expect(s.okunan).toBe(yalin(s.metin)); expect(s.okunan).not.toMatch(/[|çğışÇĞİŞ]/); } expect(SOZLER.filter((s) => s.dil === "tr").some((s) => s.metin.includes("|"))).toBe(false); });
});
