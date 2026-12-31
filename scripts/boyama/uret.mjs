// Boyama sayfalarının çizgilerini ve ön izlemelerini üretir. Yapay zekâ kullanılmaz; sitenin kendi çizimlerinden ve vektör parçalardan hazırlanır.
// node --experimental-strip-types scripts/boyama/uret.mjs <çizim klasörü> [slug…] [--taslak klasör] [--yalniz cizgi]
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { boyamaSahnesi } from "../../src/scene/boyama.ts";
import { BOYAMALAR } from "../../src/content/seed-boyama.ts";
import { sayfaSvg } from "../sahne-resmi.mjs";
import { alanlar, birlestir, daireDoldur, izle, KALIN, paketle } from "./motor.mjs";
import { KOD, SAYFALAR } from "./sayfalar.mjs";

const arg = process.argv.slice(2), dir = arg.shift(), al = (ad) => { const i = arg.indexOf(ad); return i < 0 ? undefined : arg.splice(i, 2)[1]; }, taslak = al("--taslak"), yalniz = al("--yalniz"), secili = arg.length ? arg : Object.keys(SAYFALAR);
const AD = { kirmizi: "kırmızı", turuncu: "turuncu", sari: "sarı", yesil: "yeşil", mavi: "mavi", mor: "mor", kahve: "kahverengi", pembe: "pembe" }, CER = { 0: [24, 22, 547, 740, 20], 1: [28, 22, 786, 492, 20] };
const ACIK = new Set(BOYAMALAR.filter((x) => x.ucretsiz).map((x) => x.kod));
const J = "src/assets/boyama", R = taslak ?? "public/boyama"; for (const d of [J, R]) mkdirSync(d, { recursive: true });
const hexler = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), yakin = (c, l) => l.map((x, i) => [i, hexler(x).reduce((t, v, k) => t + (v - c[k]) ** 2, 0)]).sort((a, b) => a[1] - b[1])[0];
const satir = (l) => l.map((r, i) => [String(i + 1), AD[r], KOD[r]]);

async function uret(slug) {
  const s = SAYFALAR[slug]; if (!s) throw new Error("Sayfa yok: " + slug); const [w, h] = s.d ? [842, 535] : [595, 780], T = KALIN[s.yas]; let c, renkli, not = "";
  if (s.kare) c = { w, h, c: [], kare: { s: s.kare, r: satir(s.renk), ...(s.model ? { model: true } : {}) } };
  else {
    let k = await birlestir(dir, s.k, { w, h, T: s.T ?? T, cerceve: s.cerceve ? CER[s.d ?? 0] : undefined }); if (s.tur === "nokta") { k = await daireDoldur(k, s.r, T); not = `${k.adet} daire`; }
    c = { w, h, c: paketle(await izle(k.cizgi, k.W, k.H)) }; renkli = k.renkli;
    if (s.kod) { const l = Object.entries(s.kod), hex = l.map(([r]) => KOD[r]), e = []; let atla = 0; for (const a of alanlar(k, 60).liste) { const [i, f] = yakin(a.renk, hex); if (f > 2600) { atla++; continue; } if (a.r < 5.5) { atla++; continue; } e.push([Math.round(a.x * 10) / 10, Math.round(a.y * 10) / 10, Math.round(a.r * 10) / 10, i]); } c.kod = { t: s.zar ? "zar" : s.tur === "sayi" ? "sayi" : "sekil", r: l.map(([r, t]) => [t, AD[r], KOD[r]]), e }; const say = l.map((_, i) => e.filter((x) => x[3] === i).length); not = `etiket ${say.join("/")} atlanan ${atla}`; if (say.includes(0)) not += " !!! BOŞ RENK"; }
  }
  const json = JSON.stringify(c); writeFileSync(`${J}/${slug}.json`, json); if (yalniz === "cizgi") return `${slug} ${Math.round(json.length / 1024)} KB ${not}`;
  // Ön izlemeler: çizgili sayfa ve renkli örnek
  const sah = boyamaSahnesi(c), [pw, ph] = [sah.w, sah.h], sayfa = async (en) => sharp(Buffer.from(await sayfaSvg(sah, en)), { unlimited: true }).resize({ width: en }).flatten({ background: "#ffffff" }).png().toBuffer();
  const oran = Math.min(1, (ph - (s.kod ? 96 : 58) - 6) / h, pw / w); let boyali;
  if (s.kare) { const b = boyamaSahnesi(c), els = b.pages[0].els, izg = els.filter((e) => e.t === "path" && e.stroke === "#55536A").at(-1), a = izg.w / s.kare[0].length; b.pages[0].els = [...s.kare.flatMap((q, i) => [...q].flatMap((t, j) => (/\d/.test(t) ? [{ id: `z${i}-${j}`, t: "shape", shape: "dikdortgen", x: izg.x + j * a, y: izg.y + i * a, w: a, h: a, fill: KOD[s.renk[+t - 1]] }] : []))), ...els.filter((e) => !(e.t === "text" && e.bold && /^\d$/.test(e.text) && e.y < ph - 100))]; boyali = async (en) => sharp(Buffer.from(await sayfaSvg(b, en)), { unlimited: true }).resize({ width: en }).flatten({ background: "#ffffff" }).png().toBuffer(); }
  else boyali = async (en) => { const u = en / pw, iw = Math.round(w * oran * u), ih = Math.round(h * oran * u); return sharp({ create: { width: en, height: Math.round(ph * u), channels: 3, background: "#ffffff" } }).composite([{ input: await sharp(renkli, { raw: { width: w * 2, height: h * 2, channels: 3 } }).resize(iw, ih).png().toBuffer(), left: Math.round((en - iw) / 2), top: 0 }]).png().toBuffer(); };
  // Büyük resim yalnızca ücretsiz sayfada herkese açıktır; Premium sayfa yetki denetleyen adresten gösterilir.
  if (!taslak && ACIK.has(slug)) await sharp(await sayfa(s.d ? 1000 : 760)).webp({ quality: 70, effort: 5 }).toFile(`${R}/${slug}-s.webp`);
  await kart(s, sayfa, boyali, `${R}/${slug}.jpg`); return `${slug} ${Math.round(json.length / 1024)} KB ${not}`;
}
const ZEMIN = { "36-48": "#FFE9C7", "48-60": "#DDEFE0", "60-72": "#DCE9F6" };
/** Kart: dik sayfada çizgili sayfa ile boyanmış örnek yan yana; yatayda tek sayfa çaprazlama yarı boyalı */
async function kart(s, sayfa, boyali, yol) {
  const W = 640, H = 480, golge = (w, h) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w + 24}" height="${h + 24}"><defs><filter id="f"><feGaussianBlur stdDeviation="5"/></filter></defs><rect x="12" y="14" width="${w}" height="${h}" rx="3" fill="#3a2d18" opacity=".28" filter="url(#f)"/></svg>`);
  const kagit = async (b, w, don, x, y) => { const m = await sharp(b).metadata(), h = m.height, z = await sharp(golge(w, h)).composite([{ input: b, left: 12, top: 12 }]).png().toBuffer(), r = don ? await sharp(z).rotate(don, { background: "#00000000" }).png().toBuffer() : z, q = await sharp(r).metadata(); return { input: r, left: Math.round(x - q.width / 2), top: Math.round(y - q.height / 2) }; };
  let l; if (!s.d) { const w = 290, [a, b] = await Promise.all([sayfa(w), boyali(w)]); l = [await kagit(b, w, 4, 464, 240), await kagit(a, w, -3, 184, 240)]; }
  else { const w = 588, [a, b] = await Promise.all([sayfa(w), boyali(w)]), h = (await sharp(a).metadata()).height, /* Renk anahtarı boyalı yarının altında kalmaz. */ alt = s.kod ? Math.round(h * (1 - 98 / 595)) : h, m = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path d="M${w * 0.6} 0H${w}V${alt}H${w * 0.6 - (w * 0.2 * alt) / h}Z" fill="#fff"/></svg>`), yari = await sharp(b).ensureAlpha().composite([{ input: m, blend: "dest-in" }]).png().toBuffer(), cz = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path d="M${w * 0.6} 0L${w * 0.6 - (w * 0.2 * alt) / h} ${alt}" stroke="#fff" stroke-width="5"/></svg>`); l = [await kagit(await sharp(a).composite([{ input: yari }, { input: cz }]).png().toBuffer(), w, 0, 320, 240)]; }
  const kirpik = await Promise.all(l.map(async (x) => { const m = await sharp(x.input).metadata(), sx = Math.max(0, -x.left), sy = Math.max(0, -x.top), ww = Math.min(m.width - sx, W - Math.max(0, x.left)), hh = Math.min(m.height - sy, H - Math.max(0, x.top)); return { input: await sharp(x.input).extract({ left: sx, top: sy, width: ww, height: hh }).png().toBuffer(), left: Math.max(0, x.left), top: Math.max(0, x.top) }; }));
  await sharp({ create: { width: W, height: H, channels: 3, background: ZEMIN[s.yas] } }).composite(kirpik).jpeg({ quality: 78, mozjpeg: true }).toFile(yol);
}
const t0 = Date.now(), sira = [...secili]; let hata = 0; await Promise.all([0, 1, 2].map(async () => { for (let x = sira.shift(); x; x = sira.shift()) try { console.log(await uret(x)); } catch (e) { hata++; console.log("HATA", x, e.message); } }));
if (taslak) { const S = 24; for (let i = 0; i < secili.length; i += S) { const l = secili.slice(i, i + S), k = 4, w = 480, h = 360, ims = (await Promise.all(l.map(async (x, j) => { try { return { input: await sharp(`${R}/${x}.jpg`).resize(w, h).toBuffer(), left: (j % k) * (w + 4), top: Math.floor(j / k) * (h + 4) }; } catch { return null; } }))).filter(Boolean); await sharp({ create: { width: k * (w + 4), height: Math.ceil(l.length / k) * (h + 4), channels: 3, background: "#777" } }).composite(ims).jpeg({ quality: 84 }).toFile(`${R}/_tum-${i / S + 1}.jpg`); } }
console.log(`${secili.length} sayfa, ${hata} hata, ${Math.round((Date.now() - t0) / 1000)} sn`); process.exitCode = hata ? 1 : 0;
