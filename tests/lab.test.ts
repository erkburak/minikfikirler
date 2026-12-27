import { describe, expect, it } from "vitest";
import { LAB, labRounds, labSheet, SAYFA_NO } from "@/games/lab";
import type { Level, Pic, Round } from "@/games/engine";
import { GAMES, GAME_CATS } from "@/games/catalog";
import { LAB_CATS, LAB_SEED } from "@/games/lab-catalog";
import { SKILL_AREAS } from "@/content/types";
import { ART } from "@/scene/art";
import { buildSheet, rng } from "@/scene/sheets";
import { sceneSchema } from "@/scene/schema";
import { textLines } from "@/scene/draw";

const AGES: Level[] = ["36-48", "48-60", "60-72"], sig = (p: Pic) => JSON.stringify({ ...p, label: p.text ?? "" }), KONUMLU = ["farklari-kesfet", "satir-satir-tara", "nesne-oruntusu"];
function solvable(slug: string, r: Round) {
  expect(r.ask.length).toBeGreaterThan(5); expect(r.ask).not.toMatch(/undefined|NaN/);
  if (r.t === "sec") {
    expect(r.ok.length).toBeGreaterThan(0); expect(r.ok.length).toBeLessThan(r.opts.length); expect(new Set(r.ok).size).toBe(r.ok.length);
    if (!KONUMLU.includes(slug)) { const good = new Set(r.ok.map((i) => sig(r.opts[i]))); r.opts.forEach((o, i) => { if (!r.ok.includes(i)) expect(good.has(sig(o)), r.ask).toBe(false); }); }
    if (r.ok.length === 1 && r.opts.length <= 4 && slug !== "farkli-olani-bul") expect(new Set(r.opts.map(sig)).size, r.ask).toBe(r.opts.length);
  } else if (r.t === "esle") { expect([...r.key].sort()).toEqual(r.left.map((_, i) => i)); expect(new Set(r.left.map(sig)).size).toBe(r.left.length); expect(new Set(r.right.map(sig)).size).toBe(r.right.length); }
  else if (r.t === "grupla") r.bins.forEach((_, b) => expect(r.items.some((x) => x.bin === b)).toBe(true));
  else if (r.t === "sirala") { const n = r.steps.length + (r.ek?.length ?? 0); expect([...r.order].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i)); expect(new Set([...r.steps, ...(r.ek ?? [])].map((p) => sig(p) + p.label)).size).toBe(n); }
}
describe("Laboratuvar etkinlikleri", () => {
  for (const slug of Object.keys(LAB)) {
    it(`${slug}: her yaşta çözülebilir`, () => { for (const l of AGES) for (let k = 0; k < 40; k++) { const rs = labRounds(slug, l); expect(rs.length).toBeGreaterThan(0); expect(rs.length).toBeLessThanOrEqual(6); rs.forEach((r) => solvable(slug, r)); } });
    it(`${slug}: yaşlar yalnızca soru sayısıyla ayrılmaz`, () => { const kind = (l: Level) => labRounds(slug, l, rng(3)).map((r) => [r.t, r.t === "sec" ? [r.opts.length, r.ok.length, !!r.show, r.opts[0].flip !== undefined, r.opts[0].rot !== undefined] : r.t === "grupla" ? r.bins.map((b) => b.name) : r.t === "esle" ? r.left.length : r.t === "sirala" ? [r.steps.length, r.ek?.length] : 0, r.ask.replace(/\d/g, "")].join("|"))[0]; expect(new Set(AGES.map(kind)).size).toBe(3); });
    it(`${slug}: baskı sayfası A4'e sığar`, () => { for (const l of AGES) for (let no = 1; no <= SAYFA_NO; no++) {
      const s = buildSheet(labSheet(slug, l, no), "Deneme etkinliği"); expect(sceneSchema.safeParse(s).success).toBe(true); expect(s.pages.length).toBeGreaterThan(0); expect(s.pages.length).toBeLessThanOrEqual(slug === "yapboz-ustasi" || slug === "parca-butun-iliskisi" || slug === "esini-ara" ? 3 : 2);
      expect(JSON.stringify(buildSheet(labSheet(slug, l, no), "Deneme etkinliği"))).not.toMatch(/undefined|NaN|null/);
      for (const p of s.pages) for (const e of p.els) { const w = `${slug} ${l} ${no} ${e.t} ${"text" in e ? e.text : ""} ${Math.round(e.x)},${Math.round(e.y)},${Math.round(e.w)},${Math.round(e.h)}`; expect(e.x, w).toBeGreaterThanOrEqual(20); expect(e.x + e.w, w).toBeLessThanOrEqual(s.w - 20); expect(e.y, w).toBeGreaterThanOrEqual(18); expect(e.y + e.h, w).toBeLessThanOrEqual(s.h - 14); if (e.t === "text") { expect(e.size, w).toBeGreaterThanOrEqual(8); expect(textLines(e).length).toBeGreaterThan(0); } }
    } });
  }
  it("aynı sayfa numarası hep aynı sayfayı verir, başka numara başka örnek üretir", () => { const f = (n: number) => JSON.stringify(labSheet("hedefi-bul", "48-60", n)); expect(f(2)).toBe(f(2)); expect(f(2)).not.toBe(f(3)); });
  it("örüntü bozan tek yerdedir ve düzeltilince örüntü tamamlanır", () => { for (let k = 0; k < 80; k++) for (const r of labRounds("nesne-oruntusu", "48-60")) { if (r.t !== "sec") throw new Error(); const a = r.opts.map((o) => o.art); const bad = a.flatMap((_, i) => { const c = [...a]; c[i] = a[i] === a[0] ? a.find((x) => x !== a[0]) : a[0]; return c.every((x, j) => j < 2 || x === c[j - 2]) ? [i] : []; }); expect(bad).toEqual(r.ok); } });
  it("örüntüde yalnızca bir seçenek kuralı sürdürür", () => { for (const [s, l] of [["renk-oruntusu", "60-72"], ["renk-oruntusu", "48-60"], ["sekil-oruntusu", "48-60"], ["nesne-oruntusu", "36-48"]] as const) for (let k = 0; k < 80; k++) for (const r of labRounds(s, l)) { if (r.t !== "sec") throw new Error(); const good = r.opts.filter((o) => { const q = [...r.show!.slice(0, r.gap), o, ...r.show!.slice(r.gap)].map(sig); return [2, 3, 4].some((n) => q.length >= n * 2 && q.every((x, i) => i < n || x === q[i - n])); }); expect(good.length, `${s} ${l}`).toBe(1); expect(good[0]).toEqual(r.opts[r.ok[0]]); } });
  it("oklu yol yalnızca doğru seçenekte havuca varır", () => { for (let k = 0; k < 100; k++) for (const r of labRounds("yol-tarifi", "60-72")) { if (r.t !== "sec") throw new Error(); expect(new Set(r.opts.map(sig)).size).toBe(3); } });
});
describe("Laboratuvar kataloğu", () => {
  it("her etkinliğin turu, kategorisi ve tam rehberi var", () => {
    expect(LAB_SEED.map((x) => x.slug).sort()).toEqual(Object.keys(LAB).sort()); const taken = new Set([...GAMES, ...GAME_CATS].map((g) => g.slug));
    for (const x of [...LAB_SEED, ...LAB_CATS]) expect(taken.has(x.slug), x.slug).toBe(false);
    for (const x of LAB_SEED) { expect(LAB_CATS.some((c) => c.slug === x.cat)).toBe(true); expect((SKILL_AREAS as readonly string[]).includes(x.skill), x.skill).toBe(true); expect(ART[x.art], x.art).toBeTruthy(); const { yaslar, ...g } = x.guide; for (const [k, v] of Object.entries(g)) expect(v.length, `${x.slug} ${k}`).toBeGreaterThan(k === "sorular" ? 2 : k === "gozlem" ? 1 : k === "adimlar" ? 3 : 0); expect(Object.keys(yaslar)).toEqual(AGES); expect(new Set(Object.values(yaslar).map((y) => y.dusunme)).size).toBe(3); expect(new Set(Object.values(yaslar).map((y) => y.yonerge)).size).toBe(3); }
    for (const c of LAB_CATS) expect(LAB_SEED.filter((x) => x.cat === c.slug && x.free).length, c.slug).toBeGreaterThan(0);
  });
  it("rehber puan, tanı ya da gelişim sonucu vaat etmez", () => { for (const x of LAB_SEED) expect(JSON.stringify(x), x.slug).not.toMatch(/tanı koy|teşhis|puan|gelişim geriliği|yetersiz|normal gelişim|MEB onaylı/i); });
});
it("renge dayanan sayfalar tanınır; ötekiler siyah-beyaz basılabilir", async () => {
  const { renkGerek } = await import("@/scene/sheets"); const R = ["36-48", "48-60", "60-72"] as const;
  for (const y of R) for (const n of [1, 2, 3, 4, 5]) { expect(renkGerek(labSheet("renk-oruntusu", y, n))).toBe(true); expect(renkGerek(labSheet("renk-avi", y, n))).toBe(false); expect(renkGerek(labSheet("uzun-ve-kisa", y, n))).toBe(false); expect(renkGerek(labSheet("golge-avi", y, n))).toBe(false); }
  expect(renkGerek(labSheet("kurali-degistir", "60-72", 1))).toBe(true);
});
