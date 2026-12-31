import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import http from "node:http";
import { cumleler, duzMetin, FON_SANIYE, FONLAR, harfSayisi, kelimeSayisi, SAHNE_BOY, SAHNE_EN } from "@/content/masal";
import { MASALLAR } from "@/content/seed-masal";
import { maarifOneri } from "@/content/oyun-maarif";
import { CIZIMLER } from "@/server/oyun-cizim";
import { ACIKLAMA_SINIRI, icerikMetni } from "@/lib/seo";
import { fonUret, masalOku, tekKanal } from "@/server/ai/ses";
import { SAYFA_SN, sayfaHisirtisi } from "@/games/sayfa-sesi";

const resmi = JSON.parse(readFileSync("supabase/curriculum/okul-oncesi-2026.json", "utf8")) as { satirlar: Record<string, string>[] }, anahtarlar = new Set(CIZIMLER.map((c) => c.key)), seed = readFileSync("supabase/seed.sql", "utf8");
describe("masal metinleri", () => {
  it("yirmi iki masal var; her yaş grubunda biri ücretsiz", () => { expect(MASALLAR).toHaveLength(22); for (const y of ["36-48", "48-60", "60-72"]) expect(MASALLAR.filter((m) => m.ucretsiz && m.yas[0] === y), y).toHaveLength(1); expect(new Set(MASALLAR.map((m) => m.slug)).size).toBe(22); });
  it.each(MASALLAR.map((m) => [m.slug, m] as const))("%s eksiksiz ve kendi içinde tutarlı", (_, m) => {
    const t = m.masal, metin = t.sayfalar.map((s) => duzMetin(s.metin)).join(" "), kucuk = metin.toLocaleLowerCase("tr"), sozler: string[] = kucuk.match(/\p{L}+/gu) ?? [];
    expect(t.sayfalar.length).toBeGreaterThanOrEqual(6); expect(t.sayfalar.length).toBeLessThanOrEqual(12); expect(Object.hasOwn(FONLAR, t.fon)).toBe(true); expect(t.fonTarif).toMatch(/no voices/); expect(kelimeSayisi(t)).toBeLessThan(m.yas[0] === "36-48" ? 200 : 320);
    expect(t.sozcukler.length).toBeGreaterThanOrEqual(3); for (const s of t.sozcukler) expect(sozler.some((k) => k.startsWith(s.kok)), `${s.s} (${s.kok})`).toBe(true);
    for (const s of t.sayfalar) { expect((s.metin.match(/\*/g)?.length ?? 0) % 2).toBe(0); expect(cumleler(s.metin).length).toBeGreaterThan(0); expect(cumleler(s.metin).map((c) => c.m).join(" ")).toBe(duzMetin(s.metin)); expect(s.metin).not.toMatch(/—|\p{Extended_Pictographic}/u); }
    expect(t.sayfalar.some((s) => s.metin.includes("*")), "birlikte söylenen söz").toBe(true); const soru = t.sayfalar.filter((s) => s.soru).length; expect(soru).toBeGreaterThanOrEqual(2); expect(soru).toBeLessThanOrEqual(4);
    for (const h of t.hece) expect(kucuk, h).toContain(h.replaceAll("-", "").toLocaleLowerCase("tr").slice(0, 3)); expect(t.once.length && t.sonra.length).toBeTruthy(); if (t.tur === "halk") expect(t.kaynak?.length).toBeGreaterThan(20);
    for (const k of ["hedef", "rehber", "uyarlama", "gozlem", "fiziksel", "aile"] as const) expect(m.ek[k]?.length, k).toBeGreaterThan(0);
  });
  it("bütün çizimler listede var ve sahnenin içinde görünür", () => { for (const m of MASALLAR) for (const s of [{ zemin: m.kapak.z, resim: m.kapak.k }, ...m.masal.sayfalar]) { expect(anahtarlar.has(s.zemin), s.zemin).toBe(true); for (const k of s.resim) { expect(anahtarlar.has(k.a), `${m.slug}: ${k.a}`).toBe(true); expect(k.x).toBeGreaterThan(0); expect(k.x).toBeLessThan(SAHNE_EN); expect(k.y - k.b).toBeLessThan(SAHNE_BOY); expect(k.y).toBeGreaterThan(0); } } });
  it("arama başlığı ve açıklaması masal olduğunu söyler", () => { for (const m of MASALLAR) { const s = icerikMetni({ title: m.title, summary: m.ozet, material_type: "masal", age_groups: m.yas, duration_min: 3, is_premium: !m.ucretsiz, has_pdf: true }, "hikayeler"); expect(s.baslik, m.slug).toMatch(/Masal/); expect(s.baslik).not.toMatch(/Etkinlik/); expect(s.aciklama).toContain("masal"); expect(s.aciklama, m.slug).not.toMatch(/…$/); expect(s.aciklama.length).toBeLessThanOrEqual(ACIKLAMA_SINIRI); } });
  it("kapak resimleri hazır", () => { for (const m of MASALLAR) for (const e of [".webp", "-k.webp", ".jpg"]) expect(existsSync(`public/masal/${m.slug}${e}`), m.slug + e).toBe(true); });
  it("yayımlanmadan, örnek işareti olmadan eklenir", () => { for (const m of MASALLAR) { const i = seed.indexOf(`select '${m.slug}',`); expect(i, m.slug).toBeGreaterThan(0); const s = seed.slice(i, seed.indexOf("on conflict", i)); expect(s).toContain("'yayina-hazir'"); expect(s).toContain(`,${!m.ucretsiz},false,false,`); } });
});
describe("masal eşleştirme önerileri", () => {
  it("yalnızca resmî programdaki kodları ve masalın yaşını kullanır", () => {
    const bil = new Set(resmi.satirlar.filter((r) => r.tur === "surec-bileseni").map((r) => `${r.ust}|${r.yas}|${r.kod}`)), oge = new Set(resmi.satirlar.map((r) => `${r.tur}|${r.tur === "kavram" ? r.ad : r.kod}`)); expect(bil.size).toBeGreaterThan(100);
    for (const m of MASALLAR) { const o = maarifOneri(m.maarif); expect(new Set(o.bilesen.map((b) => b[1])), m.slug).toEqual(new Set(m.yas)); expect(new Set(o.bilesen.map(String)).size).toBe(o.bilesen.length); for (const b of o.bilesen) expect(bil.has(b.join("|")), `${m.slug} ${b}`).toBe(true); for (const g of o.oge) expect(oge.has(g.join("|")), `${m.slug} ${g}`).toBe(true); }
  });
});
describe("ElevenLabs masal okuması", () => {
  let s: http.Server; const gelen: { url: string; g: Record<string, unknown> }[] = []; let kip: "tam" | "damgasiz" | "eksiz" = "tam";
  const HZ = 24000, ses = (n: number) => { const l = new Int16Array((0.5 + n * 0.05) * HZ); for (let i = 0.5 * HZ; i < l.length; i++) l[i] = Math.sin(i / 12) * 8000; return Buffer.from(l.buffer); };
  beforeAll(async () => {
    s = http.createServer((q, r) => { let b = ""; q.on("data", (c) => (b += c)); q.on("end", () => { const g = JSON.parse(b), t = g.text as string; gelen.push({ url: q.url!, g }); const damga = q.url!.includes("/with-timestamps"); if ((kip === "damgasiz" && damga) || (kip === "eksiz" && (g.previous_text || g.language_code))) { r.writeHead(400); return r.end('{"detail":{"message":"not supported"}}'); } r.writeHead(200); r.end(damga ? JSON.stringify({ audio_base64: ses(t.length).toString("base64"), alignment: { characters: [...t], character_start_times_seconds: [...t].map((_, i) => 0.5 + i * 0.05) } }) : ses(t.length)); }); });
    await new Promise<void>((ok) => s.listen(0, "127.0.0.1", ok)); process.env.ELEVENLABS_BASE_URL = `http://127.0.0.1:${(s.address() as { port: number }).port}`;
  });
  afterAll(() => { delete process.env.ELEVENLABS_BASE_URL; s.close(); });
  const cumle = ["Bir varmış, bir yokmuş.", "Uyku uyku, neredesin?", "Ayıcık esnemiş."], oku = (model: string) => { gelen.length = 0; return masalOku({ key: "k", model, ses: "v1", tarz: "sakin", cumle, onceki: "Önceki.", sonraki: "Sonraki." }); };
  it("cümlelerin başladığı anı hizalamadan bulur; baştaki sessizlik düşülür", async () => { kip = "tam"; const r = await oku("eleven_multilingual_v2"); expect(gelen).toHaveLength(1); expect(gelen[0].g).toMatchObject({ text: cumle.join(" "), previous_text: "Önceki.", next_text: "Sonraki." }); expect(r.isaret).toHaveLength(3); expect(r.isaret[0]).toBeLessThan(80); expect(Math.abs(r.isaret[1] - 24 * 50)).toBeLessThan(80); expect(Math.abs(r.isaret[2] - 46 * 50)).toBeLessThan(80); expect(r.usd).toBeCloseTo((cumle.join(" ").length / 1000) * 0.08, 6); });
  it("yeni modellere desteklemedikleri komşu metin gönderilmez", async () => { kip = "tam"; await oku("eleven_v3"); expect(gelen[0].g).not.toHaveProperty("previous_text"); expect(gelen[0].g).toMatchObject({ language_code: "tr" }); });
  it("ek alan ya da hizalama desteklenmiyorsa onlarsız sürer", async () => { kip = "eksiz"; const a = await oku("eleven_multilingual_v2"); expect(gelen).toHaveLength(2); expect(a.isaret).toHaveLength(3); kip = "damgasiz"; const b = await oku("eleven_multilingual_v2"); expect(gelen.at(-1)!.url).not.toContain("with-timestamps"); expect(b.isaret).toHaveLength(3); expect(b.isaret[0]).toBe(0); expect(b.isaret[2]).toBeGreaterThan(b.isaret[1]); });
  it("iki kanallı gelen arka plan sesi tek kanala indirilir: ne yarı hızda ne cızırtılı çalar", async () => {
    const n = FON_SANIYE * 24_000, dalga = (i: number, f: number) => Math.round(Math.sin((i / 24_000) * f * 2 * Math.PI) * 6000), iki = Int16Array.from({ length: n * 2 }, (_, k) => dalga(k >> 1, k % 2 ? 300 : 200)), tek = Int16Array.from({ length: n }, (_, i) => dalga(i, 200));
    expect(tekKanal(tek, FON_SANIYE)).toBe(tek); expect(tekKanal(iki, FON_SANIYE)).toHaveLength(n); expect(tekKanal(iki, FON_SANIYE)[1234]).toBe(Math.round((iki[2468] + iki[2469]) / 2));
    const once = globalThis.fetch; try { for (const p of [tek, iki]) { globalThis.fetch = (async () => new Response(p.slice().buffer)) as typeof fetch; const r = await fonUret("k", "ortam", "rüzgâr"); expect(r.pcm).toHaveLength(n); let g = 0; for (let i = 1; i < n; i++) g += Math.abs(r.pcm[i] - r.pcm[i - 1]); let y = 0; for (const x of r.pcm) y += Math.abs(x); expect(g / y).toBeLessThan(0.1); } } finally { globalThis.fetch = once; }
  });
  it("bütün masallar Starter paketinin aylık harfine rahatça sığar", () => expect(MASALLAR.reduce((t, m) => t + harfSayisi(m.masal), 0)).toBeLessThan(30_000));
});
describe("sayfa çevirme sesi", () => {
  // Aynı tohum hep aynı sesi verir; test rastlantıya kalmaz.
  const rast = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, rms = (d: Float32Array, a: number, b: number) => { let e = 0; for (let i = Math.floor(a * d.length); i < Math.floor(b * d.length); i++) e += d[i] ** 2; return Math.sqrt(e / ((b - a) * d.length)); };
  it.each([16000, 44100, 48000])("%i Hz'te kısa, dengeli ve patlamasızdır", (hz) => {
    for (let k = 1; k <= 6; k++) { const d = sayfaHisirtisi(hz, rast(k)); expect(d.length).toBe(Math.ceil(hz * SAYFA_SN)); expect(d.every((x) => Number.isFinite(x) && Math.abs(x) <= 1)).toBe(true); expect(rms(d, 0, 1)).toBeGreaterThan(0.12); expect(rms(d, 0, 1)).toBeLessThan(0.21); /* Yavaşça girer, sessizce biter */ expect(Math.abs(d[0])).toBeLessThan(0.02); expect(rms(d, 0, 0.05)).toBeLessThan(0.1); expect(d.at(-1)).toBeCloseTo(0, 5); expect(rms(d, 0.2, 0.6)).toBeGreaterThan(rms(d, 0.9, 1) * 3); }
  });
});
