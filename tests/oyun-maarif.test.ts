import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { OYUN_ONERILERI } from "@/content/oyun-maarif";
import { GAMES } from "@/games/catalog";
import { LAB_SEED } from "@/games/lab-catalog";
import { createDb } from "../scripts/local-db.mjs";
/* eslint-disable @typescript-eslint/no-explicit-any */
const J = JSON.parse(readFileSync("supabase/curriculum/okul-oncesi-2026.json", "utf8")).satirlar as { tur: string; kod?: string; ad: string; ust?: string; yas?: string }[];
const oyunlar = new Map([...GAMES, ...LAB_SEED].map((g) => [g.slug, g.ages]));
describe("oyunların resmî program önerileri", () => {
  it("her oyunun bir önerisi, her önerinin bir oyunu vardır", () => { expect(OYUN_ONERILERI.map((o) => o.slug).sort()).toEqual([...oyunlar.keys()].sort()); });
  it("yalnızca resmî programda bulunan süreç bileşenini, oyunun kendi yaşında kullanır", () => {
    const var_ = new Set(J.filter((r) => r.tur === "surec-bileseni").map((r) => `${r.ust}|${r.yas}|${r.kod}`));
    for (const o of OYUN_ONERILERI) { expect(o.bilesen.length, o.slug).toBeGreaterThan(0); expect(new Set(o.bilesen.map(String)).size, o.slug).toBe(o.bilesen.length); for (const b of o.bilesen) { expect(var_.has(b.join("|")), `${o.slug}: ${b.join(" ")}`).toBe(true); expect(oyunlar.get(o.slug), `${o.slug}: ${b[1]} ay`).toContain(b[1]); } }
  });
  it("kavram, beceri, eğilim, değer ve okuryazarlıkları resmî adıyla ya da koduyla anar", () => {
    const var_ = new Set(J.filter((r) => ["kavram", "sosyal-duygusal", "egilim", "deger", "okuryazarlik"].includes(r.tur)).map((r) => `${r.tur}|${r.tur === "kavram" ? r.ad : r.kod}`));
    for (const o of OYUN_ONERILERI) for (const g of o.oge) expect(var_.has(g.join("|")), `${o.slug}: ${g.join(" ")}`).toBe(true);
  });
  it("her önerinin uzmana gösterilecek tek cümlelik gerekçesi vardır", () => { for (const o of OYUN_ONERILERI) { expect(o.neden, o.slug).toMatch(/^[A-ZÇĞİÖŞÜ].{20,160}\.$/); expect(o.neden, o.slug).not.toMatch(/geliştir|destekler/); } });
  it("kuruluşta onaylı değil, uzman incelemesinde eklenir ve hiçbiri atlanmaz", async () => {
    const db: any = await createDb({ seed: true }), s = (await db.query("select game_slug, status, reviewed_by, (select count(*)::int from content_curriculum_mappings m where m.set_id = s.id and learning_outcome_id is not null) cikti from content_curriculum_sets s where game_slug is not null")).rows as any[];
    expect(s.length).toBe(oyunlar.size); expect(new Set(s.map((x) => x.status))).toEqual(new Set(["incelemede"])); expect(s.every((x) => x.reviewed_by === null && x.cikti > 0)).toBe(true);
    expect((await db.query("select 1 from content_curriculum_sets where status='onaylandi' and game_slug is not null")).rows).toEqual([]); await db.close?.();
  }, 120000);
});
