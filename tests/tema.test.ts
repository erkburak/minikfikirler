import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
vi.mock("@/server/oyun-varlik", () => ({ cizimKatalogu: async () => [{ key: "balina", ad: "Balina" }] }));
import { THEMES } from "@/content/seed-themes";
import { HAFTA, gunEtkinlikleri } from "@/content/tema-haftasi";
import { ayinTemalari, TEMA_ADI, TEMA_GRUP, TEMA_SETLERI, temaSeti } from "@/content/tema-setleri";
import { planSchemas } from "@/lib/plans";
import { TEMALAR } from "@/scene/cizimler";
import { designSchemas } from "@/scene/schema";
import { hazirOnizleme, TEMA_SAYFALARI, temaSahnesi, temaSayfasi } from "@/scene/tema-seti";
import { temaEtiketleri, type Card, type Theme } from "@/server/contents";
import type { GameRow } from "@/server/games";
import { haftaPlani } from "@/server/tema";

const tema = (slug: string) => { const t = THEMES.find((x) => x.slug === slug)!; return { ...t, id: slug, intro: "", stil: null, grup: null, etiketler: [], is_published: true, game_slug: null } as unknown as Theme; };
const alanlar = (s: string) => s.split("\n").map((l) => { const [alan, baslik, metin] = l.split(">"); return { alan, baslik, metin }; });
const yeni = { ...tema("uzay"), slug: "yagmur-ormani", name: "Yağmur Ormanı", stil: "orman", grup: "doga" } as Theme;

describe("tema setleri", () => {
  it("her temanın seti, adı, kapağı ve sayfa önizlemeleri vardır", () => {
    expect(Object.keys(TEMA_SETLERI).sort()).toEqual(THEMES.map((t) => t.slug).sort());
    for (const t of THEMES) { expect(TEMA_ADI[t.slug]).toBe(t.name); expect(hazirOnizleme(tema(t.slug))).toBe(true); expect(temaSeti(t).grup in TEMA_GRUP).toBe(true); expect(TEMALAR.some((x) => x.k === temaSeti(t).stil)).toBe(true); }
    const eksik = THEMES.flatMap((t) => [`${t.slug}.webp`, `${t.slug}-k.webp`, `${t.slug}.jpg`, ...TEMA_SAYFALARI.map((p) => `sayfalar/${t.slug}-${p.k}.webp`)]).filter((f) => !existsSync(`public/temalar/${f}`) || statSync(`public/temalar/${f}`).size < 1500); expect(eksik).toEqual([]);
  });
  it("bütün sayfalar geçerli tasarımdır ve her açılışta aynı çıkar", () => {
    for (const t of [...THEMES.map((x) => tema(x.slug)), yeni]) for (const p of TEMA_SAYFALARI) { const s = temaSahnesi(t, p), r = designSchemas.serbest.safeParse({ scene: s }); expect(r.success, `${t.slug}/${p.k}`).toBe(true); expect(s.pages.some((x) => x.els.length > 2)).toBe(true); }
    const iz = (s: object) => JSON.stringify(s).replace(/"id":"[^"]*"/g, ""); expect(iz(temaSahnesi(tema("kis"), temaSayfasi("tombala")!))).toBe(iz(temaSahnesi(tema("kis"), temaSayfasi("tombala")!)));
  }, 30000);
  it("ücretsiz üyeye her temada üç sayfa açıktır", () => expect(TEMA_SAYFALARI.filter((p) => p.acik).map((p) => p.k)).toEqual(["boyama", "sayma", "pano"]));
  it("yönetimden eklenen tema da hazır set alır; adı değişen temada eski önizleme gösterilmez", () => { expect(hazirOnizleme(yeni)).toBe(false); expect(hazirOnizleme({ ...tema("uzay"), name: "Uzay ve Ay" })).toBe(false); expect(hazirOnizleme({ ...tema("uzay"), stil: "deniz" })).toBe(false); expect(JSON.stringify(temaSahnesi(yeni, temaSayfasi("pano")!))).toContain("Yağmur"); });
  it("oyunlar gerçekten vardır; her ay önerilecek tema bulunur", () => {
    const sql = readFileSync("supabase/seed.sql", "utf8"); for (const [k, s] of Object.entries(TEMA_SETLERI)) for (const o of s.oyunlar) expect(sql.includes(`'${o}'`), `${k}: ${o}`).toBe(true);
    expect(ayinTemalari(THEMES, "2027-01-05")[0].slug).toBe("kis"); expect(ayinTemalari(THEMES, "2027-09-05")[0].slug).toBe("okula-baslangic");
    for (let a = 1; a <= 12; a++) { const g = `2027-${String(a).padStart(2, "0")}-10`; expect(ayinTemalari(THEMES, g).length, g).toBeGreaterThan(1); expect(new Set(ayinTemalari(THEMES, g, 8)).size).toBe(8); }
  });
});
describe("tema haftası", () => {
  const c = (i: number, skill_area: string | null) => ({ id: String(i), slug: `e-${i}`, title: `Etkinlik ${i}`, summary: "Özet", skill_area }) as Card, oyun = (s: string) => ({ slug: s, name: s, summary: "Oyun" }) as GameRow;
  it("etkinlikler günlere dağılır, yinelenmez, günde ikiyi geçmez", () => { const l = Array.from({ length: 14 }, (_, i) => c(i, i % 3 ? "Fen" : null)), g = gunEtkinlikleri(l); expect(g).toHaveLength(5); expect(Math.max(...g.map((x) => x.length))).toBe(2); expect(new Set(g.flat()).size).toBe(g.flat().length); expect(gunEtkinlikleri([c(1, "Sanat")])[3]).toHaveLength(1); });
  it("her tema geçerli bir haftalık plana dönüşür", () => {
    for (const t of THEMES) { const p = haftaPlani(tema(t.slug), alanlar(t.fields), [c(1, "Fen"), c(2, "Sanat")], temaSeti(t).oyunlar.map(oyun)); expect(planSchemas.haftalik.safeParse(p).success, t.slug).toBe(true); expect(p.gunler.every((g) => g.length >= 3), t.slug).toBe(true); expect(p.gunler.flat().filter((x) => x.slug)).toHaveLength(2); expect(p.maarif.ciktilar).toEqual([]); expect(new Set(p.gunler.flat().map((x) => x.id)).size).toBe(p.gunler.flat().length); }
  });
  it("tema paketi kapalıyken plan yine hazır sayfa ve sorularla kurulur", () => expect(haftaPlani(tema("uzay"), [], [], []).gunler.every((g) => g.length === 2)).toBe(true));
  it("günlerin sayfaları gerçekten vardır", () => expect(HAFTA.flatMap((g) => g.sayfa).filter((k) => !temaSayfasi(k))).toEqual([]));
});
describe("tema etiketleri", () => {
  it("büyük-küçük harf biçimleri aranır, süzgeci bozacak işaretler atılır", () => { expect(temaEtiketleri({ etiketler: ["iklim değişikliği"] })).toEqual(["iklim değişikliği", "İklim Değişikliği"]); expect(temaEtiketleri({ etiketler: ["a},id.eq.1", "  "] }).join("")).not.toMatch(/[{}(),".]/); expect(temaEtiketleri()).toEqual([]); });
});
