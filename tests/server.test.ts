import { createHmac } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { GAME_CATS, GAMES } from "@/games/catalog";
import { CUSTOM_KINDS, customRounds, customSchema, emptyCustom, emptyTur, problems, type CustomKind } from "@/games/custom";
import { makeRounds, type Pic, type Round } from "@/games/engine";
import { renderMail } from "@/server/mail";
import { paytr } from "@/server/payments/paytr";
import { decrypt, encrypt } from "@/server/system";

describe("PayTR bildirimi", () => {
  const s = { merchant_id: "1", merchant_key: "anahtar", merchant_salt: "tuz" };
  const form = (o: Record<string, string>, key = s.merchant_key) => { const f = { merchant_oid: "MF1", status: "success", total_amount: "9900", ...o }; return new URLSearchParams({ hash: createHmac("sha256", key).update(f.merchant_oid + s.merchant_salt + f.status + f.total_amount).digest("base64"), ...f }); };
  it("doğru imzayı kabul eder", () => expect(paytr.verifyWebhook(form({}), s)).toMatchObject({ valid: true, paid: true, amountKurus: 9900, ref: "MF1" }));
  it("yanlış imzayı ve sonradan değişen tutarı reddeder", () => { expect(paytr.verifyWebhook(form({}, "baska"), s).valid).toBe(false); const f = form({}); f.set("total_amount", "1"); expect(paytr.verifyWebhook(f, s).valid).toBe(false); });
  it("imzasız isteği ve boş anahtarı reddeder", () => { const f = form({}); f.delete("hash"); expect(paytr.verifyWebhook(f, s).valid).toBe(false); expect(paytr.verifyWebhook(form({}), { ...s, merchant_key: "" }).valid).toBe(false); });
  it("başarısız ödemeyi ödenmiş saymaz", () => expect(paytr.verifyWebhook(form({ status: "failed" }), s)).toMatchObject({ valid: true, paid: false }));
});
describe("Gizli anahtar şifreleme", () => {
  beforeAll(() => { process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 3).toString("base64"); });
  it("şifreler ve çözer", () => { const e = encrypt("gizli-ğ"); expect(e).not.toContain("gizli"); expect(decrypt(e)).toBe("gizli-ğ"); });
  it("bozulmuş veriyi açmaz", () => { const b = Buffer.from(encrypt("x1234"), "base64"); b[b.length - 1] ^= 1; expect(() => decrypt(b.toString("base64"))).toThrow(); });
});
it("e-posta şablonları kullanıcı metnini kaçışlar", () => { for (const n of ["hosgeldin", "premium-basladi", "odeme-basarili", "odeme-basarisiz", "uyelik-bitiyor", "uyelik-bitti"]) { const m = renderMail(n, { ad: "<b>Ali</b>", tarih: "2027-01-15T10:00:00Z", tutar: 9900 }); expect(m.html).not.toContain("<b>Ali"); expect(m.subject).toBeTruthy(); expect(m.text).not.toMatch(/undefined|Invalid|NaN/); } });
const sig = (p: Pic) => JSON.stringify({ ...p, label: p.art || p.shape || p.many || p.yer || p.bar ? "" : p.label });
function solvable(r: Round) {
  if (r.t === "sec") { expect(r.opts.length).toBeGreaterThan(1); expect(r.ok.length).toBeGreaterThan(0); const s = r.opts.map(sig); for (const i of r.ok) expect(s.filter((x) => x === s[i]).length).toBe(1); if (r.gap !== undefined) expect(r.gap).toBeLessThanOrEqual(r.show!.length); }
  else if (r.t === "esle") { expect([...r.key].sort()).toEqual(r.left.map((_, i) => i)); expect(new Set(r.left.map(sig)).size).toBe(r.left.length); expect(new Set(r.right.map(sig)).size).toBe(r.right.length); }
  else if (r.t === "hafiza") for (const c of r.cards) expect(r.cards.filter((x) => x.k === c.k).length).toBe(2);
  else if (r.t === "grupla") { expect(r.bins.length).toBeGreaterThan(1); for (const it of r.items) expect(r.bins[it.bin]).toBeTruthy(); }
  else if (r.t === "sirala") expect([...r.order].sort()).toEqual(r.steps.map((_, i) => i));
  else if (r.t === "topla") { for (const w of r.want) expect(r.items.filter((x) => x.k === w.k).length).toBeGreaterThanOrEqual(w.n); expect(r.items.length).toBeGreaterThan(r.want.reduce((a, w) => a + w.n, 0)); }
  else if (r.t === "sohbet") { expect(r.sor.length).toBeGreaterThan(0); expect(r).not.toHaveProperty("ok"); }
  else if (r.t === "balon") { const ok = r.balonlar.filter((b) => b.ok).length; expect(ok).toBeGreaterThan(0); expect(ok).toBeLessThan(r.balonlar.length); }
  else if (r.t === "yapboz") expect(r.c * r.r).toBeGreaterThan(1);
  else if (r.t === "iz") for (const [x, y] of r.yol) expect(x > 4 && x < 156 && y > 4 && y < 80).toBe(true);
  else { expect(r.dizi.length).toBeGreaterThan(1); for (const i of r.dizi) expect(i).toBeLessThan(r.n); }
}
describe("Oyunlar her yaşta çözülebilir", () => {
  for (const g of GAMES) it(g.name, () => { for (const l of ["36-48", "48-60", "60-72"] as const) for (let k = 0; k < 40; k++) { const rs = makeRounds(g.slug, l); expect(rs.length).toBeGreaterThan(0); rs.forEach(solvable); } });
  it("örüntüde boşluğa gelen parça tekrarı sürdürür", () => { for (const l of ["36-48", "48-60", "60-72"] as const) for (let k = 0; k < 60; k++) for (const r of makeRounds("oruntu-tamamla", l)) { if (r.t !== "sec") throw new Error(); const seq = [...r.show!.slice(0, r.gap), r.opts[r.ok[0]], ...r.show!.slice(r.gap)].map((p) => p.art); expect([2, 3].some((n) => seq.every((x, i) => i < n || x === seq[i - n]))).toBe(true); } });
  it("örüntüde yalnızca bir seçenek doğrudur", () => { for (let k = 0; k < 200; k++) for (const r of makeRounds("oruntu-tamamla", "60-72")) { if (r.t !== "sec") throw new Error(); const good = r.opts.filter((o) => { const seq = [...r.show!.slice(0, r.gap), o, ...r.show!.slice(r.gap)].map((p) => p.art); return [2, 3].some((n) => seq.every((x, i) => i < n || x === seq[i - n])); }); expect(good).toEqual([r.opts[r.ok[0]]]); } });
  it("yol: oklar ızgarada kalır ve doğru hedefe varır", () => { const D = { yukari: [0, -1], asagi: [0, 1], sag: [1, 0], sol: [-1, 0] }; for (let k = 0; k < 200; k++) for (const r of makeRounds("yolu-izle", "60-72")) { if (r.t !== "sec") throw new Error(); const y = r.show![0].yol!; let [a, b] = y.start; for (const s of y.steps) { a += D[s][0]; b += D[s][1]; expect(a >= 0 && b >= 0 && a < y.n && b < y.n).toBe(true); } expect(y.cells.find((c) => c.x === a && c.y === b)!.art).toBe(r.opts[r.ok[0]].art); expect(new Set(y.cells.map((c) => `${c.x},${c.y}`)).size).toBe(y.cells.length); } });
  it("her kategoride oyun ve her oyunda tam uygulama rehberi var", () => { for (const c of GAME_CATS) expect(GAMES.some((g) => g.cat === c.slug), c.name).toBe(true); for (const g of GAMES) { expect(GAME_CATS.some((c) => c.slug === g.cat)).toBe(true); for (const [k, v] of Object.entries(g.guide)) expect(v.length, `${g.name} ${k}`).toBeGreaterThan(0); } });
  it("duygu oyunu doğru ya da yanlış cevap taşımaz", () => { for (const l of ["36-48", "48-60", "60-72"] as const) for (const r of makeRounds("duygulari-taniyorum", l)) expect(r.t).toBe("sohbet"); });
});
describe("Öğretmenin hazırladığı oyun", () => {
  const it4 = (l: string[]) => l.map((art, i) => ({ id: String(i), art, label: "", bin: i % 2, ok: i === 0, es: { art: ["balik", "kus", "top", "elma"][i], label: "" } })), make = (k: CustomKind) => customSchema.parse({ turlar: [{ ...emptyTur(k), items: it4(["kedi", "araba", "muz", "ev"]) }] });
  for (const k of Object.keys(CUSTOM_KINDS) as CustomKind[]) it(CUSTOM_KINDS[k].ad, () => { const d = make(k); expect(problems(k, d)).toEqual([]); for (let i = 0; i < 40; i++) customRounds(k, d).forEach(solvable); });
  it("boş oyun oynatılmaz", () => { for (const k of Object.keys(CUSTOM_KINDS) as CustomKind[]) if (k !== "sohbet") expect(problems(k, emptyCustom(k)).length).toBeGreaterThan(0); });
  it("doğru cevabı olmayan, tümü doğru olan ve boş grubu olan oyunu yakalar", () => { const d = make("secme"); d.turlar[0].items.forEach((x) => (x.ok = false)); expect(problems("secme", d).join()).toMatch(/Doğru seçeneği/); d.turlar[0].items.forEach((x) => (x.ok = true)); expect(problems("secme", d).join()).toMatch(/yanlış olmalı/); const g = make("gruplama"); g.turlar[0].items.forEach((x) => (x.bin = 0)); expect(problems("gruplama", g).join()).toMatch(/boş kalmış/); });
  it("dış adresi ve başka klasöre çıkan dosya yolunu reddeder", () => { const f = (img: string) => customSchema.safeParse({ turlar: [{ ...emptyTur("secme"), items: [{ id: "1", label: "", img }] }] }).success, u = "00000000-0000-4000-8000-00000000000a"; expect(f(`${u}/${u}.png`)).toBe(true); for (const x of ["https://x.test/a.png", `../${u}/${u}.png`, `${u}/${u}.svg`, `${u}/../${u}.png`]) expect(f(x)).toBe(false); });
});
