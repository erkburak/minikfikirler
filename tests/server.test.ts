import { ingMi } from "@/games/ingilizce";
import { ingOynanir } from "./ingilizce-ortak";
import { createHmac } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { GAME_CATS, GAMES } from "@/games/catalog";
import { CUSTOM_KINDS, customRounds, emptyCustom, emptyTur, problems, type CustomKind } from "@/games/custom";
import { customSchema } from "@/games/custom-sema";
import { hecele, KARISIM, karistir, olduSozu, sonuclar, type Boya, type CanliRound } from "@/games/canli";
import { makeRounds, type Pic, type Round } from "@/games/engine";
import { alan, cek, damlat, EBRU_RENK, noktaSayisi, serpme, type Damla } from "@/games/ebru";
import { SAYILAR20, type KesifRound } from "@/games/kesif";
import { ART } from "@/scene/art";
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
  else if (r.t === "zil") { expect(r.dizi.length).toBeGreaterThan(1); for (const i of r.dizi) expect(i).toBeLessThan(r.n); }
  else if (ingMi(r)) ingOynanir(r);
  else canli(r);
}
/** Canlı oyunlar: her tur sonuna kadar oynanabilir ve yalnızca var olan çizimleri kullanır. */
function canli(r: Round & (CanliRound | KesifRound)) {
  const cizim = (a: string) => expect(ART[a], a).toBeTruthy();
  switch (r.t) {
    case "dans": expect(r.pozlar.length).toBeGreaterThan(r.sec ? 1 : 0); r.pozlar.forEach((p) => p.art.startsWith("minik") || cizim(p.art)); expect(r.sozler).toEqual(expect.arrayContaining(r.pozlar.map((p) => p.soz))); break;
    case "komut": expect(new Set(r.dizi).size).toBeGreaterThan(1); r.dizi.forEach((k, i) => expect(k === r.dizi[i - 1] && k === r.dizi[i - 2]).toBe(false)); break;
    case "hece": expect(r.hece.join("")).toBe(ART[r.art].name.toLocaleLowerCase("tr")); break;
    case "vurus": expect(r.opts.filter((o) => o.hece.length === r.n)).toEqual([r.opts[r.ok]]); break;
    case "fener": { expect(r.ara.length).toBeLessThanOrEqual(r.nesneler.length); expect(new Set(r.nesneler.map((n) => n.art)).size).toBe(r.nesneler.length); r.nesneler.forEach((n, i) => { cizim(n.art); expect(n.x > 5 && n.x < 95 && n.y > 28 && n.y < 84, `${n.x},${n.y}`).toBe(true); r.nesneler.slice(i + 1).forEach((m) => expect(Math.abs(n.x - m.x) > 12 || Math.abs(n.y - m.y) > 20).toBe(true)); }); break; }
    case "perde": { const e = r.kayip.map((i) => r.nesneler[i]); expect(new Set(r.nesneler).size).toBe(r.nesneler.length); e.forEach((a) => expect(r.opts).toContain(a)); expect(r.opts.filter((a) => r.nesneler.includes(a)).length).toBe(e.length); expect(r.opts.length).toBeGreaterThan(e.length); break; }
    case "kod": { // Yağmura girmeden bütün duraklara sırayla ulaşan bir yol vardır ve plana sığar.
      let [x, y] = r.bas, top = 0; for (const d of r.duraklar) { const g = new Map([[`${x},${y}`, 0]]), s = [[x, y]]; while (s.length) { const [a, b] = s.shift()!; for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const c = a + dx, e = b + dy, k = `${c},${e}`; if (c < 0 || e < 0 || c >= r.c || e >= r.r || g.has(k) || r.engel.some((q) => q[0] === c && q[1] === e)) continue; g.set(k, g.get(`${a},${b}`)! + 1); s.push([c, e]); } } const m = g.get(`${d.x},${d.y}`); expect(m).toBeGreaterThan(0); top += m!; [x, y] = [d.x, d.y]; }
      expect(top).toBeLessThanOrEqual(12); expect(top).toBeGreaterThanOrEqual(r.hemen ? 2 : 3); break; }
    case "tart": expect(Math.max(...r.iki.map((y) => y.kg)) / Math.min(...r.iki.map((y) => y.kg))).toBeGreaterThan(1.9); break;
    case "esitle": expect(r.kg).toBe(r.sol.reduce((t, y) => t + y.kg, 0)); expect(Number.isInteger(r.kg) && r.kg > 0 && r.kg <= 8).toBe(true); break;
    case "karisim": { const s = sonuclar(r.renkler, r.kac); expect(s.every((k) => KARISIM[k])).toBe(true); if (r.hedef) { expect(s).toContain(r.hedef); cizim(r.art!); } else expect(s.length).toBeGreaterThanOrEqual(r.kesif); expect(r.sozler).toEqual(expect.arrayContaining(s.map(olduSozu))); break; }
    case "oylama": expect(new Set(r.opts.map((o) => o.ad)).size).toBe(r.opts.length); expect(r.opts.length).toBeGreaterThan(1); r.opts.forEach((o) => cizim(o.art)); expect(r.sozler).toEqual(expect.arrayContaining(SAYILAR20)); break;
    case "su": expect(r.dizi.some((d) => d.yuzer) && r.dizi.some((d) => !d.yuzer)).toBe(true); expect(new Set(r.dizi.map((d) => d.art)).size).toBe(r.dizi.length); r.dizi.forEach((d) => { cizim(d.art); expect(d.yuzer).toBe(!["tas", "kasik", "bilye", "anahtar", "makas", "havuc", "uzum"].includes(d.art)); }); break;
    case "hamur": expect(r.sekiller).toContain("kayik"); expect(r.sekiller).not.toContain("top"); break;
    case "kayik": expect(r.dar).toBeGreaterThan(1); expect(r.genis).toBeGreaterThan(r.dar); expect(r.genis).toBeLessThanOrEqual(10); break;
    case "harita": { const h = r.esyalar.map((e) => `${e.s},${e.k}`); expect(new Set(h).size).toBe(h.length); r.esyalar.forEach((e) => { cizim(e.art); expect(e.s >= 0 && e.s < 4 && e.k >= 0 && e.k < 3).toBe(true); }); expect(r.esyalar[r.hedef]).toBeTruthy(); break; }
    case "kukla": expect(r.kimler.length).toBeGreaterThan(r.kac); [...r.kimler, ...r.olaylar].forEach(cizim); expect(new Set(r.kimler).size).toBe(r.kimler.length); expect(r.bolumler.at(-1)).toBe(4); expect(r.bolumler[0]).toBe(0); break;
    case "orkestra": { let h = "hizli", g = "kuvvetli"; r.calgilar.forEach(cizim); for (const e of r.emirler) { expect((e.hiz && e.hiz !== h) || (e.guc && e.guc !== g)).toBeTruthy(); h = e.hiz ?? h; g = e.guc ?? g; } break; } // her emir gerçekten bir şey değiştirir
    case "kulak": r.calgilar.forEach(cizim); r.ara.forEach((c) => expect(r.calgilar).toContain(c)); expect(r.calgilar.length).toBeGreaterThan(r.ara.length); if (r.sustu) expect(r.ara.length).toBe(1); break;
    case "ebru": expect(r.ask.length).toBeGreaterThan(5); break;
    case "el": expect(r.is === "ov").toBe(!!r.bolge); expect([10, 20]).toContain(r.kac); break;
  }
}
describe("Ebru teknesi", () => {
  const yeni = () => { const l: Damla[] = []; for (const d of serpme(30, EBRU_RENK.map((x) => x[1]), () => 0.37)) damlat(l, d.x + l.length, d.y, d.r, d.renk); return l; };
  it("yeni damla ötekileri iter ama küçültmez", () => { const l: Damla[] = []; damlat(l, 60, 45, 12, "#111111"); const a = alan(l[0].n); damlat(l, 62, 45, 10, "#222222"); expect(alan(l[0].n)).toBeGreaterThan(a * 0.97); expect(alan(l[0].n) - alan(l[1].n)).toBeLessThan(a * 1.03); expect(l).toHaveLength(2); });
  it("çubuk yakındaki boyayı sürükler, uzaktakini bırakır", () => { const l: Damla[] = []; damlat(l, 30, 45, 6, "#111111"); damlat(l, 130, 45, 6, "#222222"); const once = l[1].n.slice(); cek(l, 30, 45, 40, 0); expect(Math.max(...l[0].n.filter((_, i) => i % 2 === 0))).toBeGreaterThan(60); expect(l[1].n.slice(0, 40)).toEqual(once.slice(0, 40)); });
  it("uzun oyunda nokta sayısı sınırda kalır ve sayılar bozulmaz", () => { const l = yeni(); for (let i = 0; i < 6; i++) cek(l, 80, i % 2 ? 94 : -4, 0, i % 2 ? -98 : 98, { ara: 9, dikey: true }); expect(noktaSayisi(l)).toBeLessThan(40_000); expect(l.every((d) => d.n.every(Number.isFinite))).toBe(true); });
});
describe("Canlı oyunların kuralları", () => {
  it("sözcükler hecelerine doğru ayrılır", () => { for (const s of ["to-puz", "ke-le-bek", "por-ta-kal", "kap-lum-ba-ğa", "o-to-büs", "tren", "gök-ku-şa-ğı", "a-ra-ba", "türk-çe", "sa-at"]) expect(hecele(s.replaceAll("-", "")).join("-")).toBe(s); });
  it("renkler bilindiği gibi karışır; sıra sonucu değiştirmez", () => { const k = (...l: Boya[]) => KARISIM[karistir(l)][0]; expect([k("k", "s"), k("s", "k"), k("m", "s"), k("k", "m"), k("k", "b"), k("k", "s", "m")]).toEqual(["Turuncu", "Turuncu", "Yeşil", "Mor", "Pembe", "Kahverengi"]); });
});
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
