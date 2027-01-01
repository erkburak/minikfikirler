import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { COL } from "@/games/engine";
import { gecer, harfSay, okunusla, RENKLER, SAHNE, YAPBOZ, ZEMINLER } from "@/games/varlik";
import { ART } from "@/scene/art";
import { duzelt, elevenSozler, gunlukSinir, hizadanBol, mp3, okumaSuresi, sessizliktenBol, sozlereBol, sozlereDagit, SESLENDIRME } from "@/server/ai/ses";
import { SOZLER } from "@/server/oyun-varlik";
import { boya, CIZIMLER, cizimYonergesi, eksikIsler, golgele, ISLER, kenarSil, kes, type CizimIsi } from "@/server/oyun-cizim";

const svg = (w: number, h: number, ic: string, zemin = "#FC03F9") => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${zemin}"/>${ic}</svg>`)).png().toBuffer(), is = (o: Partial<CizimIsi> = {}): CizimIsi => ({ tur: "kesme", oran: "1:1", duzen: [2, 2], parcalar: ["a", "b", "c", "d"].map((key) => ({ key, ad: key, konu: key })), ...o });
const raw = async (b: Buffer) => { const { data, info } = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; };
describe("oyun çizimlerinin kesilmesi", () => {
  it("modelin eklediği çerçeve çizgileri ve mor lekeler çizime girmez", async () => {
    const im = await svg(1024, 1024, '<path d="M4 4H1020V1020H4ZM512 0V500M0 512H300M340 512H420" fill="none" stroke="#fff" stroke-width="4"/><rect x="180" y="200" width="150" height="100" fill="#2E7D32"/><ellipse cx="256" cy="420" rx="14" ry="10" fill="#8A2BA0"/><circle cx="768" cy="256" r="120" fill="#F9A825"/><circle cx="768" cy="440" r="14" fill="#3F7FD0"/>'), [a, b2] = await kes(im, is());
    const k = await raw(a!); expect(k.w).toBe(640); expect(Math.abs(k.w / k.h - 1.47)).toBeLessThan(0.08); const m = await raw(b2!); expect(m.h).toBe(640); expect(m.w).toBeLessThan(500); // mavi damla kalır
  });
  it("modelin çizdiği kalın beyaz çerçeve atılır, çizimler bütün kalır", async () => {
    const im = await svg(1024, 1024, '<path d="M10 10H1014V1014H10ZM512 0V1024M0 512H1024" fill="none" stroke="#fff" stroke-width="26"/><circle cx="256" cy="256" r="150" fill="#F9A825"/><rect x="620" y="180" width="300" height="150" fill="#2E7D32"/><rect x="200" y="560" width="112" height="400" fill="#3F7FD0"/><circle cx="768" cy="768" r="190" fill="#E5484D"/>');
    const l = await kes(im, is()); expect(l.every(Boolean)).toBe(true); const [a, b, c, d] = await Promise.all(l.map((x) => raw(x!)));
    expect(Math.abs(a.w / a.h - 1)).toBeLessThan(0.05); expect(Math.abs(b.w / b.h - 2)).toBeLessThan(0.1); expect(Math.abs(c.h / c.w - 3.57)).toBeLessThan(0.2); expect(Math.abs(d.w / d.h - 1)).toBeLessThan(0.05); expect(a.data[3]).toBeLessThan(20);
    // Çerçevesiyle kaydedilmiş hazır çizim de "Kenarlarını temizle" ile kurtulur
    const eski = await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640"><rect x="9" y="9" width="622" height="622" fill="none" stroke="#fff" stroke-width="18"/><circle cx="320" cy="320" r="180" fill="#F28B36"/></svg>')).webp({ lossless: true }).toBuffer(), y = await raw((await kenarSil(eski))!); expect(y.w).toBe(640); expect([...y.data.subarray((320 * 640 + 40) * 4, (320 * 640 + 40) * 4 + 3)]).not.toEqual([255, 255, 255]); expect(y.data[(320 * 640 + 40) * 4 + 3]).toBeGreaterThan(200);
  });
  it("zeminin kenara vuran pembe yansıması silinir, dış çizgi ve mor çizim bozulmaz", async () => {
    // Pembe yansımalı krem daire (dışında ince koyu çizgi), aynı yansımayla mor daire
    const isikli = (x: number, renk: string, kenar: string) => `<circle cx="${x}" cy="256" r="170" fill="#2a1a18"/><circle cx="${x}" cy="256" r="165" fill="${kenar}"/><circle cx="${x}" cy="256" r="158" fill="${renk}"/>`, im = await svg(1024, 1024, isikli(256, "#F2E3C4", "#F4B4D2") + isikli(768, "#8656B0", "#9A48BE"));
    const [krem, mor] = await kes(im, is()), bak = async (b: Buffer, pay: number) => { const { data, w, h } = await raw(b), i = (Math.floor(h / 2) * w + Math.round(w * pay)) * 4; return [...data.subarray(i, i + 4)]; };
    const [r, g, b, s] = await bak(krem!, 0.03); expect(s).toBe(255); expect(Math.min(r, b) - g).toBeLessThan(14); const m = await bak(mor!, 0.5); expect(Math.abs(m[0] - 0x86) + Math.abs(m[1] - 0x56) + Math.abs(m[2] - 0xb0)).toBeLessThan(24);
    const { data, w, h } = await raw(krem!); let koyu = 0, acili = 0; for (let aci = 0; aci < 360; aci += 3) { const R = w / 2 - 10, x = Math.round(w / 2 + R * Math.cos((aci * Math.PI) / 180)), y = Math.round(h / 2 + R * Math.sin((aci * Math.PI) / 180)), i = (y * w + x) * 4; acili++; if (data[i] < 120 && data[i + 3] > 150) koyu++; } expect(koyu / acili).toBeGreaterThan(0.9);
    expect(await kenarSil(await sharp({ create: { width: 60, height: 60, channels: 3, background: "#abc" } }).png().toBuffer())).toBeNull(); expect(await kenarSil(krem!)).toBeInstanceOf(Buffer);
  });
  it("dört çizim ayrılır, zemin saydam olur ve zeminin rengi kenarda kalmaz", async () => {
    // Sol üst: hücre sınırını biraz aşan elips; sağ üst: bulut ve ayrı damlaları; sol alt: beyaz kart; sağ alt: mor kare
    const im = await svg(1024, 1024, `<ellipse cx="270" cy="256" rx="250" ry="120" fill="#E5484D"/><ellipse cx="780" cy="180" rx="150" ry="80" fill="#9fb8d8"/><circle cx="720" cy="330" r="18" fill="#3F7FD0"/><circle cx="840" cy="340" r="18" fill="#3F7FD0"/><rect x="100" y="620" width="300" height="300" rx="30" fill="#fff" stroke="#333" stroke-width="8"/><rect x="640" y="640" width="260" height="260" fill="#8656B0"/>`);
    const l = await kes(im, is()); expect(l.every(Boolean)).toBe(true); const [a, b, c, d] = await Promise.all(l.map((x) => raw(x!)));
    expect(a.w / a.h).toBeCloseTo(500 / 240, 1); expect(b.h / b.w).toBeGreaterThan(0.75); /* damlalar bulutla birlikte */ expect(c.w / c.h).toBeCloseTo(1, 1); expect(d.data[(d.w * (d.h >> 1) + (d.w >> 1)) * 4 + 3]).toBe(255);
    for (const q of [a, b, c, d]) { let kirli = 0, dolu = 0; for (let i = 0; i < q.data.length; i += 4) if (q.data[i + 3] > 60) { dolu++; const [R, G, B] = q.data.subarray(i, i + 3); if (Math.min(R, B) - G > 110) kirli++; } expect(dolu).toBeGreaterThan(5000); expect(kirli / dolu).toBeLessThan(0.002); }
    expect(a.data[3]).toBe(0);
  });
  it("istenen düz zemin gelmemişse parça üretilmez, boş hücre atlanır", async () => { expect(await kes(await svg(512, 512, "<circle cx='128' cy='128' r='80' fill='red'/>", "#fff"), is())).toEqual([null, null, null, null]); const l = await kes(await svg(512, 512, "<circle cx='128' cy='128' r='80' fill='red'/>"), is()); expect(l.map(Boolean)).toEqual([true, false, false, false]); });
  it("sahneler ortadan bölünür ve ara çizgi atılır", async () => { const l = await kes(await svg(1024, 1024, ["#E5484D", "#3F7FD0", "#4CA65A", "#F28B36"].map((f, i) => `<rect x="${(i % 2) * 518}" y="${(i >> 1) * 518}" width="506" height="506" fill="${f}"/>`).join(""), "#fff"), is({ tur: "sahne" })); const r = await raw(l[3]!); expect([r.w, r.h]).toEqual([720, 720]); for (const i of [0, r.w - 1, r.w * (r.h - 1), r.w * r.h - 1]) expect(r.data[i * 4 + 2]).toBeLessThan(120); });
  it("gölge ve boyama dış hattı korur", async () => {
    const [a] = await kes(await svg(512, 512, "<circle cx='128' cy='128' r='90' fill='#E5484D'/><circle cx='110' cy='100' r='16' fill='#fff'/>"), is()), g = await raw(await golgele(a!)), m = await raw(await boya(a!, "3f7fd0")), orta = (q: { data: Buffer; w: number; h: number }, x = 0.6, y = 0.7) => [...q.data.subarray((Math.floor(q.h * y) * q.w + Math.floor(q.w * x)) * 4, (Math.floor(q.h * y) * q.w + Math.floor(q.w * x)) * 4 + 4)];
    expect(g.data[3]).toBe(0); expect(orta(g)[3]).toBeGreaterThan(240); expect(Math.abs(orta(g)[0] - 0x4a)).toBeLessThan(12); const [R, , B] = orta(m); expect(B - R).toBeGreaterThan(90); const beyaz = orta(m, 0.4, 0.345); expect(Math.min(...beyaz.slice(0, 3))).toBeGreaterThan(225);
  });
});
describe("oyun çizimlerinin listesi", () => {
  it("oyunların kullandığı her çizim, sahne ve zemin listede; anahtarlar tekil", () => { const k = CIZIMLER.map((c) => c.key); expect(new Set(k).size).toBe(k.length); const gerek = [...Object.keys(ART).filter((a) => a !== "bayrak"), ...Object.values(SAHNE), ...YAPBOZ.map((y) => y[0]), ...ZEMINLER.map((z) => `zemin-${z}`), ...["selam", "anlat", "sevin", "dusun"].map((d) => `minik-${d}`), "sepet", "madalya", "balonlar", "kart"]; expect(gerek.filter((x) => !k.includes(x))).toEqual([]); for (const x of k) expect(x).toMatch(/^[a-z0-9_-]{1,80}$/); });
  it("yönergeler bütün parçaları adıyla ister", () => { for (const i of ISLER) { const y = cizimYonergesi(i); for (const p of i.parcalar) expect(y).toContain(p.konu); expect(i.parcalar.length).toBeLessThanOrEqual(i.duzen[0] * i.duzen[1]); } });
  it("tek eksik için takım bozulmaz, dağınık eksikler birleştirilir", () => { expect(eksikIsler(new Set(["elma", "davul", "kedi"]))).toHaveLength(1); expect(eksikIsler(new Set(["mutlu"]))[0].parcalar).toHaveLength(6); { const h = eksikIsler(new Set(CIZIMLER.map((c) => c.key))), k = h.flatMap((i) => i.parcalar.map((p) => p.key)); expect([...k].sort()).toEqual(CIZIMLER.map((c) => c.key).sort()); expect(h.length).toBeLessThanOrEqual(ISLER.length); } expect(eksikIsler(new Set(["marakas", "flut", "baglama", "ksilofon", "tas", "kasik", "bilye", "sandik", "musluk", "havlu", "harita", "sandik-acik"]))).toHaveLength(3); expect(eksikIsler(new Set())).toEqual([]); });
  it("boyanabilen renkler oyun renkleriyle aynı", () => expect([...RENKLER].sort()).toEqual(COL.map((c) => c[1]).sort()));
});
describe("ses kayıtları", () => {
  const HZ = 24_000, sin = (sn: number, g = 5000) => Int16Array.from({ length: Math.round(sn * HZ) }, (_, i) => Math.sin(i / 12) * g), bos = (sn: number) => new Int16Array(Math.round(sn * HZ)), bir = (...l: Int16Array[]) => { const o = new Int16Array(l.reduce((t, x) => t + x.length, 0)); let i = 0; for (const x of l) { o.set(x, i); i += x.length; } return o; };
  it("baştaki ve sondaki sessizlik atılır, düzey eşitlenir", () => { const kisik = duzelt(bir(bos(0.8), sin(1, 900), bos(1.2))), gur = duzelt(bir(sin(1, 20000), bos(0.5))); expect(kisik.length / HZ).toBeGreaterThan(0.95); expect(kisik.length / HZ).toBeLessThan(1.3); const tepe = (p: Int16Array) => p.reduce((t, x) => Math.max(t, Math.abs(x)), 0); expect(Math.abs(tepe(kisik) - tepe(gur)) / tepe(gur)).toBeLessThan(0.1); expect(duzelt(bos(1))).toHaveLength(0); });
  it("sayılar sessizlikten bölünür, sayı tutmazsa bölünmez", () => { const p = bir(bos(0.2), sin(0.3), bos(0.6), sin(0.4), bos(0.5), sin(0.35), bos(0.4)); expect(sessizliktenBol(p, 3)).toHaveLength(3); expect(sessizliktenBol(p, 4)).toBeNull(); expect(sessizliktenBol(p, 2)).toBeNull(); });
  it("grup hâlinde okunan sözler süreleriyle denetlenir: içteki kısa durak sorun olmaz, kayan parçalar reddedilir", () => {
    const soz = ["Kedi.", "Harika! Birlikte çok güzel saydık, devam edelim.", "Elma.", "Hangi resim ötekilerden farklı? Dikkatle bakalım."], sure = soz.map(okumaSuresi);
    const iyi = bir(bos(0.2), sin(0.7), bos(1.1), sin(0.8), bos(0.4), sin(2.9), bos(1), sin(0.65), bos(1.2), sin(1.8), bos(0.45), sin(1.7), bos(0.3)), l = sozlereBol(iyi, sure); expect(l.every(Boolean)).toBe(true); expect(l[1]!.length / 24000).toBeGreaterThan(3.9); expect(l[2]!.length / 24000).toBeLessThan(1);
    // İlk iki söz birleşmiş, son söz bölünmüş: sayı tutsa da kabul edilmez
    const kayik = bir(bos(0.2), sin(4.7), bos(1.1), sin(0.65), bos(1), sin(1.8), bos(1), sin(1.7), bos(0.3)); expect(sozlereBol(kayik, sure).slice(0, 3)).toEqual([null, null, null]);
  });
  it("oyunların gerçek sözleri rastgele duraklarla okunduğunda hiçbir söz başkasının sesini almaz", () => {
    let t = 7; const r = () => ((t = (t * 48271) % 2147483647) / 2147483647), nor = () => Math.sqrt(-2 * Math.log(r())) * Math.cos(6.283 * r()), ara = (a: number, b: number) => Math.round((a + r() * (b - a)) * 50); let yanlis = 0, bos_ = 0, hepsi = 0;
    for (let tur = 0; tur < 400; tur++) {
      const bas = Math.floor(r() * (SOZLER.length - 15)), l = SOZLER.slice(bas, bas + 15).map((x) => x.okunan), hiz = 0.75 + r() * 0.7, p: [number, number][] = [], gercek: [number, number][] = []; let i = 10;
      for (const m of l) { const parca = m.split(/(?<=[.!?,:…])\s+/), sure = okumaSuresi(m) * 50 * hiz * Math.exp(nor() * 0.17), ic = parca.slice(1).map((_, q) => (/,$/.test(parca[q]) ? ara(0.14, 0.4) : ara(0.25, 0.75))), konus = Math.max(sure * 0.45, sure - ic.reduce((a, b) => a + b, 0)), ilk = i; parca.forEach((q, n) => { const d = Math.max(8, Math.round((konus * q.length) / m.length)); p.push([i, i + d]); i += d + (ic[n] ?? 0); }); gercek.push([ilk, i]); i += r() < 0.06 ? ara(0.35, 0.6) : ara(0.8, 1.8); }
      sozlereDagit(p, l.map(okumaSuresi)).forEach((x, n) => { hepsi++; if (!x) bos_++; else if (x[0] !== gercek[n][0] || x[1] !== gercek[n][1]) yanlis++; });
    }
    expect(yanlis / hepsi).toBeLessThan(0.002); expect(bos_ / hepsi).toBeLessThan(0.15);
  });
  it("hizalamayla bölünen sözler aradaki duraktan kesilir; durak yoksa ya da süre tutmuyorsa o söz boş kalır", () => {
    const p = bir(bos(0.3), sin(0.6), bos(0.5), sin(1.2), bos(0.4), sin(0.7), bos(0.3)), sure = [0.8, 1.4, 0.8], sn = (x: Int16Array | null) => x && duzelt(x).length / HZ;
    // Hizalama 80-120 ms kaymış olsa da söz bütündür
    const l = hizadanBol(p, [[0.3, 1], [1.32, 2.5], [2.9, 3.7]], sure).map(sn); [0.6, 1.2, 0.7].forEach((x, i) => { expect(l[i]!).toBeGreaterThan(x); expect(l[i]!).toBeLessThan(x + 0.25); });
    const bitisik = bir(bos(0.3), sin(1.8), bos(0.4), sin(0.7), bos(0.3)); expect(hizadanBol(bitisik, [[0.3, 0.9], [0.95, 2.1], [2.5, 3.2]], sure).map(Boolean)).toEqual([false, false, true]);
    expect(hizadanBol(p, [[0.3, 0.9], [1.4, 2.6], [3, 3.7]], [0.8, 0.3, 0.8]).map(Boolean)).toEqual([true, false, true]);
  });
  it("ElevenLabs'te sözler tek istekte, kendi dilinde okunur ve ayrılır; harf doğru sayılır", async () => {
    const once = globalThis.fetch, gelen: { url: string; g: { text: string; language_code?: string } }[] = [], soz = ["A cat!", "Where is the dog?", "Ten!"];
    globalThis.fetch = (async (url: string, i: RequestInit) => { const g = JSON.parse(String(i.body)); gelen.push({ url, g }); const h = [...(g.text as string)], z = h.map((_, q) => 0.2 + q * 0.06 + (g.text.slice(0, q).match(/\n\n/g)?.length ?? 0) * 0.4), pcm = new Int16Array(Math.ceil((z.at(-1)! + 0.5) * HZ)); h.forEach((c, q) => { if (c !== "\n") pcm.set(sin(0.06), Math.round(z[q] * HZ)); }); return Response.json({ audio_base64: Buffer.from(pcm.buffer).toString("base64"), alignment: { characters: h, character_start_times_seconds: z, character_end_times_seconds: z.map((x) => x + 0.06) } }); }) as unknown as typeof fetch;
    try { const r = await elevenSozler({ key: "k", model: "eleven_v4", ses: "v", dil: "en", sozler: soz }); expect(gelen).toHaveLength(1); expect(gelen[0].url).toContain("/with-timestamps"); expect(gelen[0].g).toMatchObject({ language_code: "en", text: soz.join("\n\n") }); r.parca.forEach((x, i) => { const s = duzelt(x!).length / HZ; expect(s).toBeGreaterThan(soz[i].length * 0.06 - 0.03); expect(s).toBeLessThan(soz[i].length * 0.06 + 0.25); }); expect(soz.reduce((t, s) => t + harfSay(`en|${s}`), 0) - 2).toBe(gelen[0].g.text.length); } finally { globalThis.fetch = once; }
  });
  it("günlük sınır hatası tanınır ve ne zaman yenileneceği okunur", () => { const m = (s: string) => `HTTP 429: Rate limit exceeded (limit: 100 requests per day on Tier 1). Please retry in ${s} or upgrade`; expect(gunlukSinir(m("3h32m32s"))).toBe("3 saat 32 dakika"); expect(gunlukSinir(m("12m4s"))).toBe("12 dakika"); expect(gunlukSinir(m("40s"))).toBe("birkaç saat"); expect(gunlukSinir("limit: 10 requests per minute. Please retry in 12s")).toBeNull(); });
  it("MP3 dosyası üretilir", () => { const m = mp3(sin(1)); expect(m.ms).toBe(1000); expect(m.bytes[0]).toBe(0xff); expect(m.bytes.length).toBeGreaterThan(6000); expect(m.bytes.length).toBeLessThan(11000); });
});

describe("okunuş düzeltmeleri", () => {
  it("sözlükteki sözcük ekiyle ve büyük harfiyle birlikte değişir, benzer sözcüklere dokunulmaz", () => {
    const s = { "zürafa": "züraafa", at: "aat", "ışık": "ışşık" };
    expect(okunusla("Zürafa deyince uzanalım, zürafanın boynu!", s)).toBe("Züraafa deyince uzanalım, züraafanın boynu!"); expect(okunusla("At atladı, atı bul. Işık yandı.", s)).toBe("Aat atladı, atı bul. Işşık yandı.");
    expect(okunusla("Evet, fare!", s)).toBe("Evet, fare!"); expect(gecer("Evet, zürafa!", "zürafa")).toBe(true); expect(gecer("Zürafalar nerede?", "zürafa")).toBe(true); expect(gecer("Atkı", "at")).toBe(false);
  });
  it("Gemini'ye dil Türkçe diye bildirilir; değer geri çevrilirse sıradaki denenir", async () => {
    const eski = globalThis.fetch, giden: unknown[] = []; const ses = Buffer.alloc(24_000, 1).toString("base64");
    globalThis.fetch = (async (_: string, o: RequestInit) => { const l = JSON.parse(String(o.body)).generation_config.speech_config[0].language; giden.push(l); return l === "tr-TR" ? new Response(JSON.stringify({ error: { message: "Invalid value at speech_config.language" } }), { status: 400 }) : new Response(JSON.stringify({ steps: [{ content: [{ type: "audio", data: ses }] }] })); }) as typeof fetch;
    try { const i = { key: "k", model: "gemini-3.8-flash-tts", ses: "Sulafat", tarz: "", metin: "Zürafa!" }; expect((await SESLENDIRME.gemini.oku(i)).pcm.length).toBe(12_000); await SESLENDIRME.gemini.oku(i); expect(giden).toEqual(["tr-TR", "tr", "tr"]); await SESLENDIRME.gemini.oku({ ...i, metin: "A cat!", dil: "en" }); expect(giden.at(-1)).toBe("en"); } finally { globalThis.fetch = eski; }
  });
});
