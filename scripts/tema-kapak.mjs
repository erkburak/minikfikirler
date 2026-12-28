// Tema kapaklarını yayındaki çizimlerden kurar: node scripts/tema-kapak.mjs [site adresi] [yalnızca şu temalar...]
// Çıktı: public/temalar/<tema>.webp (1280×800), <tema>-k.webp (640×400), <tema>.jpg (paylaşım, 1200×630). Yapay zekâ kullanmaz.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
const [SITE = "https://minikfikirler.com", ...YALNIZ] = process.argv.slice(2), W = 1280, H = 800, DEPO = join(tmpdir(), "minik-cizim"), CIKTI = "public/temalar";
mkdirSync(DEPO, { recursive: true }); mkdirSync(CIKTI, { recursive: true });
const cizim = async (k) => { const f = join(DEPO, k + ".webp"); if (!existsSync(f)) { const r = await fetch(`${SITE}/api/oyun-varlik/cizim/${k}`); if (!r.ok) throw new Error(`${k}: ${r.status}`); writeFileSync(f, Buffer.from(await r.arrayBuffer())); } return readFileSync(f); };
/** Kesme çizim: [anahtar, orta x, alt y, genişlik, { d: açı, f: ayna, g: yerde gölge, o: saydamlık }] */
const C = (k, x, y, w, o = {}) => ({ k, x, y, w, ...o });
const SERIT = (...l) => ({ serit: l });
const T = {
  uzay: { z: "zemin-gece", koyu: 0.72, l: [C("dunya", 170, 860, 430), C("ay", 250, 330, 200, { d: -12 }), C("gezegen", 1040, 380, 330, { d: -8 }), C("yildiz", 480, 210, 90, { d: -10 }), C("yildiz", 830, 150, 64, { d: 14 }), C("yildiz", 1130, 620, 110, { d: 10 }), C("yildiz", 900, 760, 60, { d: -14 }), C("roket", 640, 740, 300, { d: 14 })] },
  hayvanlar: { z: "zemin-cayir", l: [C("kus", 190, 250, 130), C("kelebek", 1080, 230, 120, { d: 14 }), C("fil", 300, 640, 400, { g: 1 }), C("ayi", 985, 640, 300, { g: 1 }), C("aslan", 640, 690, 390, { g: 1 }), C("kopek", 1150, 760, 210, { g: 1 }), C("tavsan", 850, 770, 150, { g: 1 }), C("kedi", 420, 775, 180, { g: 1 }), C("kaplumbaga", 145, 775, 210, { g: 1 })] },
  "deniz-yasami": { z: "zemin-deniz", l: [C("balina", 760, 440, 620), C("balik", 250, 330, 220, { d: -8 }), C("balik", 1090, 620, 170, { f: 1, d: 6 }), C("ahtapot", 380, 730, 330), C("kaplumbaga", 820, 740, 290, { d: -6 })] },
  orman: { z: "zemin-orman", l: [C("agac", 180, 640, 380, { g: 1 }), C("kus", 960, 270, 130, { f: 1 }), C("kelebek", 560, 250, 110, { d: -12 }), C("ayi", 690, 700, 370, { g: 1 }), C("tavsan", 440, 745, 180, { g: 1 }), C("mantar", 980, 740, 190, { g: 1 }), C("mantar", 1100, 765, 120, { g: 1 }), C("salyangoz", 240, 775, 190, { g: 1 }), C("cicek", 1200, 720, 110)] },
  mevsimler: SERIT("s3-1", "s3-2", "s3-3", "s3-4"),
  duygular: { z: "zemin-oda", l: [C("kizgin", 130, 806, 290), C("korkmus", 1155, 806, 290), C("uzgun", 340, 806, 370), C("saskin", 945, 806, 370), C("mutlu", 640, 806, 520)] },
  vucudumuz: { z: "zemin-gokyuzu", l: [C("mutlu", 640, 806, 520), ...[["goz", 215, 190], ["kulak", 150, 430], ["el", 300, 640], ["burun", 1065, 190], ["agiz", 1130, 430], ["ayak", 980, 640]].map(([k, x, y]) => C(k, x, y, 150, { daire: 210 }))] },
  meslekler: { z: "zemin-kasaba", l: [C("polis", 130, 806, 300), C("ciftci", 1150, 806, 310), C("asci", 330, 806, 320), C("ogretmen", 950, 806, 330), C("doktor", 760, 806, 350), C("itfaiyeci", 540, 806, 370)] },
  tasitlar: { z: "zemin-kasaba", l: [C("ucak", 860, 300, 380, { d: -8 }), C("bulut", 280, 230, 190), C("bulut", 1130, 170, 130), C("tren", 920, 640, 420, { g: 1 }), C("otobus", 400, 690, 480, { g: 1 }), C("araba", 760, 775, 330, { g: 1 }), C("roket", 640, 330, 110, { d: 12 })] },
  "geri-donusum": { z: "zemin-cayir", l: [C("dunya", 640, 560, 430), C("agac", 160, 620, 280, { g: 1 }), C("agac", 1130, 620, 280, { g: 1 }), C("sise", 350, 740, 130, { g: 1 }), C("kutu", 510, 775, 230, { g: 1 }), C("kavanoz", 730, 770, 150, { g: 1 }), C("kitap", 930, 760, 230, { g: 1 }), C("kelebek", 900, 230, 110, { d: 12 }), C("kus", 380, 260, 120)] },
  "saglikli-yasam": SERIT("s2-3", "s5-2", "s5-1"),
  "doga-ve-cevre": { z: "zemin-cayir", l: [C("gokkusagi", 640, 450, 720, { o: 0.85 }), C("gunes", 1110, 250, 200), C("agac", 190, 650, 370, { g: 1 }), C("cicek", 520, 745, 230), C("cicek", 1010, 760, 180), C("cicek", 1180, 730, 140), C("ari", 760, 420, 170, { d: -8 }), C("kelebek", 380, 340, 150, { d: 12 }), C("salyangoz", 790, 770, 220, { g: 1 }), C("kus", 330, 770, 120)] },
  renkler: { z: "zemin-gokyuzu", l: [C("gokkusagi", 640, 500, 900), C("balonlar", 200, 470, 260, { d: -6 }), C("boya", 640, 760, 460), C("kalem", 1060, 700, 230, { d: 10 }), C("elma", 320, 770, 150, { g: 1 }), C("muz", 940, 780, 170), C("cicek", 1170, 430, 170, { d: 10 }), C("kelebek", 980, 200, 110)] },
  "geometrik-sekiller": { z: "zemin-sinif", l: [{ sekil: "ucgen", x: 300, y: 400, w: 260, r: "#3F86CF" }, { sekil: "daire", x: 640, y: 330, w: 230, r: "#E5574C" }, { sekil: "kare", x: 975, y: 390, w: 215, r: "#F6C445" }, { sekil: "dikdortgen", x: 180, y: 640, w: 270, r: "#57AE6B" }, C("ev", 1090, 770, 300, { g: 1 }), C("blok", 460, 775, 290, { g: 1 }), C("top", 770, 770, 230, { g: 1 })] },
  ailem: SERIT("s6-3", "s5-3"),
  "ulkemi-taniyorum": { z: "zemin-kasaba", l: [C("gunes", 160, 220, 170), { sekil: "direk", x: 372, y: 790, w: 640, r: "#C9A24B" }, C("bayrak", 640, 470, 520), C("balonlar", 230, 640, 280, { d: -8 }), C("balonlar", 1060, 640, 280, { d: 8 }), C("davul", 640, 780, 260, { g: 1 }), C("cicek", 400, 780, 150), C("cicek", 880, 780, 150), C("kus", 1070, 230, 120, { f: 1 })] },
  "okula-baslangic": SERIT("s2-1", "s2-4", "s6-1"),
  sonbahar: { s: "s3-3", ust: 0.72, l: [C("yaprak", 130, 260, 190, { d: -24 }), C("yaprak", 1150, 300, 180, { d: 40 }), C("yaprak", 200, 480, 110, { d: 60 }), C("mantar", 190, 760, 190, { g: 1 }), C("salyangoz", 1000, 740, 200, { g: 1 })] },
  kis: { s: "s3-4", ust: 0.74, l: [C("kar", 150, 260, 170), C("kar", 1130, 270, 200, { d: 14 }), C("kar", 250, 430, 80), C("tavsan", 280, 740, 190, { g: 1 })] },
  ilkbahar: { s: "s3-1", ust: 0.74, l: [C("kelebek", 170, 260, 180, { d: -14 }), C("kus", 1130, 640, 170, { f: 1, g: 1 }), C("ari", 1120, 270, 150, { d: 8 }), C("tavsan", 230, 720, 190, { g: 1 })] },
  yaz: { s: "s3-2", ust: 0.76, l: [C("gunes", 1120, 260, 210), C("bulut", 160, 210, 210), C("top", 1060, 740, 210, { g: 1 }), C("kelebek", 180, 440, 120, { d: 10 })] },
  ciftlik: { s: "s7-3", ust: 0.42, l: [C("ciftci", 190, 806, 390), C("tavuk", 800, 785, 170, { g: 1 })] },
  "kitaplar-ve-masallar": { z: "zemin-gece", koyu: 0.86, l: [C("ay", 1060, 330, 230, { d: 10 }), C("yildiz", 210, 230, 110, { d: -12 }), C("yildiz", 860, 170, 70), C("yildiz", 420, 150, 60, { d: 10 }), C("kitap", 640, 790, 760), C("roket", 330, 510, 150, { d: -18 }), C("ev", 640, 560, 260), C("aslan", 930, 590, 200), C("kelebek", 500, 330, 110, { d: -10 }), C("balon", 780, 340, 90)] },
  "meyve-ve-sebzeler": { z: "zemin-pazar", l: [C("uzum", 480, 520, 210, { d: -10 }), C("muz", 800, 500, 230), C("elma", 590, 540, 200), C("portakal", 700, 560, 190), C("sepet", 640, 730, 520, { g: 1 }), C("misir", 220, 760, 210, { d: -10 }), C("havuc", 380, 780, 160), C("domates", 930, 775, 180, { g: 1 }), C("patlican", 1100, 770, 180), C("cilek", 1215, 765, 120), C("armut", 70, 770, 150)] },
};
const SEKIL = { direk: "M49 6A2.2 2.2 0 1 1 51 6L51 100L49 100Z", ucgen: "M50 8Q54 8 57 13L95 82Q98 90 90 92L10 92Q2 90 5 82L43 13Q46 8 50 8Z", daire: "M50 5A45 45 0 1 1 49.9 5Z", kare: "M14 6L86 6Q94 6 94 14L94 86Q94 94 86 94L14 94Q6 94 6 86L6 14Q6 6 14 6Z", dikdortgen: "M10 22L90 22Q97 22 97 29L97 73Q97 80 90 80L10 80Q3 80 3 73L3 29Q3 22 10 22Z" };
const sekilSvg = (s, r, w) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}" viewBox="0 0 100 100"><path d="${SEKIL[s]}" fill="${r}" stroke="#3A2F2A" stroke-opacity=".75" stroke-width="1.6" stroke-linejoin="round"/>${s === "direk" ? "<!--" : ""}<g fill="#3A2F2A"><circle cx="41" cy="55" r="2.8"/><circle cx="59" cy="55" r="2.8"/></g><path d="M43 63Q50 71 57 63" fill="none" stroke="#3A2F2A" stroke-width="2.4" stroke-linecap="round"/><g fill="#F08A8A" opacity=".65"><circle cx="34" cy="62" r="3.6"/><circle cx="66" cy="62" r="3.6"/></g>${s === "direk" ? "-->" : ""}</svg>`);
async function parca(e) {
  if (e.sekil) return { im: await sharp(sekilSvg(e.sekil, e.r, e.w)).png().toBuffer(), w: e.w, h: e.w };
  let s = sharp(await cizim(e.k), { density: 300 }).trim({ threshold: 1 }); s = sharp(await s.png().toBuffer()).resize(e.w, Math.round(e.w * 1.5), { fit: "inside" }); if (e.f) s = s.flop();
  let b = await s.png().toBuffer(); if (e.d) b = await sharp(b).rotate(e.d, { background: "#00000000" }).png().toBuffer();
  if (e.o) b = await sharp(b).composite([{ input: Buffer.from([255, 255, 255, Math.round(e.o * 255)]), raw: { width: 1, height: 1, channels: 4 }, tile: true, blend: "dest-in" }]).png().toBuffer();
  const m = await sharp(b).metadata(); return { im: b, w: m.width, h: m.height };
}
/** sharp taşan parçayı kabul etmez; tuvale sığan bölüm kesilir. */
async function koy(b, w, h, x, y) { const l = Math.max(0, -x), t = Math.max(0, -y), r = Math.min(w, W - x), a = Math.min(h, H - y); return r <= l || a <= t ? [] : [{ input: l || t || r < w || a < h ? await sharp(b).extract({ left: l, top: t, width: r - l, height: a - t }).png().toBuffer() : b, left: Math.max(0, x), top: Math.max(0, y) }]; }
async function kur(t) {
  if (t.serit) {
    const n = t.serit.length, ara = 12, g = (W - ara * (n - 1)) / n, l = [];
    for (let i = 0; i < n; i++) { const x = Math.round(i * (g + ara)), w = Math.round((i + 1) * (g + ara) - ara) - x; l.push({ input: await sharp(await cizim(t.serit[i])).resize(w, H, { fit: "cover" }).png().toBuffer(), left: x, top: 0 }); }
    return sharp({ create: { width: W, height: H, channels: 3, background: "#FFFBF3" } }).composite(l).png().toBuffer();
  }
  const ham = sharp(await cizim(t.z ?? t.s)), m = await ham.metadata(), oran = Math.max(W / m.width, H / m.height), gw = Math.ceil(m.width * oran), gh = Math.ceil(m.height * oran);
  let z = await sharp(await ham.resize(gw, gh, { kernel: "lanczos3" }).png().toBuffer()).extract({ left: Math.floor((gw - W) / 2), top: Math.floor((gh - H) * (t.ust ?? 0.5)), width: W, height: H }).modulate({ brightness: t.koyu ?? 1, saturation: t.koyu ? 1.15 : 1 }).png().toBuffer();
  const l = [];
  for (const e of t.l) {
    const p = await parca(e), x = Math.round(e.x - p.w / 2), y = Math.round(e.y - p.h);
    if (e.daire) { const d = e.daire; l.push(...(await koy(await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${d + 16}" height="${d + 16}"><circle cx="${d / 2 + 8}" cy="${d / 2 + 11}" r="${d / 2}" fill="#6B5A48" opacity=".16"/><circle cx="${d / 2 + 8}" cy="${d / 2 + 7}" r="${d / 2}" fill="#fff"/></svg>`)).png().toBuffer(), d + 16, d + 16, Math.round(e.x - d / 2 - 8), Math.round(e.y - d / 2 - 8))), ...(await koy(p.im, p.w, p.h, x, Math.round(e.y - p.h / 2)))); continue; }
    if (e.g) { const gw2 = Math.round(p.w * 0.9), gh2 = Math.round(p.w * 0.13); l.push(...(await koy(await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${gw2 + 40}" height="${gh2 + 40}"><ellipse cx="${gw2 / 2 + 20}" cy="${gh2 / 2 + 20}" rx="${gw2 / 2}" ry="${gh2 / 2}" fill="#2B2A1C" opacity=".26"/></svg>`)).blur(7).png().toBuffer(), gw2 + 40, gh2 + 40, Math.round(e.x - gw2 / 2 - 20), Math.round(e.y - gh2 * 0.62 - 20)))); }
    l.push(...(await koy(p.im, p.w, p.h, x, y)));
  }
  return sharp(z).composite(l).png().toBuffer();
}
for (const [k, t] of Object.entries(T)) {
  if (YALNIZ.length && !YALNIZ.includes(k)) continue; const b = await kur(t);
  await Promise.all([sharp(b).webp({ quality: 80 }).toFile(`${CIKTI}/${k}.webp`), sharp(b).resize(640, 400).webp({ quality: 78 }).toFile(`${CIKTI}/${k}-k.webp`), sharp(b).resize(1200, 630, { fit: "cover", position: "centre" }).jpeg({ quality: 80, mozjpeg: true }).toFile(`${CIKTI}/${k}.jpg`)]);
}
console.log("✓", YALNIZ.length || Object.keys(T).length, "kapak");
