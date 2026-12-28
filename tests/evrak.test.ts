import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EVRAKLAR } from "@/content/evrak";
import { CUMLELER, ORNEKLER } from "@/content/evrak/cumleler";
import { evrakMetni } from "@/lib/evrak-seo";
import { BASLIK_SINIRI } from "@/lib/seo";

const l = EVRAKLAR.map((e) => ({ e, m: evrakMetni(e, "2026-2027") })), yinelenen = (x: string[]) => x.filter((v, i) => x.indexOf(v) !== i);
describe("evrak tanıtım sayfaları", () => {
  it("başlık ve açıklamalar sınırda, yinelenmiyor", () => {
    expect(l.flatMap(({ e, m }) => [...(m.baslik.endsWith("…") || m.baslik.length > BASLIK_SINIRI || m.baslik.length < 14 ? [`${e.slug} başlık ${m.baslik.length}: ${m.baslik}`] : []), ...(m.aciklama.length < 100 || m.aciklama.length > 160 ? [`${e.slug} açıklama ${m.aciklama.length}: ${m.aciklama}`] : [])])).toEqual([]);
    expect(yinelenen(l.map(({ m }) => m.baslik))).toEqual([]); expect(yinelenen(l.map(({ m }) => m.aciklama))).toEqual([]);
  });
  it("her evrakın görseli vardır", () => { expect(l.filter(({ e }) => !existsSync(`public/evrak/${e.slug}.webp`)).map(({ e }) => e.slug)).toEqual([]); });
  it("Bakanlık onayı izlenimi vermez", () => { expect(l.filter(({ e, m }) => /MEB onay|Bakanlık onay|onaylı form|en iyi/i.test([m.baslik, m.aciklama, e.ozet].join(" "))).map(({ e }) => e.slug)).toEqual([]); });
});
describe("kolay doldurma", () => {
  const uzun = EVRAKLAR.flatMap((e) => e.alanlar.flatMap((a) => (a.tip === "uzun" ? [{ k: `${e.slug}.${a.k}`, a }] : [])));
  it("her yazı alanında hazır cümle ya da hazır metin vardır", () => { expect(uzun.filter(({ a }) => !a.oneri && !a.kalip).map(({ k }) => k)).toEqual([]); });
  it("hazır cümleler var olan alanlara bağlıdır", () => { expect(Object.keys(CUMLELER).filter((k) => !uzun.some((u) => u.k === k && u.a.oneri === CUMLELER[k]))).toEqual([]); });
  it("hazır örnekler var olan alanları doldurur, öğrenme çıktısı ve değer yazmaz", () => {
    for (const [slug, l] of Object.entries(ORNEKLER)) { const e = EVRAKLAR.find((x) => x.slug === slug)!; expect(e.ornekler).toBe(l); for (const [ad, v] of l) for (const k of Object.keys(v)) { expect(e.alanlar.some((a) => "k" in a && a.k === k && (a.tip === "uzun" || a.tip === "metin")), `${slug} ${ad} ${k}`).toBe(true); expect(["ciktilar", "degerler"]).not.toContain(k); } }
  });
});
