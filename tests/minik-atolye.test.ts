import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import { ayaGore, KIT_TURU, kitAdimi, kitBul, KITLER, kitResmi, kitSayfasi, yaslaraAyir } from "@/content/minik-atolye";
import { FIKIRLER, gununFikri } from "@/content/minik-fikir";
import { MINIK_ATOLYE } from "@/content/seed-minik-atolye";
import { MATERIAL_TYPES, PRINTABLE } from "@/content/types";
import { ICERIK_ADI } from "@/content/seo";
import { MINIK } from "@/components/minik";
import { ATOLYE_KODLARI, atolyeSahnesi, SURUM_KODLARI, surumOku } from "@/scene/atolye";
import { textLines, textWidth } from "@/scene/draw";
import { sceneSchema } from "@/scene/schema";
import { buildSheet } from "@/scene/sheets";
import { contentPdf } from "@/server/content-pdf";
import type { Content } from "@/server/contents";

// Çizimler depodan gelir; burada yalnızca sayfa düzeni sınanır (çizimli çıktı smoke.mjs'de).
vi.mock("@/server/pdf-images", () => ({ sceneImages: async () => new Map() }));

const sql = readFileSync("supabase/seed.sql", "utf8"), sayfalar = ATOLYE_KODLARI.flatMap((k) => SURUM_KODLARI.map((v) => [k, v, atolyeSahnesi(k, v)] as const));
describe("Minik Atölye", () => {
  it("kalıp, tanıtım ve öğretmen metni birbirini tutar", () => {
    expect(KITLER.map((k) => k.kod).sort()).toEqual([...ATOLYE_KODLARI].sort()); expect(MINIK_ATOLYE.map((k) => [k.kod, k.slug]).sort()).toEqual(KITLER.map((k) => [k.kod, k.slug]).sort());
    for (const k of KITLER) { expect(atolyeSahnesi(k.kod).pages.length, k.kod).toBe(k.sayfa); expect(sql, k.oyun[0]).toContain(`'${k.oyun[0]}'`); expect(k.slug).toMatch(/^[a-z0-9-]+$/); }
    expect(MATERIAL_TYPES[KIT_TURU]).toBeTruthy(); expect(PRINTABLE).not.toContain(KIT_TURU); expect(ICERIK_ADI[KIT_TURU]).toBeTruthy(); expect(kitBul({ slug: "kar-kuresi-etkinligi", material_type: "boyama" })).toBeUndefined();
  });
  it("her sürüm düzenleyicide açılabilen, A4'e sığan bir sayfadır", () => {
    for (const [k, v, s] of sayfalar) { const w = `${k} ${v}`; expect([s.w, s.h], w).toEqual([595, 842]); const r = sceneSchema.safeParse(s); expect(r.success, w + JSON.stringify(r.error?.issues[0])).toBe(true);
      s.pages.forEach((p, i) => { expect(new Set(p.els.map((e) => e.id)).size, w).toBe(p.els.length); for (const e0 of p.els) { const dik = Math.abs(e0.rot ?? 0) === 90, e = dik ? { ...e0, x: e0.x + (e0.w - e0.h) / 2, y: e0.y + (e0.h - e0.w) / 2, w: e0.h, h: e0.w } : e0, y = `${w} s.${i + 1} ${e.t} ${"text" in e ? e.text : ""}`; expect(e.x, y).toBeGreaterThanOrEqual(14); expect(e.y, y).toBeGreaterThanOrEqual(14); expect(e.x + e.w, y).toBeLessThanOrEqual(581); expect(e.y + e.h, y).toBeLessThanOrEqual(832); } }); }
  });
  it("yazılar kutusuna sığar ve okunur", () => { for (const [k, v, s] of sayfalar) for (const p of s.pages) for (const e of p.els) if (e.t === "text") { expect(e.size, `${k} ${v} ${e.text}`).toBeGreaterThanOrEqual(8); for (const x of textLines(e)) expect(textWidth(x.s, e.size, e.bold), `${k} ${v} ${e.text}`).toBeLessThanOrEqual(e.w + 0.5); } });
  it("boyamalı sürümde renk, boş sürümde resim kalmaz", () => {
    for (const [k, v, s] of sayfalar) for (const p of s.pages) for (const e of p.els) { if (v !== "renkli" && e.t === "cizim") expect(e.mode, `${k} ${e.key}`).toBe("cizgi"); if (v === "boyama" && "fill" in e && e.fill) expect(["#FFFFFF", "#2F2E41"], `${k} ${e.fill}`).toContain(e.fill); }
    expect(surumOku("yok")).toBe("renkli"); expect(surumOku("constructor")).toBe("renkli"); expect(() => buildSheet({ g: "atolye", set: "yok" }, "x")).toThrow();
  });
  it("öğretmen metni tam, güvenli ve yaşa göre", () => {
    for (const c of MINIK_ATOLYE) { const b = c.body, yas = c.yas ?? ["36-48", "48-60", "60-72"];
      expect([b.hedef, b.materyal, b.adimlar, b.sorular, b.degerlendirme, b.gozlem, b.guvenlik].every((x) => x && x.length >= 2 && x.every((y) => y.length > 3)), c.slug).toBe(true); expect([b.hazirlik, b.rehber, b.sergi, b.aile, b.fiziksel, b.uyarlama, b.grup, b.ortam].every(Boolean), c.slug).toBe(true);
      expect(yaslaraAyir(b.uyarlama).map((x) => x.yas), c.slug).toEqual(yas.map((x) => `${x.replace("-", "–")} ay`)); expect(b.guvenlik!.join(" "), c.slug).toMatch(/makas|bıçak/i); expect(c.ozet.length, c.slug).toBeLessThanOrEqual(150); expect(JSON.stringify(c), c.slug).not.toMatch(/MEB onay|Bakanlık onay|öğrenme çıktısı/i); }
    expect(yaslaraAyir("Serbest metin")).toEqual([{ yas: "", metin: "Serbest metin" }]); expect(yaslaraAyir()).toEqual([]);
  });
  it("setler yayımlanmadan, örnek kayıt sayılmadan eklenir", () => { const l = sql.split("\n").filter((x) => x.includes(`'${KIT_TURU}'`)); expect(l).toHaveLength(12); expect(l.every((x) => x.includes("'yayina-hazir'") && !x.includes("'yayinda'"))).toBe(true); expect(l.filter((x) => /,\d+,false,false,false,/.test(x))).toHaveLength(2); });
  it("bütün resimler hazır ve telefona uygun boyda", () => {
    const l = KITLER.flatMap((k) => [kitResmi(k), kitResmi(k, "-k"), `/atolye/${k.slug}.jpg`, ...[1, 2, 3].map((i) => kitAdimi(k, i)), ...SURUM_KODLARI.flatMap((v) => Array.from({ length: k.sayfa }, (_, i) => kitSayfasi(k, v, i + 1)))]).map((x) => `public${x}`);
    expect(l.filter((x) => !existsSync(x))).toEqual([]); expect(l.filter((x) => statSync(x).size > (x.endsWith("-k.webp") ? 90_000 : 260_000))).toEqual([]); expect(Object.keys(MINIK).filter((d) => !existsSync(`public/minik/${d}.webp`))).toEqual([]);
  });
  it("aya uyan setler önce gelir, günün fikri her gün değişir", () => {
    expect(ayaGore(KITLER, 1)[0].aylar).toContain(1); expect(ayaGore(KITLER, 1)).toHaveLength(12); expect(new Set(Array.from({ length: FIKIRLER.length }, (_, i) => gununFikri(`2027-01-${String(i + 1).padStart(2, "0")}`)[0])).size).toBe(FIKIRLER.length);
    for (const [, b] of FIKIRLER) if (b?.[1].startsWith("/oyunlar/")) expect(sql, b[1]).toContain(`'${b[1].slice(9)}'`);
  });
  it("PDF: seçilen sürümün bütün sayfaları ve öğretmen yönergesi", async () => {
    const k = MINIK_ATOLYE[0], c = { id: "x", slug: k.slug, title: k.title, summary: k.ozet, material_type: KIT_TURU, age_groups: ["36-48", "48-60", "60-72"], duration_min: k.dk, skill_area: k.alan, prepared_by: "minikfikirler içerik ekibi", license_note: "", is_premium: false } as unknown as Content;
    for (const v of SURUM_KODLARI) { const d = await PDFDocument.load(await contentPdf(c, k.body, { g: "atolye", set: k.kod }, false, null, false, v)); expect(d.getPageCount()).toBeGreaterThanOrEqual(3); const { width, height } = d.getPage(0).getSize(); expect([Math.round(width), Math.round(height)]).toEqual([595, 842]); }
  }, 30000);
});
