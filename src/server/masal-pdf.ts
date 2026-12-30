import "server-only";
import sharp from "sharp";
import { duzMetin, SAHNE_BOY, SAHNE_EN, TUR_ADI, type Kisi, type Masal } from "@/content/masal";
import type { ContentBody } from "@/content/types";
import { AGES } from "@/lib/utils";
import { sigdir } from "@/scene/draw";
import type { El, Page, Scene, ShapeEl, TextEl } from "@/scene/types";
import { maarifPdf } from "./content-pdf";
import type { Content } from "./contents";
import type { Approved } from "./maarif";
import { masalKapakBilgisi } from "./masal";
import { KOVA } from "./oyun-varlik";
import { Flow, Pdf } from "./pdf";
import { anon } from "./supabase";

type Sahne = { zemin: string; resim: Kisi[] };
/** Yayındaki çizimleri indirir. */
async function cizimler(l: Sahne[]): Promise<Map<string, Uint8Array>> {
  const s = anon(), ad = [...new Set(l.flatMap((x) => [x.zemin, ...x.resim.map((k) => k.a)]))], { data, error } = await s.from("game_assets").select("key,path").eq("kind", "cizim").eq("status", "yayinda").in("key", ad); if (error) throw new Error(error.message);
  const out = new Map<string, Uint8Array>(), sira = [...(data as { key: string; path: string }[])]; await Promise.all(Array.from({ length: 6 }, async () => { for (let r = sira.shift(); r; r = sira.shift()) { const d = (await s.storage.from(KOVA).download(r.path)).data; if (d) out.set(r.key, new Uint8Array(await d.arrayBuffer())); } })); return out;
}
/** Zemin ve çizimleri tek resimde birleştirir; taşan yerler kırpılır. Tarayıcıdaki MasalSahnesi ile aynı ölçüler. */
export async function sahneCiz(x: Sahne, c: Map<string, Uint8Array>, W: number, gri = false): Promise<Uint8Array> {
  const H = Math.round((W * SAHNE_BOY) / SAHNE_EN), u = W / SAHNE_EN, z = c.get(x.zemin);
  const ust = (await Promise.all(x.resim.map(async (k) => {
    const h = c.get(k.a); if (!h) return null; let r = sharp(h).resize({ height: Math.round(k.b * u) }); if (k.t) r = r.flop(); let b = await r.png().toBuffer(); if (k.d) b = await sharp(b).rotate(k.d, { background: "#0000" }).png().toBuffer();
    const m = await sharp(b).metadata(), mw = m.width!, mh = m.height!, left = Math.round(k.x * u - mw / 2), top = Math.round((k.y - k.b / 2) * u - mh / 2), sol = Math.max(0, -left), us = Math.max(0, -top), w = Math.min(mw - sol, W - Math.max(0, left)), hh = Math.min(mh - us, H - Math.max(0, top)); if (w < 1 || hh < 1) return null;
    if (sol || us || w < mw || hh < mh) b = await sharp(b).extract({ left: sol, top: us, width: w, height: hh }).png().toBuffer(); return { input: b, left: Math.max(0, left), top: Math.max(0, top) };
  }))).filter((k) => k !== null);
  const t = z ? sharp(z).resize(W, H, { fit: "cover" }) : sharp({ create: { width: W, height: H, channels: 3, background: "#E9F3EA" } }), b = sharp(await t.composite(ust).png().toBuffer()).flatten({ background: "#ffffff" }); return new Uint8Array(await (gri ? b.grayscale().toColourspace("srgb") : b).jpeg({ quality: 82 }).toBuffer());
}

const W = 595, H = 842, YARI = H / 2, INK = "#2F2E41", GRI = "#6F6C7D";
/** Masal kitabı: her A4'te iki sayfa; ortadan kesilip sırayla zımbalanır. Sonra sıralama kartları ve öğretmen rehberi gelir. */
export async function masalPdf(c: Content, m: Masal, body: ContentBody, bw: boolean, maarif: Approved | null) {
  const pdf = await Pdf.create(c.title), k = masalKapakBilgisi(c), kapak: Sahne = k ? { zemin: k.z, resim: k.k } : m.sayfalar[0], hepsi = [kapak, ...m.sayfalar], ham = await cizimler(hepsi), images: Record<string, Awaited<ReturnType<Pdf["image"]>>> = {}, sira = hepsi.map((_, i) => i);
  await Promise.all([0, 1, 2].map(async () => { for (let i = sira.shift(); i !== undefined; i = sira.shift()) images[`m${i}`] = await pdf.image(await sahneCiz(hepsi[i], ham, 1100, bw)); }));
  let no = 0; const id = () => `m${++no}`, T = (x: number, y: number, w: number, t: string, size: number, o: Partial<TextEl> = {}): TextEl => ({ id: id(), t: "text", x, y, w, h: size * 1.4, text: t, size, color: INK, align: "center", ...o });
  const R = (i: number, x: number, y: number, w: number): El => ({ id: id(), t: "image", path: `m${i}`, x, y, w, h: (w * SAHNE_BOY) / SAHNE_EN }), S = (x: number, y: number, w: number, h: number, o: Partial<ShapeEl>): ShapeEl => ({ id: id(), t: "shape", shape: "dikdortgen", x, y, w, h, ...o });
  const kes = (y: number): El[] => [S(24, y, W - 48, 0.6, { stroke: GRI, sw: 0.9, dash: 5 })];
  /** Yazıyı kalan yere sığana kadar küçültür. */
  const yazi = (t: string, y: number, h: number): TextEl => { let e = T(70, y, W - 140, t, 17, { bold: true }); for (let s = 17; s >= 11; s -= 0.5) { e = sigdir({ ...e, size: s }); if (e.h <= h) break; } return { ...e, y: y + Math.max(0, (h - e.h) / 2) }; };
  const onKapak = (y0: number): El[] => [S(0, y0, W, YARI, { fill: bw ? "#FFFFFF" : c.cover.color ?? "#FDE9C9" }), T(40, y0 + 22, W - 80, c.title, c.title.length > 24 ? 26 : 31, { bold: true }), R(0, 70, y0 + 74, 455), T(40, y0 + 346, W - 80, m.kaynak ? TUR_ADI[m.tur] : "Resimli masal", 12, { color: GRI }), T(40, y0 + 372, W - 80, "Bu kitap ................................................ sınıfının.", 13)];
  const icSayfa = (i: number, y0: number): El[] => { const g = 400, h = (g * SAHNE_BOY) / SAHNE_EN; return [R(i + 1, (W - g) / 2, y0 + 20, g), yazi(m.sayfalar[i].metin.split("\n").map(duzMetin).join("\n"), y0 + 28 + h, YARI - h - 58), T(W / 2 - 20, y0 + YARI - 24, 40, String(i + 1), 10, { color: GRI })]; };
  const yarilar = [onKapak, ...m.sayfalar.map((_, i) => (y0: number) => icSayfa(i, y0))], pages: Page[] = []; for (let i = 0; i < yarilar.length; i += 2) pages.push({ els: [...yarilar[i](0), ...(yarilar[i + 1]?.(YARI) ?? []), ...kes(YARI)] });
  // Sıralama kartları: masala yayılmış altı sahne, karışık dizilir.
  const N = m.sayfalar.length, sec = [...new Set(Array.from({ length: 6 }, (_, i) => Math.round((i * (N - 1)) / 5)))], karisik = [3, 0, 5, 1, 4, 2].filter((i) => i < sec.length).map((i) => sec[i]);
  pages.push({ els: [T(40, 26, W - 80, `${c.title}: önce ne oldu?`, 18, { bold: true }), T(60, 52, W - 120, "Kartları kesin, karıştırın. Çocuklar masaldaki sırasına dizip anlatsın.", 11.5, { color: GRI }), ...karisik.flatMap((s, i) => { const x = 40 + (i % 2) * 262, y = 88 + Math.floor(i / 2) * 234; return [S(x, y, 252, 218, { stroke: INK, sw: 1, dash: 4.5 }), R(s + 1, x + 10, y + 12, 232), S(x + 101, y + 156, 50, 50, { shape: "daire", stroke: GRI, sw: 1.2 })]; }), T(40, 806, W - 80, "Yuvarlağa çocuk sıra sayısını yazabilir ya da o kadar nokta koyabilir.  •  minikfikirler.com", 9.5, { color: GRI })] });
  const scene: Scene = { w: W, h: H, pages }; await pdf.fontlar(scene); pdf.scene(scene, images);

  const f = new Flow(pdf, { footer: "minikfikirler.com  •  Sınıf içi kullanım içindir" }), list = (t: string, a?: string[], num = false) => { if (a?.length) { f.heading(t); f.bullets(a, num); } };
  f.title(`Öğretmen rehberi: ${c.title}`, [c.age_groups.map((a) => AGES[a]).join(", "), c.skill_area, c.duration_min && `yaklaşık ${c.duration_min} dakika`].filter(Boolean).join("  •  ")); if (c.summary) f.text(c.summary, { color: "#55526A" });
  f.section("Kitabı hazırlama", "Sayfaları ortadaki kesik çizgiden kesin, numara sırasıyla üst üste koyun ve sol kenarından zımbalayın."); f.section("Nasıl okuyalım?", body.rehber);
  list("Birinci okumadan önce", m.once); f.heading("İkinci okumada durup sorun"); f.bullets(m.sayfalar.flatMap((s, i) => (s.soru ? [`${i + 1}. sayfa: ${s.soru}`] : []))); list("Masaldan sonra", m.sonra); f.section("Alkışla heceleyin", m.hece.join("   ")); f.heading("Masalın yeni sözcükleri"); f.bullets(m.sozcukler.map((s) => `${s.s.charAt(0).toLocaleUpperCase("tr")}${s.s.slice(1)}: ${s.a}`));
  f.section("Ekrandan uzakta", body.fiziksel); list("Malzemeler", body.materyal); list("Güvenlik", body.guvenlik); f.section("Sınıfınıza göre uyarlayın", body.uyarlama); list("Neye bakabilirim?", body.gozlem); list("Hedefler", body.hedef); f.section("Sergileme önerisi", body.sergi); f.section("Aile katılımı", body.aile); f.section("Masalın kaynağı", m.kaynak);
  maarifPdf(f, maarif, c.age_groups.length !== 1); f.gap(10); f.text(c.license_note, { size: 8.5, color: "#8A8796" }); f.finish(); return pdf.save();
}
