import { describe, expect, it } from "vitest";
import { calinanAralik, heceAnlari, heceler, sarkiKredi, sarkiMetni, sarkiPlani, siradaki, type SozAni } from "@/games/sarki-zaman";
import { SARKILAR, sarkiBul, type Sarki } from "@/games/sarkilar";
import { cokParca } from "@/lib/cok-parca";

const sarkilar = Object.entries(SARKILAR) as [string, Sarki][];
/** Her sözcük 400 ms arayla söylenmiş gibi */
const soylenis = (s: Sarki, bol: (w: string) => string[] = (w) => [w]): SozAni[] => sarkiMetni(s).split(/\s+/).flatMap(bol).map((soz, i) => ({ soz, bas: 3000 + i * 400, son: 3360 + i * 400 }));
describe("söylenen şarkının ekrandaki sözlerle eşlenmesi", () => {
  it.each(sarkilar)("%s: bütün heceler yerini bulur ve sırayla ilerler", (_, s) => {
    const l = soylenis(s), z = heceAnlari(s, l, 60_000), H = heceler(s); expect(z.uyum).toBe(1); expect(z.anlar).toHaveLength(H.length); for (let i = 1; i < z.anlar.length; i++) expect(z.anlar[i]).toBeGreaterThanOrEqual(z.anlar[i - 1]);
    let w = -1, bas = true; H.forEach((h, i) => { if (bas) { w++; expect(z.anlar[i], h.h).toBe(l[w].bas); } bas = h.h.endsWith(" "); });
  });
  it("eksik söylenen sözcük ötekileri kaydırmaz, iki yanındakilerin arasına yerleşir", () => {
    const s = sarkiBul("on"), l = soylenis(s).filter((_, i) => i !== 8 && i !== 9), z = heceAnlari(s, l, 60_000), tam = heceAnlari(s, soylenis(s), 60_000).anlar; expect(z.uyum).toBeLessThan(1); expect(z.uyum).toBeGreaterThan(0.85);
    expect(z.anlar.filter((t, i) => Math.abs(t - tam[i]) > 450)).toEqual([]); expect(z.anlar.slice(-5)).toEqual(tam.slice(-5));
  });
  it("fazladan söz ve farklı bölünmüş sözcük sırayı bozmaz", () => {
    const s = sarkiBul("bes"), l = soylenis(s); l.splice(4, 0, { soz: "yeah", bas: l[3].son, son: l[3].son + 20 }); const z = heceAnlari(s, l, 60_000); expect(z.uyum).toBe(1); expect(z.anlar[4]).toBe(l[5].bas);
    const h = sarkiBul("hosca"), b = heceAnlari(h, soylenis(h, (w) => w.split("-")), 60_000); expect(b.uyum).toBe(1);
  });
  it("bambaşka sözler düşük uyum verir; söz hiç gelmezse heceler süreye yayılır", () => {
    const s = sarkiBul("dokun"); expect(heceAnlari(s, "la la la sunny sky over my little house".split(" ").map((soz, i) => ({ soz, bas: i * 300, son: i * 300 + 250 })), 20_000).uyum).toBeLessThan(0.5);
    const z = heceAnlari(s, [], 20_000); expect(z.uyum).toBe(0); expect(z.anlar.every((t) => t >= 0 && t <= 20_000)).toBe(true);
  });
  it("sayılar parmakla aynı anda gelir", () => { const s = sarkiBul("bes"), z = heceAnlari(s, soylenis(s), 30_000), H = heceler(s), i = siradaki(z.anlar, z.anlar[2] + 10); expect(H[i].h.trim()).toBe("three,"); expect(s.dizeler[0].an?.[2]?.p).toBe(3); expect(siradaki(z.anlar, 0)).toBe(-1); expect(siradaki(z.anlar, 1e9)).toBe(H.length - 1); });
});
describe("çalınan aralık", () => {
  const v = 600;
  it("uzun giriş atlanır: sözden dört vuruş önce başlar", () => expect(calinanAralik({ anlar: [13_200, 20_000], son: 25_000 }, v)).toEqual({ bas: 10_800, bit: 25_000 }));
  it("kısa girişe ve kaydın kendi kapanışına dokunulmaz", () => expect(calinanAralik({ anlar: [3000, 22_000], son: 25_000 }, v)).toEqual({ bas: 0, bit: 25_000 }));
  it("sondaki uzun müzik kısılarak biter", () => expect(calinanAralik({ anlar: [3000, 32_000], son: 50_000 }, v)).toEqual({ bas: 0, bit: 36_800 }));
  it("hiçbir hece aralığın dışında kalmaz", () => { for (const [, s] of sarkilar) { const z = heceAnlari(s, soylenis(s).map((w) => ({ ...w, bas: w.bas + 11_000, son: w.son + 11_000 })), 120_000), a = calinanAralik(z, 60_000 / (s.tempo * 0.9)); expect(a.bas).toBeLessThan(z.anlar[0]); expect(a.bas).toBeGreaterThan(5000); expect(a.bit).toBeGreaterThan(z.anlar.at(-1)! + 3000); } });
});
it.each(sarkilar)("%s: söyletme planı kısa, sözleri aynen ve yalnız İngilizce içerir", (_, s) => {
  for (const t of ["koro", "solo", "cocuk"] as const) { const p = sarkiPlani(s, t), sure = p.chunks.reduce((x, c) => x + c.duration_ms, 0); for (const c of p.chunks) { expect(c.duration_ms).toBeGreaterThanOrEqual(3000); expect(c.duration_ms).toBeLessThanOrEqual(120_000); } expect(sure).toBeLessThan(65_000); expect(p.chunks[1].text).toBe(`[Verse]\n${sarkiMetni(s)}`); expect(p.chunks[1].text).not.toMatch(/[çğıöşüÇĞİÖŞÜ_]/); }
  expect(sarkiKredi(s)).toBeLessThan(1000);
});
describe("çok parçalı yanıt", () => {
  const ses = Buffer.from([0xff, 0xfb, 13, 10, 45, 45, 7, 13, 10, 13, 10, 200, 13, 10]), json = '{"words_timestamps":[{"word":"One,","start_ms":1,"end_ms":2}]}', yap = (n: string, s = "ab-12") => Buffer.concat([Buffer.from(`--${s}${n}Content-Type: application/json${n}${n}${json}${n}--${s}${n}Content-Type: audio/mpeg${n}X-Ek: 1${n}${n}`), ses, Buffer.from(`${n}--${s}--${n}`)]);
  it.each([["\r\n"], ["\n"]])("bilgi ve ses ayrılır, ses verisi bir bayt bile değişmez (%j)", (n) => { const l = cokParca(yap(n), 'multipart/mixed; boundary="ab-12"'); expect(l.map((x) => x.tur)).toEqual(["application/json", "audio/mpeg"]); expect(l[0].veri.toString()).toBe(json); expect([...l[1].veri]).toEqual([...ses]); });
  it("sınır başlıkta yazmıyorsa gövdeden bulunur; çok parçalı olmayan yanıt boş döner", () => { expect(cokParca(yap("\r\n"), "multipart/mixed")).toHaveLength(2); expect(cokParca(Buffer.from("düz metin"), "text/plain")).toEqual([]); });
});
