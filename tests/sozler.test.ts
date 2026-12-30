import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GAMES } from "@/games/catalog";
import { LAB, labRounds } from "@/games/lab";
import { LAB_SEED } from "@/games/lab-catalog";
import { LEVELS, makeRounds, type Level, type Round } from "@/games/engine";
import { parca } from "@/games/varlik";
/** Oyunların söylediği her cümle ses listesinde bulunmalı. Metin değişince: npm run soz:liste */
const yaslar = Object.keys(LEVELS) as Level[], sozler = (r: Round) => [r.t === "sec" ? r.say : r.ask, ...(r.t === "sec" && r.why ? [r.why] : []), ...(r.t === "sohbet" ? r.sor : []), ...(r.t === "sirala" && r.tell ? r.steps.map((s) => s.label) : []), ...(r.sozler ?? [])].flatMap(parca);
/** Oyun bitince Minik'in sorduğu soru da listededir. */
const topla = (tur: number) => { const s = new Set<string>([...GAMES, ...LAB_SEED].map((g) => g.guide.sorular[0])); for (const y of yaslar) for (let i = 0; i < tur; i++) { for (const g of GAMES) makeRounds(g.slug, y).forEach((r) => sozler(r).forEach((x) => s.add(x))); for (const l of Object.keys(LAB)) labRounds(l, y).forEach((r) => sozler(r).forEach((x) => s.add(x))); } return s; };
const YOL = "src/games/sozler.json";
if (process.env.SOZ_YAZ) it("listeyi yazar", () => { const l = [...topla(900)].sort((a, b) => a.localeCompare(b, "tr")); writeFileSync(YOL, JSON.stringify(l, null, 0).replace(/","/g, '",\n"') + "\n"); console.log(l.length, "söz,", l.join("").length, "harf"); }, 120_000);
else describe("Oyun sesleri", () => {
  it("oyunlarda geçen bütün sözler listede", () => { const l = new Set(JSON.parse(readFileSync(YOL, "utf8")) as string[]); expect([...topla(60)].filter((x) => !l.has(x))).toEqual([]); }, 30_000);
  it("oyun sonu sorusu kısadır, soru sorar ve bölünmeden okunur", () => { for (const g of [...GAMES, ...LAB_SEED]) { const s = g.guide.sorular[0]; expect(s, g.slug).toMatch(/\?$/); expect(s.length, s).toBeLessThan(60); expect(s, g.slug).not.toMatch(/^(Bu|Buna|Burada|Bunun)\b/); expect(parca(s)).toEqual([s]); } });
  it("iki bölümlü yönergeler anlamlı yerden bölünür", () => { expect(parca("Sepete 3 elma, 2 armut koyalım")).toEqual(["Sepete 3 elma,", "2 armut koyalım"]); expect(parca("Önce kedi, sonra top")).toEqual(["Önce kedi,", "sonra top"]); expect(parca("Önce ne oldu? Sırayla dokunalım")).toHaveLength(1); expect(parca("Sepete 3 elma koyalım")).toHaveLength(1); });
});
