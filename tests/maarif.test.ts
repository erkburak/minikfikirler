import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyze, checkDump, compareVersions, parseFile, stripCodes, toCsv, type DumpRow, type Row } from "@/lib/maarif";

const J = JSON.parse(readFileSync("supabase/curriculum/okul-oncesi-2026.json", "utf8")) as { surum: Record<string, string>; satirlar: Row[] };
const base: Partial<Row>[] = [{ tur: "yas-grubu", kod: "48-60", ad: "48-60 ay" }, { tur: "alan-becerisi", kod: "X", ad: "Beceri", alan: "Fen", sayfa: 1 }, { tur: "ogrenme-ciktisi", kod: "X.1", ad: "Çıktı", ust: "X", sayfa: 1 }, { tur: "ogrenme-ciktisi", kod: "X.1", ad: "Çıktı", yas: "48-60", sayfa: 1 }, { tur: "surec-bileseni", kod: "a", ad: "Bakar", ust: "X.1", yas: "48-60", sayfa: 1 }];
const run = (r: Partial<Row>[], old: Row[] = []) => analyze(r as Record<string, unknown>[], old);

describe("resmî veri dosyası", () => {
  it("denetimden hatasız geçer ve sayıları belgeyle aynıdır", () => {
    const { report } = run(J.satirlar); expect(report.hatalar).toEqual([]); expect(report.yinelenen).toEqual([]); expect(report.yeni).toBe(1335);
    const n = (y: string) => J.satirlar.filter((r) => r.tur === "ogrenme-ciktisi" && (r.yas ?? "") === y).length; expect([n(""), n("36-48"), n("48-60"), n("60-72")]).toEqual([76, 50, 60, 76]);
    expect(report.turler["surec-bileseni"]).toBe(564); expect(checkDump(J.satirlar.map((r) => ({ ...r, id: "", durum: "bekliyor", sort: 0 })) as DumpRow[])).toEqual([]);
  });
  it("kaynağı, sürümü ve erişim tarihi kayıtlı", () => { expect(J.surum.belge_url).toMatch(/^https:\/\/tymm\.meb\.gov\.tr\//); expect(J.surum.belge_sha256).toMatch(/^[0-9a-f]{64}$/); expect(J.surum.erisim_tarihi).toMatch(/^2026-/); });
  it("CSV'ye çevrilip geri okununca aynı kalır", () => { const { rows, report } = run(parseFile(toCsv(J.satirlar)) as Partial<Row>[], J.satirlar); expect(rows.length).toBe(1335); expect(report.ayni).toBe(1335); });
});
describe("içe aktarma denetimi", () => {
  it("eksik alan, bilinmeyen tür ve olmayan üst kaydı raporlar", () => {
    const { rows, report } = run([...base, { tur: "ogrenme-ciktisi", kod: "Y.1", ad: "Kopuk", ust: "Y", sayfa: 1 }, { tur: "baska" as never, kod: "1", ad: "?" }, { tur: "deger", kod: "D1", ad: "" }]);
    expect(rows.length).toBe(5); expect(report.hatalar.map((h) => h.satir)).toEqual([6, 7, 8]);
  });
  it("üst kaydı hatalı olan zinciri de almaz", () => expect(run([base[0], { ...base[1], ad: "" }, ...base.slice(2)]).rows.map((r) => r.tur)).toEqual(["yas-grubu"]));
  it("yineleneni ayıklar, kod çakışmasında iki satırı da almaz", () => {
    expect(run([...base, base[1]]).report.yinelenen.length).toBe(1);
    const c = run([...base, { ...base[4], ad: "Dokunur" }]); expect(c.report.hatalar.length).toBe(2); expect(c.rows.some((r) => r.tur === "surec-bileseni")).toBe(false);
  });
  it("değişen ifadeyi gösterir", () => { const old = run(base).rows, r = run([{ ...base[2], ad: "Yeni çıktı" }], old).report; expect(r.degisen).toEqual([expect.objectContaining({ eski: "Çıktı", yeni: "Yeni çıktı" })]); });
  it("tırnaklı, noktalı virgüllü CSV okur; bozuk dosyayı reddeder", () => { expect(parseFile('tur;ad\r\nkavram;"a;b ""c"""')[0].ad).toBe('a;b "c"'); expect(() => parseFile('tur;ad\nkavram;"a')).toThrow(/tırnak/); expect(() => parseFile("{bozuk")).toThrow(/JSON/); expect(() => parseFile("a;b\n1;2")).toThrow(/sütun/); });
});
it("sürüm farkını bulur, sayfa değişikliğini fark saymaz", () => {
  const a = run(base).rows, b = a.map((r) => ({ ...r, sayfa: 9, ad: r.kod === "a" ? "İnceler" : r.ad })).filter((r) => r.tur !== "yas-grubu"); const d = compareVersions(a, b);
  expect([d.eklenen.length, d.kaldirilan.length, d.degisen.length]).toEqual([0, 1, 1]);
});
it("yapay zekâ metninden kodları çıkarır, düz metni bozmaz", () => {
  for (const k of ["MAB.1", "TADB.2.a", "D17.2.4", "SDB2.1.SB3.G1", "OB4.1.SB2", "E1.1"]) expect(stripCodes(`Amaç (${k}) sayma`)).toBe("Amaç sayma");
  const s = "Saat 10.30'da 3.5 cm kâğıt kesin.\nA4 kâğıt, 48–60 ay. TDK. 1. adım"; expect(stripCodes(s)).toBe(s);
  expect(JSON.parse(stripCodes(`{"a": "x (MAB.1).", "b": 2}`))).toEqual({ a: "x.", b: 2 });
});
