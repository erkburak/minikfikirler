import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { LineCapStyle, LineJoinStyle, PDFDocument, PDFName, TextRenderingMode, appendBezierCurve, clip, closePath, endPath, lineTo, moveTo, rectangle, setDashPattern, setGraphicsState, setLineCap, setLineJoin, setLineWidth, setStrokingRgbColor, setTextRenderingMode, PDFFont, PDFImage, PDFPage, PDFRawStream, concatTransformationMatrix, popGraphicsState, pushGraphicsState, rgb, type PDFOperator } from "pdf-lib";
import { ART } from "@/scene/art";
import type { CizimEl, El, ImageEl, Page, Scene, TextEl } from "@/scene/types";
import { LINE, cleanText, elementPaths, textWidth, wrap, yaziParcalari, type Draw } from "@/scene/draw";
import { cerceveYollari, desenYollari, katmanlar, sekilYolu } from "@/scene/sekiller";
import { takvimParcalari } from "@/scene/takvim";
import { YAZILAR, type YaziTipi } from "@/scene/yazilar";

const FONT_DIR = join(process.cwd(), "src/assets/fonts");
let fontCache: Promise<[Buffer, Buffer]> | null = null;
const loadFonts = () => (fontCache ??= Promise.all([readFile(join(FONT_DIR, "Nunito-Regular.ttf")), readFile(join(FONT_DIR, "Nunito-ExtraBold.ttf"))]));

const color = (hex = "#2F2E41") => {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((x) => x + x).join("");
  const v = parseInt(h, 16);
  return Number.isFinite(v) && h.length === 6 ? rgb(((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255) : rgb(0.18, 0.18, 0.25);
};

/** Resimli çizimin görsel sözlüğündeki adı */
export const cizimAdi = (e: CizimEl) => `cizim:${e.key}:${e.mode ?? ""}:${e.renk ?? ""}`;
/** Şekil yolunu (yalnızca M, L, Q, C, Z) kırpma işlemine çevirir; y ekseni PDF'te yukarı bakar. */
function kirp(d: string): PDFOperator[] {
  const o: PDFOperator[] = []; let x = 0, y = 0;
  for (const [, c, a] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const v = (a.match(/-?\d+(\.\d+)?/g) ?? []).map((s, i) => (i % 2 ? -Number(s) : Number(s)));
    if (c === "M") o.push(moveTo(v[0], v[1])); else if (c === "L") o.push(lineTo(v[0], v[1])); else if (c === "C") o.push(appendBezierCurve(v[0], v[1], v[2], v[3], v[4], v[5]));
    else if (c === "Q") o.push(appendBezierCurve(x + ((v[0] - x) * 2) / 3, y + ((v[1] - y) * 2) / 3, v[2] + ((v[0] - v[2]) * 2) / 3, v[3] + ((v[1] - v[3]) * 2) / 3, v[2], v[3])); else o.push(closePath());
    if (v.length) [x, y] = v.slice(-2);
  }
  return [...o, clip(), endPath()];
}
export class Pdf {
  private fonts = new Map<YaziTipi, PDFFont>();
  private constructor(readonly doc: PDFDocument, readonly n: PDFFont, readonly b: PDFFont) {}
  static async create(title: string) {
    const doc = await PDFDocument.create();
    doc.registerFontkit(fontkit);
    const [r, b] = await loadFonts();
    const pdf = new Pdf(doc, await doc.embedFont(r, { subset: true }), await doc.embedFont(b, { subset: true }));
    doc.setTitle(cleanText(title)); doc.setCreator("minikfikirler.com"); doc.setLanguage("tr-TR");
    return pdf;
  }
  async image(bytes: Uint8Array): Promise<PDFImage> {
    return bytes[0] === 0x89 ? this.doc.embedPng(bytes) : this.doc.embedJpg(bytes);
  }
  /** JPEG ve ayrı saydamlık katmanı: saydam resimler PNG'ye göre çok daha az yer tutar. */
  async saydamImage(jpg: Uint8Array, alfa: Uint8Array): Promise<PDFImage> {
    const im = await this.doc.embedJpg(jpg), c = this.doc.context; await im.embed(); const st = c.lookup(im.ref) as PDFRawStream;
    st.dict.set(PDFName.of("SMask"), c.register(c.flateStream(alfa, { Type: "XObject", Subtype: "Image", Width: im.width, Height: im.height, ColorSpace: "DeviceGray", BitsPerComponent: 8 }))); return im;
  }
  /** Sahnede kullanılan ek yazı tiplerini belgeye ekler; sahne basılmadan önce çağrılır. */
  async fontlar(s: Scene) {
    const l = new Set(s.pages.flatMap((p) => p.els.flatMap((e) => ((e.t === "text" || e.t === "takvim") && e.font ? [e.font] : []))));
    for (const k of l) if (!this.fonts.has(k)) this.fonts.set(k, await this.doc.embedFont(await readFile(join(FONT_DIR, `${YAZILAR[k].dosya}.ttf`)), { subset: true }));
  }
  scene(s: Scene, images: Record<string, PDFImage> = {}) { for (const p of s.pages) this.sayfa(this.doc.addPage([s.w, s.h]), s, p, images); }
  private sayfa(page: PDFPage, s: Scene, p: Page, images: Record<string, PDFImage>) {
    const [alt, ust] = katmanlar(p); if (p.bg && p.bg.toLowerCase() !== "#ffffff") page.drawRectangle({ x: 0, y: 0, width: s.w, height: s.h, color: color(p.bg) });
    const yol = (l: Draw[]) => { if (l.length) { page.pushOperators(pushGraphicsState(), concatTransformationMatrix(1, 0, 0, 1, 0, s.h)); this.yollar(page, l); page.pushOperators(popGraphicsState()); } };
    yol(desenYollari(p, s.w, s.h)); for (const e of alt) this.el(page, s.h, e, images); yol(cerceveYollari(p, s.w, s.h)); for (const e of ust) this.el(page, s.h, e, images);
  }
  private saydam(page: PDFPage, op: number) { const k = PDFName.of(`mfSaydam${Math.round(op * 100)}`); page.node.setExtGState(k, this.doc.context.obj({ Type: "ExtGState", ca: op, CA: op })); page.pushOperators(setGraphicsState(k)); }
  private yollar(page: PDFPage, l: Draw[]) {
    for (const q of l) {
      if (!q.fill && !q.stroke) continue;
      page.pushOperators(pushGraphicsState(), setLineJoin(LineJoinStyle.Round), concatTransformationMatrix(q.sx, 0, 0, q.sy, q.dx ?? 0, -(q.dy ?? 0))); if (q.op) this.saydam(page, q.op);
      page.drawSvgPath(q.d, { x: 0, y: 0, color: q.fill ? color(q.fill) : undefined, borderColor: q.stroke ? color(q.stroke) : undefined, borderWidth: q.stroke ? q.sw ?? 1 : 0, borderDashArray: q.dash ? [q.dash, q.dash] : undefined, borderLineCap: LineCapStyle.Round });
      page.pushOperators(popGraphicsState());
    }
  }
  private yazi(page: PDFPage, e: TextEl) {
    const font = (e.font && this.fonts.get(e.font)) || (e.bold ? this.b : this.n), l = yaziParcalari(e), renk = color(e.color);
    const kat = (c: ReturnType<typeof color>, dx = 0, dy = 0) => { for (const q of l) { const a = (-q.r * Math.PI) / 180; page.pushOperators(pushGraphicsState(), concatTransformationMatrix(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), q.x + dx, -(q.y + dy))); page.drawText(q.s, { x: q.dx, y: 0, size: e.size, font, color: c }); page.pushOperators(popGraphicsState()); } };
    const hat = (c: ReturnType<typeof color>, w: number, dash?: number) => { page.pushOperators(pushGraphicsState(), setTextRenderingMode(TextRenderingMode.Outline), setLineJoin(LineJoinStyle.Round), setLineWidth(w), setStrokingRgbColor(c.red, c.green, c.blue)); if (dash) page.pushOperators(setDashPattern([dash, dash * 2], 0), setLineCap(LineCapStyle.Round)); kat(c); page.pushOperators(popGraphicsState()); };
    if (e.golge) kat(color(e.golge), e.size * 0.05, e.size * 0.055); if (e.kontur) { hat(color(e.kontur), e.size * 0.2); kat(color(e.kontur)); } if (e.nokta) hat(renk, e.size * 0.028, e.size * 0.03); else kat(renk);
  }
  private resim(page: PDFPage, e: ImageEl | CizimEl, im: PDFImage) {
    const dolu = e.doldur || e.maske, k = (dolu && !e.sigsin ? Math.max : Math.min)(e.w / im.width, e.h / im.height), w = im.width * k, h = im.height * k, o = e.flip ? ({ sol: "sag", sag: "sol", ust: "ust", alt: "alt" } as const)[e.odak ?? "ust"] : e.odak;
    page.pushOperators(pushGraphicsState()); if (dolu) page.pushOperators(...(e.maske ? kirp(sekilYolu(e.maske, e.w, e.h)) : [rectangle(0, -e.h, e.w, e.h), clip(), endPath()])); const odak = e.odak ? o : undefined;
    if (e.flip) page.pushOperators(concatTransformationMatrix(-1, 0, 0, 1, e.w, 0)); const x = odak === "sol" ? (e.flip ? e.w - w : 0) : odak === "sag" ? (e.flip ? 0 : e.w - w) : (e.w - w) / 2;
    page.drawImage(im, { x, y: odak === "ust" ? -h : odak === "alt" ? -e.h : -e.h + (e.h - h) / 2, width: w, height: h }); page.pushOperators(popGraphicsState());
  }
  private el(page: PDFPage, H: number, e: El, images: Record<string, PDFImage>) {
    // Yerel koordinat: orijin öğenin sol üstü, y aşağı → PDF: y yukarı.
    const a = (-(e.rot ?? 0) * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a), cx = e.w / 2, cy = -e.h / 2;
    page.pushOperators(pushGraphicsState(), concatTransformationMatrix(cos, sin, -sin, cos, e.x + cx - cos * cx + sin * cy, H - e.y + cy - sin * cx - cos * cy));
    if (e.op) this.saydam(page, e.op);
    const im = e.t === "image" ? images[e.path] : e.t === "cizim" ? images[cizimAdi(e)] : undefined;
    if (e.t === "text") this.yazi(page, e); else if (e.t === "takvim") for (const q of takvimParcalari(e)) this.el(page, 0, q, images);
    else if (e.t === "image" || e.t === "cizim") { if (im) this.resim(page, e, im); else if (e.t === "cizim" && Object.hasOwn(ART, e.key)) this.yollar(page, elementPaths({ ...e, t: "art", art: e.key, mode: e.mode === "cizgi" ? "boyama" : e.mode, tint: e.renk } as El)); }
    else { if (e.t === "art" && e.kes !== undefined) page.pushOperators(rectangle(0, -e.h, e.w, e.h), clip(), endPath()); this.yollar(page, elementPaths(e)); }
    page.pushOperators(popGraphicsState());
  }
  /** Büyük boy pano: ilk sayfa, kenar boşluklu dört A4'e bölünür. Kesim çizgilerinden kesilip birleştirilir. */
  poster(s: Scene, images: Record<string, PDFImage> = {}) {
    const M = 22, p = s.pages[0], cw = s.w - M * 2, ch = s.h - M * 2, k = Math.min((cw * 2) / s.w, (ch * 2) / s.h), ox = (cw * 2 - s.w * k) / 2, oy = (ch * 2 - s.h * k) / 2;
    for (let i = 0; i < 4; i++) {
      const c = i % 2, r = Math.floor(i / 2), page = this.doc.addPage([s.w, s.h]);
      // Sayfa koordinatı: sahnenin sol altı, bu parçanın penceresine göre kaydırılır.
      page.pushOperators(pushGraphicsState(), rectangle(M, M, cw, ch), clip(), endPath(), concatTransformationMatrix(k, 0, 0, k, M + ox - c * cw, M + oy - (1 - r) * ch));
      this.sayfa(page, s, p, images);
      page.pushOperators(popGraphicsState());
      page.drawRectangle({ x: M, y: M, width: cw, height: ch, borderColor: color("#8A8796"), borderWidth: 0.6, borderDashArray: [4, 4] });
      page.drawText(`${["Sol üst", "Sağ üst", "Sol alt", "Sağ alt"][i]} parça: kesik çizgiden kesin, komşu parçayla yan yana yapıştırın.`, { x: M, y: 9, size: 7.5, font: this.n, color: color("#6F6C7D") });
    }
  }
  save() { return this.doc.save(); }
}

const M = 48, W = 595 - M * 2, BOTTOM = 64;
/** Akan metinli A4 belge: plan, evrak, hikâye ve öğretmen yönergeleri. */
export class Flow {
  page!: PDFPage; y = 0; private first: number;
  constructor(readonly pdf: Pdf, readonly opt: { header?: string; footer?: string; landscape?: boolean; /** 1'den küçükse yazı ve aralıklar sıkışır (tek kâğıda sığması istenen yönergeler) */ olcek?: number } = {}) { this.first = pdf.doc.getPageCount(); this.next(); }
  private get k() { return this.opt.olcek ?? 1; }
  get width() { return this.opt.landscape ? 842 - M * 2 : W; }
  next() {
    this.page = this.pdf.doc.addPage(this.opt.landscape ? [842, 595] : [595, 842]);
    this.y = this.page.getHeight() - M;
  }
  need(h: number) { if (this.y - h < BOTTOM) this.next(); }
  gap(h: number) { this.y -= h; }
  text(t: string, o: { size?: number; bold?: boolean; color?: string; x?: number; w?: number; align?: "left" | "center" } = {}) {
    const size = o.size ?? 10.5 * this.k, x = o.x ?? 0, w = o.w ?? this.width - x;
    for (const line of wrap(t, size, w, o.bold)) {
      this.need(size * LINE); this.y -= size * LINE;
      if (line) this.page.drawText(line, { x: M + x + (o.align === "center" ? (w - textWidth(line, size, o.bold)) / 2 : 0), y: this.y + size * 0.28, size, font: o.bold ? this.pdf.b : this.pdf.n, color: color(o.color) });
    }
  }
  title(t: string, sub?: string, logo?: PDFImage) {
    let w = this.width;
    if (logo) { const k = Math.min(64 / logo.width, 48 / logo.height); w -= 76; this.page.drawImage(logo, { x: M + this.width - logo.width * k, y: this.y - logo.height * k, width: logo.width * k, height: logo.height * k }); }
    this.text(t, { size: 19, bold: true, w });
    if (sub) this.text(sub, { size: 10, color: "#6F6C7D", w });
    this.gap(8); this.page.drawRectangle({ x: M, y: this.y, width: this.width, height: 2, color: color("#E8894A") }); this.gap(8);
  }
  heading(t: string) { const k = this.k; this.need(46 * k); this.gap(9 * k * k); this.text(t, { size: 12.5 * k, bold: true, color: "#B4552D" }); this.gap(2 * k * k); }
  bullets(items: string[], numbered = false) {
    items.filter((s) => s.trim()).forEach((s, i) => {
      this.need(15); const y = this.y;
      this.page.drawText(numbered ? `${i + 1}.` : "•", { x: M + 3, y: y - 10.5 * this.k, size: 10.5 * this.k, font: this.pdf.b, color: color("#B4552D") });
      this.text(s, { x: 20 }); this.gap(2 * this.k * this.k);
    });
  }
  section(t: string, body?: string) { if (body?.trim()) { this.heading(t); this.text(body.trim()); } }
  /** Boş bırakılan alanlar elle doldurulabilsin diye çizgili alan basar. */
  lines(count: number) { for (let i = 0; i < count; i++) { this.need(22); this.y -= 20; this.page.drawLine({ start: { x: M, y: this.y }, end: { x: M + this.width, y: this.y }, thickness: 0.6, color: color("#C9C4D0") }); } this.gap(4); }
  table(head: string[], rows: string[][], ratios?: number[], minH = 22) {
    const tot = (ratios ?? head.map(() => 1)).reduce((a, b) => a + b, 0), ws = (ratios ?? head.map(() => 1)).map((q) => (q / tot) * this.width), size = 9.2, lh = size * LINE;
    const maxLines = Math.floor((this.page.getHeight() - M - BOTTOM - 60) / lh);
    const draw = (cells: string[], bold: boolean) => {
      let rest = ws.map((w, i) => wrap(cells[i] ?? "", size, w - 12, bold));
      do { // sayfadan uzun satır, sonraki sayfada devam eder
        const now = rest.map((l) => l.slice(0, maxLines)); rest = rest.map((l) => l.slice(maxLines));
        const h = Math.max(bold ? 22 : minH, Math.max(...now.map((l) => l.length)) * lh + 10);
        if (this.y - h < BOTTOM) { this.next(); if (!bold && head.some(Boolean)) draw(head, true); }
        let x = M;
        ws.forEach((w, i) => {
          this.page.drawRectangle({ x, y: this.y - h, width: w, height: h, borderColor: color("#CFC9D6"), borderWidth: 0.7, color: bold ? color("#FBF0E1") : undefined });
          now[i].forEach((s, j) => s && this.page.drawText(s, { x: x + 6, y: this.y - 5 - (j + 1) * lh + 3, size, font: bold ? this.pdf.b : this.pdf.n, color: color() }));
          x += w;
        });
        this.y -= h;
      } while (rest.some((l) => l.length));
    };
    this.need(60);
    if (head.some(Boolean)) draw(head, true);
    rows.forEach((r) => draw(r, false));
    this.gap(6);
  }
  finish() {
    const pages = this.pdf.doc.getPages().slice(this.first), f = cleanText(this.opt.footer ?? "minikfikirler.com");
    pages.forEach((p, i) => {
      p.drawText(f, { x: M, y: 32, size: 8, font: this.pdf.n, color: color("#8A8796") });
      const s = `${i + 1} / ${pages.length}`; p.drawText(s, { x: p.getWidth() - M - textWidth(s, 8), y: 32, size: 8, font: this.pdf.n, color: color("#8A8796") });
    });
  }
}
