import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { LineCapStyle, PDFDocument, clip, endPath, rectangle, PDFFont, PDFImage, PDFPage, concatTransformationMatrix, popGraphicsState, pushGraphicsState, rgb } from "pdf-lib";
import type { El, Scene } from "@/scene/types";
import { LINE, cleanText, elementPaths, textLines, textWidth, wrap } from "@/scene/draw";

const FONT_DIR = join(process.cwd(), "src/assets/fonts");
let fontCache: Promise<[Buffer, Buffer]> | null = null;
const loadFonts = () => (fontCache ??= Promise.all([readFile(join(FONT_DIR, "Nunito-Regular.ttf")), readFile(join(FONT_DIR, "Nunito-ExtraBold.ttf"))]));

const color = (hex = "#2F2E41") => {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((x) => x + x).join("");
  const v = parseInt(h, 16);
  return Number.isFinite(v) && h.length === 6 ? rgb(((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255) : rgb(0.18, 0.18, 0.25);
};

export class Pdf {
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
  scene(s: Scene, images: Record<string, PDFImage> = {}) {
    for (const p of s.pages) {
      const page = this.doc.addPage([s.w, s.h]);
      if (p.bg && p.bg.toLowerCase() !== "#ffffff") page.drawRectangle({ x: 0, y: 0, width: s.w, height: s.h, color: color(p.bg) });
      for (const e of p.els) this.el(page, s.h, e, images);
    }
  }
  private el(page: PDFPage, H: number, e: El, images: Record<string, PDFImage>) {
    // Yerel koordinat: orijin öğenin sol üstü, y aşağı → PDF: y yukarı.
    const a = (-(e.rot ?? 0) * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a), cx = e.w / 2, cy = -e.h / 2;
    page.pushOperators(pushGraphicsState(), concatTransformationMatrix(cos, sin, -sin, cos, e.x + cx - cos * cx + sin * cy, H - e.y + cy - sin * cx - cos * cy));
    if (e.t === "text") {
      for (const l of textLines(e)) if (l.s) page.drawText(l.s, { x: l.x, y: -l.y, size: e.size, font: e.bold ? this.b : this.n, color: color(e.color) });
    } else if (e.t === "image") {
      const im = images[e.path];
      if (im) { const k = Math.min(e.w / im.width, e.h / im.height), w = im.width * k, h = im.height * k; page.drawImage(im, { x: (e.w - w) / 2, y: -e.h + (e.h - h) / 2, width: w, height: h }); }
    } else {
      if (e.t === "art" && e.kes !== undefined) page.pushOperators(rectangle(0, -e.h, e.w, e.h), clip(), endPath());
      for (const q of elementPaths(e)) {
        if (!q.fill && !q.stroke) continue;
        page.pushOperators(pushGraphicsState(), concatTransformationMatrix(q.sx, 0, 0, q.sy, q.dx ?? 0, -(q.dy ?? 0)));
        page.drawSvgPath(q.d, { x: 0, y: 0, color: q.fill ? color(q.fill) : undefined, borderColor: q.stroke ? color(q.stroke) : undefined, borderWidth: q.stroke ? q.sw ?? 1 : 0, borderDashArray: q.dash ? [q.dash, q.dash] : undefined, borderLineCap: LineCapStyle.Round });
        page.pushOperators(popGraphicsState());
      }
    }
    page.pushOperators(popGraphicsState());
  }
  /** Büyük boy pano: ilk sayfa, kenar boşluklu dört A4'e bölünür. Kesim çizgilerinden kesilip birleştirilir. */
  poster(s: Scene, images: Record<string, PDFImage> = {}) {
    const M = 22, p = s.pages[0], cw = s.w - M * 2, ch = s.h - M * 2, k = Math.min((cw * 2) / s.w, (ch * 2) / s.h), ox = (cw * 2 - s.w * k) / 2, oy = (ch * 2 - s.h * k) / 2;
    for (let i = 0; i < 4; i++) {
      const c = i % 2, r = Math.floor(i / 2), page = this.doc.addPage([s.w, s.h]);
      // Sayfa koordinatı: sahnenin sol altı, bu parçanın penceresine göre kaydırılır.
      page.pushOperators(pushGraphicsState(), rectangle(M, M, cw, ch), clip(), endPath(), concatTransformationMatrix(k, 0, 0, k, M + ox - c * cw, M + oy - (1 - r) * ch));
      if (p.bg && p.bg.toLowerCase() !== "#ffffff") page.drawRectangle({ x: 0, y: 0, width: s.w, height: s.h, color: color(p.bg) });
      for (const e of p.els) this.el(page, s.h, e, images);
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
  constructor(readonly pdf: Pdf, readonly opt: { header?: string; footer?: string; landscape?: boolean } = {}) { this.first = pdf.doc.getPageCount(); this.next(); }
  get width() { return this.opt.landscape ? 842 - M * 2 : W; }
  next() {
    this.page = this.pdf.doc.addPage(this.opt.landscape ? [842, 595] : [595, 842]);
    this.y = this.page.getHeight() - M;
  }
  need(h: number) { if (this.y - h < BOTTOM) this.next(); }
  gap(h: number) { this.y -= h; }
  text(t: string, o: { size?: number; bold?: boolean; color?: string; x?: number; w?: number; align?: "left" | "center" } = {}) {
    const size = o.size ?? 10.5, x = o.x ?? 0, w = o.w ?? this.width - x;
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
  heading(t: string) { this.need(46); this.gap(9); this.text(t, { size: 12.5, bold: true, color: "#B4552D" }); this.gap(2); }
  bullets(items: string[], numbered = false) {
    items.filter((s) => s.trim()).forEach((s, i) => {
      this.need(15); const y = this.y;
      this.page.drawText(numbered ? `${i + 1}.` : "•", { x: M + 3, y: y - 10.5, size: 10.5, font: this.pdf.b, color: color("#B4552D") });
      this.text(s, { x: 20 }); this.gap(2);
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
