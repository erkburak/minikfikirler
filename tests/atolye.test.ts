import { mkdirSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { ATOLYE } from "@/content/seed-atolye";
import { CONTENTS } from "@/content/seed-contents";
import { CATEGORIES } from "@/content/taxonomy";
import { textLines, textWidth } from "@/scene/draw";
import { cardsSchema, labelsSchema, sceneSchema } from "@/scene/schema";
import { buildSheet, LABELS, toBlackWhite } from "@/scene/sheets";
import type { El, Scene } from "@/scene/types";
import { Pdf } from "@/server/pdf";

const all = [...ATOLYE, ...CONTENTS.filter((c) => c.sheet)], scenes = all.map((c) => [c.slug, buildSheet(c.sheet!, c.title)] as [string, Scene]);
const each = (f: (e: El, s: Scene, where: string) => void) => scenes.forEach(([slug, s]) => s.pages.forEach((p, i) => p.els.forEach((e) => f(e, s, `${slug} s.${i + 1} ${e.t} ${"text" in e ? e.text : "art" in e ? e.art : ""}`))));
const children = (slug: string) => CATEGORIES.find((c) => c.slug === slug)!.children.map((c) => c[0]);

describe("materyal atölyesi", () => {
  it("istenen bütün pano, kart, etiket ve etkinlik türlerinde materyal var", () => {
    const have = new Set(all.map((c) => c.cat));
    for (const [slug, n] of [["sinif-panosu", 14], ["kavram-kartlari", 13], ["sinif-etiketleri", 7]] as const) { expect(children(slug)).toHaveLength(n); expect(children(slug).filter((c) => !have.has(c))).toEqual([]); }
    expect(["eslestirme", "boyama", "kes-yapistir", "labirent", "oruntu", "siralama", "siniflandirma", "golge-eslestirme", "gorsel-algi", "ince-motor", "parca-butun", "dikkat"].filter((c) => !have.has(c))).toEqual([]);
  });
  it("her yeni materyalin uygulama rehberi tam", () => { for (const c of ATOLYE) { const b = c.body; expect([b.hedef, b.materyal, b.adimlar, b.sorular, b.degerlendirme].every((x) => x?.length), c.slug).toBe(true); expect(b.uyarlama && b.fiziksel, c.slug).toBeTruthy(); expect(b.sorular!.length, c.slug).toBeGreaterThanOrEqual(3); } });
  it("sayfalar A4 ve hiçbir öğe yazıcının basamadığı kenara taşmıyor", () => {
    for (const [slug, s] of scenes) expect([s.w, s.h].sort((a, b) => a - b), slug).toEqual([595, 842]);
    each((e, s, w) => { expect(e.x, w).toBeGreaterThanOrEqual(14); expect(e.y, w).toBeGreaterThanOrEqual(14); expect(e.x + e.w, w).toBeLessThanOrEqual(s.w - 14); expect(e.y + e.h, w).toBeLessThanOrEqual(s.h - 10); });
  });
  it("yazılar kutusuna sığıyor, sözcük ortasından bölünmüyor ve okunacak boyda", () => each((e, _, w) => { if (e.t !== "text") return; expect(e.size, w).toBeGreaterThanOrEqual(8); const l = textLines(e); for (const x of l) expect(textWidth(x.s, e.size, e.bold), w).toBeLessThanOrEqual(e.w + 0.5); expect(l.map((x) => x.s).join(" "), w).toBe(e.text); }));
  it("uzun adlar etikette iki satıra bölünür, okunur kalır ve etiketten taşmaz", () => {
    for (const boy of Object.keys(LABELS) as (keyof typeof LABELS)[]) for (const alt of [undefined, "Papatyalar Sınıfı"]) { const L = LABELS[boy], h = 760 / L.r, s = buildSheet({ g: "etiket", boy, items: ["Ömer Çağrı Yıldız", "İpek Nur Gümüşoğlu", "Abdurrahman Hacıosmanoğlu", "Can"].map((ad) => ({ ad, alt, art: "kedi" })) }, "x");
      for (const p of s.pages) for (const e of p.els) if (e.t === "text" && e.text !== alt && !/minikfikirler/.test(e.text)) { expect(e.size, `${boy} ${e.text}`).toBeGreaterThanOrEqual(boy === "kitaplik" ? 10 : 12); expect(textLines(e).length * e.size * 1.28, `${boy} ${e.text}`).toBeLessThanOrEqual(h); } }
  });
  it("yazılar birbirinin üstüne binmiyor", () => { for (const [slug, s] of scenes) s.pages.forEach((p) => { const t = p.els.filter((e) => e.t === "text" && e.text.trim()).map((e) => { const l = textLines(e as never), w = Math.max(...l.map((x) => textWidth(x.s, (e as { size: number }).size, (e as { bold?: boolean }).bold))), al = (e as { align?: string }).align, x = e.x + (al === "center" ? (e.w - w) / 2 : al === "right" ? e.w - w : 0); return { x, y: e.y, w, h: l.length * (e as { size: number }).size * 1.2, t: (e as { text: string }).text }; });
    t.forEach((a, i) => t.slice(i + 1).forEach((b) => expect(a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1, `${slug}: “${a.t}” / “${b.t}”`).toBe(false))); }); });
  it("öğretmen kopyası düzenleyicinin kabul ettiği biçimde", () => { for (const c of all) { const g = c.sheet!; if (g.g === "kart") cardsSchema.parse({ per: g.per ?? 4, mode: g.mode ?? "renkli", cards: g.cards }); else if (g.g === "etiket") labelsSchema.parse(g); else sceneSchema.parse(buildSheet(g, c.title)); } });
  it("renkli, siyah-beyaz ve büyük boy PDF üretir", async () => {
    mkdirSync("tmp", { recursive: true });
    for (const [name, f] of [["renkli", (s: Scene) => s], ["sb", toBlackWhite]] as const) { const pdf = await Pdf.create("Atölye"); scenes.slice(0, ATOLYE.length).forEach(([, s]) => pdf.scene(f(s))); const b = await pdf.save(); writeFileSync(`tmp/atolye-${name}.pdf`, b); const d = await PDFDocument.load(b); expect(d.getPageCount()).toBe(scenes.slice(0, ATOLYE.length).reduce((n, [, s]) => n + s.pages.length, 0)); }
    const big = await Pdf.create("Büyük"); for (const slug of ["hava-durumu-panosu", "dogum-gunu-panosu", "sinif-kurallari-panosu"]) big.poster(scenes.find(([x]) => x === slug)![1]);
    const b = await big.save(); writeFileSync("tmp/atolye-buyuk.pdf", b); expect((await PDFDocument.load(b)).getPageCount()).toBe(12);
  }, 60000);
});
