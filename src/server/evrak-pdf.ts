import "server-only";
import { LineCapStyle, rgb, type PDFPage } from "pdf-lib";
import { DOSYALAR, dosyaKartlari, yukselt, type Alan, type DosyaKodu, type Evrak, type EvrakVeri, type Imza } from "@/content/evrak";
import { kapaliGun, mudurluk, sinifTekrari, tarihYaz, ustMakam, yerlestir } from "@/content/evrak/kur";
import { AGES } from "@/lib/utils";
import { cleanText, LINE, textWidth, wrap } from "@/scene/draw";
import { AYLAR, ayBilgisi } from "@/scene/takvim";
import { Pdf } from "./pdf";

const M = 44, ALT = 50, ust = (s: string) => s.toLocaleUpperCase("tr"), hex = (h: string) => { const v = parseInt(h.slice(1), 16); return rgb(((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255); };
const MUREKKEP = hex("#23222E"), GRI = hex("#6F6C7D"), CIZGI = hex("#A9A5B3"), ZEMIN = hex("#F3F0EA"), KAPALI = hex("#DEDBE3"), NOKTA = "………………………………………";
type Tablo = Extract<Alan, { tip: "tablo" }>;
type Yazi = { size?: number; bold?: boolean; x?: number; w?: number; align?: "left" | "center" | "right"; renk?: ReturnType<typeof rgb>; satir?: number };

/** Evrak sayfası: resmî yazı düzeninde başlık, bilgi tablosu, çizelge ve imza yerleri. */
class Kagit {
  page!: PDFPage; y = 0; readonly ilk: number;
  /** oran < 1: sayfa daha büyükmüş gibi dizilir, sonda A4'e küçültülür; birkaç satır için yeni sayfa açılmaz. */
  constructor(readonly pdf: Pdf, readonly yatay: boolean, readonly oran = 1) { this.ilk = pdf.doc.getPageCount(); this.yeni(); }
  get W() { return (this.yatay ? 842 : 595) / this.oran - M * 2; }
  yeni() { const [w, h] = this.yatay ? [842, 595] : [595, 842]; this.page = this.pdf.doc.addPage([w / this.oran, h / this.oran]); this.y = this.page.getHeight() - M; }
  bitir() { if (this.oran < 1) for (const p of this.pdf.doc.getPages().slice(this.ilk)) p.scale(this.oran, this.oran); }
  yer(h: number) { if (this.y - h < ALT) { this.yeni(); return true; } return false; }
  get tam() { return this.page.getHeight() - M - ALT; }
  cizgi(x1: number, y1: number, x2: number, y2: number, kalin = 0.6, kesik = false, renk = CIZGI) { this.page.drawLine({ start: { x: M + x1, y: y1 }, end: { x: M + x2, y: y2 }, thickness: kalin, color: renk, dashArray: kesik ? [3, 3] : undefined }); }
  kutu(x: number, y: number, w: number, h: number, zemin?: ReturnType<typeof rgb>, kalin = 0.6) { this.page.drawRectangle({ x: M + x, y: y - h, width: w, height: h, borderColor: CIZGI, borderWidth: kalin, color: zemin }); }
  /** Tek satır; y taban değil üst kenardır */
  yaz(s: string, x: number, y: number, o: Yazi = {}) { const size = o.size ?? 10, w = textWidth(s, size, o.bold), en = o.w ?? this.W - x; if (s) this.page.drawText(s, { x: M + x + (o.align === "center" ? (en - w) / 2 : o.align === "right" ? en - w : 0), y: y - size * 0.98, size, font: o.bold ? this.pdf.b : this.pdf.n, color: o.renk ?? MUREKKEP }); }
  metin(t: string, o: Yazi = {}) { const size = o.size ?? 10, x = o.x ?? 0, en = o.w ?? this.W - x, lh = size * (o.satir ?? LINE); for (const s of wrap(cleanText(t), size, en, o.bold)) { this.yer(lh); this.yaz(s, x, this.y, { ...o, size, x: undefined, w: en }); this.y -= lh; } }
  bosluk(h: number) { this.y -= h; }
  baslik(t: string, altta = 40) { if (!t) return; this.yer(24 + altta); this.bosluk(9); this.metin(t, { size: 11, bold: true }); this.bosluk(3); }
  /** İşaretli ya da boş kutucuk */
  onay(x: number, y: number, dolu: boolean, b = 10) { this.page.drawRectangle({ x: M + x, y: y - b, width: b, height: b, borderColor: MUREKKEP, borderWidth: 0.8 }); if (dolu) this.tik(x + b / 2, y - b / 2, b * 0.9); }
  tik(cx: number, cy: number, b = 9) { const p = (x1: number, y1: number, x2: number, y2: number) => this.page.drawLine({ start: { x: M + cx + x1 * b, y: cy + y1 * b }, end: { x: M + cx + x2 * b, y: cy + y2 * b }, thickness: b * 0.17, color: MUREKKEP, lineCap: LineCapStyle.Round }); p(-0.32, 0, -0.08, -0.26); p(-0.08, -0.26, 0.36, 0.3); }
  satirlar(n: number) { for (let i = 0; i < n; i++) { this.yer(21); this.bosluk(20); this.cizgi(0, this.y, this.W, this.y, 0.5); } this.bosluk(5); }
}
/** Çizelge: başlığı her sayfada yinelenir, uzun satır sonraki sayfada sürer. */
function cizelge(k: Kagit, bas: string[], satirlar: string[][], en: number[], o: { hiza?: ("center" | undefined)[]; ciz?: (r: number, c: number, x: number, y: number, w: number, h: number) => boolean; zemin?: (c: number) => boolean; min?: number; size?: number; grup?: (r: number) => string | null } = {}) {
  const top = en.reduce((a, b) => a + b, 0), ws = en.map((e) => (e / top) * k.W), size = o.size ?? 9, lh = size * LINE, ic = ws.length > 20 ? 2 : 4;
  const kes = (s: string, w: number, bold: boolean, z = size) => wrap(cleanText(s), z, w - ic * 2, bold);
  const basZ = Math.min(size, ...bas.map((b, i) => { const uzun = Math.max(0, ...cleanText(b).split(/[\s\n]+/).map((s) => textWidth(s, 1, true))); return uzun ? (ws[i] - ic * 2) / uzun : size; })), basS = bas.map((b, i) => kes(b, ws[i], true, basZ)), basH = Math.max(...basS.map((l) => l.length)) * basZ * LINE + 8;
  const basCiz = () => { if (!bas.some(Boolean)) return; let x = 0; ws.forEach((w, i) => { k.kutu(x, k.y, w, basH, ZEMIN); const h = basS[i].length * basZ * LINE; basS[i].forEach((s, j) => k.yaz(s, x + ic, k.y - (basH - h) / 2 - j * basZ * LINE, { size: basZ, bold: true, w: w - ic * 2, align: ws.length > 2 || o.hiza?.[i] ? "center" : "left" })); x += w; }); k.y -= basH; };
  k.yer(basH + (o.min ?? 20) * 2); basCiz(); const enFazla = Math.floor((k.tam - basH - 12) / lh);
  satirlar.forEach((r, ri) => {
    const g = o.grup?.(ri); if (g != null) { const h = lh + 7; if (k.yer(h + (o.min ?? 20))) basCiz(); k.kutu(0, k.y, k.W, h, ZEMIN); k.yaz(cleanText(g), 6, k.y - 3.5, { size, bold: true }); k.y -= h; return; }
    let kalan = ws.map((w, i) => kes(r[i] ?? "", w, false));
    do {
      const simdi = kalan.map((l) => l.slice(0, enFazla)); kalan = kalan.map((l) => l.slice(enFazla)); const h = Math.max(o.min ?? 20, Math.max(...simdi.map((l) => l.length)) * lh + 8);
      if (k.yer(h)) basCiz();
      let x = 0; ws.forEach((w, i) => { k.kutu(x, k.y, w, h, o.zemin?.(i) ? KAPALI : undefined); if (!o.ciz?.(ri, i, x, k.y, w, h)) { const orta = o.hiza?.[i] === "center", bh = simdi[i].length * lh; simdi[i].forEach((s, j) => k.yaz(s, x + ic, k.y - (orta || simdi[i].length * lh + 8 <= h ? (h - bh) / 2 : 4) - j * lh, { size, w: w - ic * 2, align: orta ? "center" : "left" })); } x += w; });
      k.y -= h;
    } while (kalan.some((l) => l.length));
  });
  k.bosluk(8);
}
const str = (v: EvrakVeri, k: string) => (typeof v[k] === "string" ? (v[k] as string).trim() : ""), satir = (v: EvrakVeri, k: string) => (Array.isArray(v[k]) ? (v[k] as string[][]) : []);
const deger = (a: Alan, s: string) => (!s ? "" : a.tip === "tarih" && /^\d{4}-\d{2}-\d{2}$/.test(s) ? tarihYaz(s) : a.tip === "saat" ? s.replace(":", ".") : a.tip === "ay" && /^\d{4}-\d{2}$/.test(s) ? `${AYLAR[Number(s.slice(5)) - 1]} ${s.slice(0, 4)}` : s);

function ustBaslik(k: Kagit, e: Evrak, v: EvrakVeri, ad: string) {
  if (!e.eski) for (const s of ["T.C.", ustMakam(str(v, "_il"), str(v, "_ilce")) || `${NOKTA} Kaymakamlığı`, mudurluk(str(v, "_okul")) || `${NOKTA} Müdürlüğü`]) k.metin(s.startsWith("…") ? s.replace(/[^…]+$/, ust) : ust(s), { size: 10, bold: true, align: "center" });
  const yil = str(v, "_yil"); k.bosluk(5); if (!e.eski && yil && !e.aile) k.metin(`${ust(yil)} EĞİTİM ÖĞRETİM YILI`, { size: 10, align: "center" });
  k.metin(ust(ad), { size: Math.max(11, Math.min(13, (k.W * 13) / textWidth(cleanText(ust(ad)), 13, true))), bold: true, align: "center" }); k.bosluk(8);
}
/** Kısa bilgiler iki sütunlu tabloda yan yana durur. */
function bilgiTablosu(k: Kagit, l: [ad: string, deger: string, tam?: boolean][]) {
  const yari = k.W / 2; let i = 0;
  while (i < l.length) {
    const genis = (x: [string, string, boolean?]) => !!x[2] || textWidth(cleanText(x[1]), 9.5) > yari - 118 || textWidth(x[0], 9, true) > 170, tek = genis(l[i]) || !l[i + 1] || genis(l[i + 1]), ikili = tek ? [l[i]] : [l[i], l[i + 1]], w = tek ? k.W : yari;
    const et = ikili.map(([a]) => Math.min(w * 0.55, Math.max(104, textWidth(a, 9, true) + 14))), as = ikili.map(([a], j) => wrap(cleanText(a), 9, et[j] - 10, true)), ds = ikili.map(([, d], j) => wrap(cleanText(d), 9.5, w - et[j] - 12)), h = Math.max(20, ...as.map((s) => s.length * 11.6 + 8), ...ds.map((s) => s.length * 12.2 + 8));
    k.yer(h); ikili.forEach((_, j) => { const x = j * w; k.kutu(x, k.y, et[j], h, ZEMIN); k.kutu(x + et[j], k.y, w - et[j], h); as[j].forEach((s, n) => k.yaz(s, x + 6, k.y - (h - as[j].length * 11.6) / 2 - n * 11.6, { size: 9, bold: true })); ds[j].forEach((s, n) => k.yaz(s, x + et[j] + 6, k.y - (h - ds[j].length * 12.2) / 2 - n * 12.2, { size: 9.5 })); });
    k.y -= h; i += ikili.length;
  }
  k.bosluk(4);
}
function tablo(k: Kagit, a: Tablo, v: EvrakVeri, baslikli: boolean) {
  let r = satir(v, a.k); const ayS = a.ay ? str(v, a.ay) : "", grup = (i: number) => (r[i]?.[0]?.startsWith("# ") ? r[i][0].slice(2) : null);
  if (!r.length) r = Array.from({ length: 6 }, () => [""]);
  if (baslikli) k.baslik(a.ad); else k.bosluk(4);
  if (a.ay && /^\d{4}-\d{2}$/.test(ayS)) {
    const [y, m] = ayS.split("-").map(Number), { n } = ayBilgisi(y, m), gunler = Array.from({ length: n }, (_, i) => `${ayS}-${String(i + 1).padStart(2, "0")}`), kapali = gunler.map((g) => !!kapaliGun(g)), harf = gunler.map((g) => "PPSÇPCC"[new Date(g + "T12:00:00Z").getUTCDay()]), say = new Set((a.toplam ?? "").split(" "));
    cizelge(k, ["No", a.sutun[0].ad, ...gunler.map((_, i) => `${i + 1}\n${harf[i]}`), "Top."], r.map((x, i) => [String(i + 1), x[0], ...gunler.map((_, j) => x[j + 1] ?? ""), x[0] ? String(gunler.filter((_, j) => say.has(x[j + 1] ?? "-")).length || "") : ""]), [1.1, 5, ...gunler.map(() => 0.82), 1.3], { hiza: ["center", undefined, ...gunler.map(() => "center" as const), "center"], zemin: (c) => c > 1 && c < n + 2 && kapali[c - 2], min: 16.5, size: 8 });
    k.metin(`${(a.sutun[1].kod ?? []).map(([h, s]) => `${h}: ${s}`).join("   ")}   Boş: Geldi   Koyu sütun: Okul kapalı`, { size: 8, renk: GRI }); k.bosluk(6); return;
  }
  const no = a.cocuk ? 1 : 0, sut = a.sutun, bas = [...(no ? ["No"] : []), ...sut.map((s) => s.ad)], isaret = (c: number) => sut[c - no]?.tip === "isaret"; let sira = 0;
  cizelge(k, bas, r.map((x) => [...(no ? [x[0]?.startsWith("# ") ? "" : String(++sira)] : []), ...sut.map((s, i) => (s.tip === "isaret" || s.tip === "elle" ? "" : x[i] ?? ""))]), [...(no ? [0.45] : []), ...sut.map((s) => s.en ?? 1)], { hiza: [...(no ? ["center" as const] : []), ...sut.map((s) => (s.tip === "isaret" || s.tip === "kod" ? ("center" as const) : undefined))], grup, min: sut.some((s) => s.tip === "elle") ? 23 : 20, size: sut.length > 8 ? 8.5 : 9, ciz: (ri, c, x, y, w, h) => { if (!isaret(c)) return false; if (r[ri]?.[c - no] === "X") k.tik(x + w / 2, y - h / 2, 10); return true; } });
}
function imzalar(k: Kagit, kisi: Imza[], v: EvrakVeri) {
  const og = str(v, "_ogretmen"), zumre = str(v, "_zumre").split("\n").filter(Boolean), kisiler: { s: string[] }[] = [], ek: { s: string[] }[] = [];
  for (const x of kisi) {
    if (x === "zumre") for (const ad of zumre.length ? [...new Set([og, ...zumre])].filter(Boolean) : [og, "", "", "", "", ""]) ek.push({ s: [ad || "……………………………", "Okul Öncesi Öğretmeni"] });
    else kisiler.push({ s: x === "ogretmen" ? [og || "……………………………", "Okul Öncesi Öğretmeni"] : x === "rehber" ? [str(v, "_rehber") || "……………………………", "Okul Rehberlik Öğretmeni"] : x === "mudur" ? [str(v, "_mudur") || "……………………………", "Okul Müdürü"] : x === "veli" ? ["……………………………", "Velinin adı soyadı, imzası"] : ["OLUR", "…… / …… / 20……", "", str(v, "_mudur") || "……………………………", "Okul Müdürü"] });
  }
  const dizi = (l: { s: string[] }[], n: number) => { for (let i = 0; i < l.length; i += n) { const g = l.slice(i, i + n), w = k.W / (n > 2 ? n : Math.max(2, g.length)), h = Math.max(...g.map((q) => q.s.length)) * 13 + 24; k.yer(h); g.forEach((q, j) => { const x = l.length === 1 && n === 2 ? k.W - w : j * w; q.s.forEach((s, m) => k.yaz(cleanText(s), x, k.y - 14 - m * 13, { size: 9.5, bold: m === q.s.length - 2, w, align: "center" })); }); k.y -= h; } };
  k.bosluk(6); if (ek.length) { k.yer(110); dizi(ek, 3); } if (kisiler.length) dizi(kisiler, kisiler.length > 2 ? 3 : 2);
}
function kapak(k: Kagit, o: { renk: string; koyu: string; ad: string; alt?: string; resim?: boolean }, v: EvrakVeri, satirlar: [string, string][]) {
  const H = k.page.getHeight(), W = k.page.getWidth(), renk = hex(o.renk), koyu = hex(o.koyu), orta = (s: string, y: number, size: number, bold = true, c = MUREKKEP) => { let i = 0; for (const l of wrap(cleanText(s), size, W - 160, bold)) { k.page.drawText(l, { x: (W - textWidth(l, size, bold)) / 2, y: y - i * size * 1.2, size, font: bold ? k.pdf.b : k.pdf.n, color: c }); i++; } return y - (i - 1) * size * 1.2; };
  k.page.drawRectangle({ x: 26, y: 26, width: W - 52, height: H - 52, color: renk }); k.page.drawRectangle({ x: 40, y: 40, width: W - 80, height: H - 80, color: rgb(1, 1, 1), borderColor: koyu, borderWidth: 1.5 });
  let y = orta(ust(mudurluk(str(v, "_okul")) || `${NOKTA} Müdürlüğü`), H - 110, 14); y = orta(`${str(v, "_yil") || "20…… – 20……"} Eğitim Öğretim Yılı`, y - 26, 12, false, GRI);
  if (o.resim) { k.page.drawRectangle({ x: W / 2 - 100, y: y - 265, width: 200, height: 230, borderColor: koyu, borderWidth: 1.2, borderDashArray: [5, 4] }); orta("Resmim", y - 152, 11, false, GRI); y -= 345; } else y -= 150;
  k.page.drawRectangle({ x: 40, y: y - 62, width: W - 80, height: 112, color: renk }); const b = orta(ust(o.ad), y - (textWidth(ust(o.ad), 30, true) > W - 160 ? -8 : 10), 30, true, koyu); if (o.alt) orta(o.alt, b - 26, 12, false);
  let z = o.resim ? y - 110 : 250; for (const [a, d] of satirlar) { k.page.drawText(a, { x: 110, y: z, size: 12, font: k.pdf.b, color: MUREKKEP }); k.page.drawText(cleanText(d || "………………………………………………"), { x: 230, y: z, size: 12, font: k.pdf.n, color: MUREKKEP }); z -= 28; }
}
const kunyeSinif = (v: EvrakVeri) => [str(v, "_sinif"), AGES[str(v, "_yas")] ?? str(v, "_yas")].filter(Boolean).join(", ");

export type EvrakSecenek = { premium: boolean; /** Her çocuk için adıyla ayrı kopya */ cocuklar?: string[] };
export async function evrakPdf(e: Evrak, ad: string, veri: EvrakVeri, opt: EvrakSecenek): Promise<Uint8Array> {
  const pdf = await Pdf.create(ad), kopya = opt.cocuklar?.length ? opt.cocuklar : [null], icerik = (c: string | null): EvrakVeri => (c === null ? yukselt(e, veri) : { ...veri, cocuk: c, ...(e.slug === "portfolyo" ? { urunler: Array.from({ length: 16 }, () => ["", "", "", ""]) } : {}) });
  // Sayfa sayısını azaltan en küçük sıkıştırma aranır; azalmıyorsa yazı tam boy kalır.
  let oran = 1; const olcu = await Pdf.create(ad), ilk = icerik(kopya[0]), tam = tek(olcu, e, ad, ilk, opt, 1);
  if (tam > 1 && !e.alanlar.some((a) => a.tip === "kapaklar")) { let az = tam; for (const o of [0.96, 0.92, 0.88, 0.85, ...(e.yatay ? [0.8] : [])]) { const n = tek(olcu, e, ad, ilk, opt, o); if (n < az) { az = n; oran = o; } if (az === 1) break; } }
  for (const c of kopya) tek(pdf, e, ad, icerik(c), opt, oran);
  return pdf.save();
}
function tek(pdf: Pdf, e: Evrak, ad: string, v: EvrakVeri, opt: EvrakSecenek, oran: number): number {
  const k = new Kagit(pdf, !!e.yatay, oran), tekBlok = e.alanlar.filter((a) => a.tip === "tablo" || a.tip === "uzun" || a.tip === "liste" || a.tip === "cizgili" || a.tip === "gundem").length === 1, metinde = new Set(e.alanlar.flatMap((a) => (a.tip === "yazi" ? [a.metin] : a.tip === "uzun" && a.kalip ? a.kalip.map((x) => x[1]) : [])).flatMap((s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1])));
  const mektup = e.slug === "veli-mektubu", kapaksiz = !e.alanlar.some((a) => a.tip === "kapaklar"); let bilgiler: [string, string, boolean?][] = [], ilkBilgi = true;
  const dok = () => { if (bilgiler.length) bilgiTablosu(k, bilgiler); bilgiler = []; };
  if (e.dilekce) {
    k.bosluk(40); k.metin(str(v, "_okul") ? `${ust(mudurluk(str(v, "_okul")))}NE` : `${NOKTA} MÜDÜRLÜĞÜNE`, { size: 12, bold: true, align: "center" });
    k.metin([str(v, "_ilce"), str(v, "_il")].filter(Boolean).join(" / ") || " ", { size: 11, align: "right" }); k.bosluk(26);
  } else if (mektup) { const o = str(v, "_okul"); if (o) k.metin(o, { size: 11, bold: true, renk: GRI }); if (str(v, "tarih")) { k.metin(tarihYaz(str(v, "tarih")), { size: 10.5, align: "right", renk: GRI }); } k.bosluk(10); k.metin(str(v, "baslik") || ad, { size: 18, bold: true }); k.bosluk(10); }
  else if (kapaksiz) ustBaslik(k, e, v, e.baslik || (e.eski ? ad : e.ad));
  if (!e.dilekce && !mektup && !e.aile && kapaksiz && !e.eski && !/^(zumre|ogretmenler-kurulu)-/.test(e.slug)) { const s = kunyeSinif(v), g = str(v, "_ogretmen"); bilgiler.push(["Sınıf", s], ["Öğretmen", g]); }
  else if (e.eski && str(v, "_sinif")) bilgiler.push(["Sınıf", str(v, "_sinif")]);
  for (const a of e.alanlar) {
    if (a.tip === "metin" || a.tip === "tarih" || a.tip === "saat" || a.tip === "ay" || a.tip === "secim") {
      if (e.dilekce || mektup || metinde.has(a.k) || !kapaksiz) { if (mektup && a.k === "imza") { k.bosluk(18); k.metin(str(v, "imza") || " ", { size: 12, bold: true, align: "right" }); } continue; }
      if (e.aile && ilkBilgi && a.k === "cocuk" && !e.alanlar.some((x) => x.tip === "cizgili" && !x.ad)) { bilgiler.push([a.ad, str(v, a.k)], ["Sınıfı", kunyeSinif(v)]); ilkBilgi = false; continue; }
      if (e.alanlar.some((x) => x.tip === "cizgili" && !x.ad) && a.k === "cocuk") continue;
      bilgiler.push([a.ad, deger(a, str(v, a.k)), a.tip !== "tarih" && a.tip !== "saat" && a.tip !== "ay" && "tam" in a ? a.tam : false]); continue;
    }
    dok();
    if (a.tip === "uzun") {
      const s = str(v, a.k), duz = e.dilekce || mektup || (a.kalip && metinde.size > 0 && e.aile);
      if (duz) { const p = (s ? yerlestir(s, v) : "").split("\n"); if (!s) k.satirlar(a.cizgi ?? 10); else for (const x of p) if (x.trim()) { k.metin((e.dilekce && !/^Ek:/.test(x) ? "        " : "") + x, { size: 11.5, satir: 1.5 }); k.bosluk(4); } else k.bosluk(8); }
      else if (s) { k.baslik(a.ad, 20); k.metin(yerlestir(s, v), { size: 10, satir: 1.38 }); k.bosluk(4); }
      else if ((a.cizgi ?? 4) > 0) { const n = a.cizgi ?? 4; k.baslik(a.ad, Math.min(n, 4) * 21); k.satirlar(n); }
      if (e.dilekce) { k.bosluk(12); k.metin(str(v, "tarih") ? tarihYaz(str(v, "tarih")) : "…… / …… / 20……", { size: 11, align: "right" }); }
    }
    else if (a.tip === "tablo") tablo(k, a, v, !tekBlok);
    else if (a.tip === "liste") { const l = satir(v, a.k); if (l.length) { k.baslik(a.ad); for (const [x, s] of l) { const w = wrap(cleanText(s), 10, k.W - 20), h = w.length * 13 + 5; k.yer(h); k.onay(0, k.y - 1, x === "X"); w.forEach((q, i) => k.yaz(q, 18, k.y - 0.5 - i * 13)); k.y -= h; } } }
    else if (a.tip === "gundem") {
      const l = satir(v, a.k).filter((r) => r[0] === "X" && r[1]?.trim()), karar = l.filter((r) => r[3]?.trim());
      k.baslik("GÜNDEM"); l.forEach((r, i) => { k.metin(`${i + 1}. ${r[1]}`, { size: 10, x: 4 }); k.bosluk(1.5); });
      k.baslik("GÜNDEM MADDELERİNİN GÖRÜŞÜLMESİ"); l.forEach((r, i) => { k.yer(44); k.metin(`${i + 1}. ${r[1]}`, { size: 10, bold: true }); k.bosluk(1); if (r[2]?.trim()) k.metin(yerlestir(r[2].trim(), v), { size: 10, satir: 1.38 }); else k.satirlar(3); k.bosluk(6); });
      if (karar.length) { k.baslik("ALINAN KARARLAR"); karar.forEach((r, i) => { const n = `${i + 1}.`; k.yer(16); const y0 = k.y; const sayfa = k.page; k.metin(yerlestir(r[3].trim(), v), { size: 10, x: 20, satir: 1.38 }); if (k.page === sayfa) k.yaz(n, 0, y0, { bold: true }); else sayfa.drawText(n, { x: M, y: y0 - 9.8, size: 10, font: k.pdf.b, color: MUREKKEP }); k.bosluk(3); }); }
    }
    else if (a.tip === "baslik") k.baslik(a.ad, 60);
    else if (a.tip === "yazi") {
      if (a.metin.startsWith("✂")) { k.yer(120); k.bosluk(14); const t = a.metin.replace(/[✂-]+/g, " ").trim(), w = textWidth(t, 8.5) + 16; k.cizgi(0, k.y, (k.W - w) / 2, k.y, 0.8, true, GRI); k.cizgi((k.W + w) / 2, k.y, k.W, k.y, 0.8, true, GRI); k.yaz(t, 0, k.y + 5, { size: 8.5, align: "center", renk: GRI }); k.bosluk(16); }
      else { const kucuk = a.metin.startsWith("* "); for (const s of yerlestir(a.metin, v).split("\n")) { const mad = /^(\d+-) (.*)$/.exec(s); if (mad) { k.yer(14); k.yaz(mad[1], 0, k.y, { size: 9.5, bold: true }); k.metin(mad[2], { size: 9.5, x: 20 }); k.bosluk(2.5); } else { k.metin(s, { size: kucuk ? 8.5 : 10.5, satir: 1.36, align: a.ortala ? "center" : "left", bold: a.ortala }); k.bosluk(4); } } }
    }
    else if (a.tip === "cizgili") {
      const sag = a.foto ? 150 : 0, w = k.W - sag, sat = 21, h = a.satir.reduce((t, s) => t + (wrap(s, 9.5, w - 60, false).length > 1 || textWidth(s, 9.5) > w * 0.45 ? wrap(s, 9.5, w - 14).length * 12.5 + 22 : sat), 0) + 8; if (a.ad) k.baslik(a.ad, Math.min(h, 90)); if (a.foto) k.yer(h);
      const y0 = k.y; for (const s of a.satir) { const uzun = s && textWidth(s, 9.5) > w * 0.45; if (uzun) { const l = wrap(s, 9.5, w - 14); k.yer(l.length * 12.5 + 22); l.forEach((q, i) => k.yaz(q, 0, k.y - 4 - i * 12.5, { size: 9.5 })); k.y -= l.length * 12.5 + 22; k.cizgi(0, k.y + 2, w - (sag ? 14 : 0), k.y + 2, 0.5); } else { k.yer(sat); const t = s && a.satir.includes(s) ? (s === "Çocuğun adı soyadı" ? str(v, "cocuk") : "") : "", x = s ? textWidth(s, 9.5) + 8 : 0; k.yaz(s && !/[?:]$/.test(s) ? `${s}:` : s, 0, k.y - 7, { size: 9.5 }); if (t) k.yaz(cleanText(t), x, k.y - 7, { size: 9.5, bold: true }); k.y -= sat; k.cizgi(x, k.y + 2, w - (sag ? 14 : 0), k.y + 2, 0.5); } }
      if (a.foto) { const hh = Math.max(y0 - k.y, 96); k.kutu(w, y0, sag, hh); k.yaz("Açıklamalar", w + 6, y0 - 4, { size: 8, renk: GRI }); k.page.drawRectangle({ x: M + k.W - 62, y: y0 - hh + 6, width: 56, height: 70, borderColor: CIZGI, borderWidth: 0.6, borderDashArray: [3, 2] }); k.yaz("Fotoğraf", k.W - 62, y0 - hh + 46, { size: 8, renk: GRI, w: 56, align: "center" }); k.y = y0 - hh; }
      k.bosluk(6);
    }
    else if (a.tip === "secenekler") {
      if (!a.sutun) { if (a.ad) k.baslik(a.ad); for (const s of a.madde) { const l = wrap(cleanText(s), 9.5, k.W - 22); const h = l.length * 12.4 + 5; k.yer(h); k.onay(2, k.y - 1, false, 9.5); l.forEach((q, i) => k.yaz(q, 20, k.y - 0.5 - i * 12.4, { size: 9.5 })); k.y -= h; } k.bosluk(3); }
      else { k.baslik(a.ad); const kutulu = a.sutun.map((s) => !/^(Öncelik|Saat)/.test(s)); cizelge(k, ["", ...a.sutun], a.madde.map((s) => [s, ...a.sutun!.map(() => "")]), [5, ...a.sutun.map(() => 1.05)], { min: 18, ciz: (_r, c, x, y, w, h) => { if (!c) return false; if (kutulu[c - 1]) k.onay(x + w / 2 - 5, y - h / 2 + 5, false); return true; } }); }
    }
    else if (a.tip === "imza") { imzalar(k, a.kisi, v); if (e.dilekce) { k.bosluk(30); k.metin("Adres: ……………………………………………………………", { size: 10 }); k.bosluk(6); k.metin("Telefon: …………………………………………………………", { size: 10 }); } }
    else if (a.tip === "bolum") { k.yeni(); k.metin(ust(a.ad), { size: 13, bold: true, align: "center" }); const y = [str(v, "yer"), str(v, "tarih") && e.slug === "gezi-dosyasi" ? tarihYaz(str(v, "tarih")) : "", kunyeSinif(v)].filter(Boolean).join("  •  "); if (y && kapaksiz) k.metin(y, { size: 9.5, align: "center", renk: GRI }); k.bosluk(6); }
    else if (a.tip === "izinler") izinler(k, v, opt.premium);
    else if (a.tip === "kapaklar") {
      const bil: [string, string][] = [["Öğretmen", str(v, "_ogretmen")], ["Sınıf", kunyeSinif(v)]];
      if (e.slug === "portfolyo") kapak(k, { renk: "#E1F0F7", koyu: "#1F6483", ad: str(v, "cocuk") || "Portfolyo", alt: str(v, "cocuk") ? "Portfolyo dosyası" : "Adım: …………………………………………", resim: true }, v, bil);
      else { const sec = satir(v, a.k).filter((r) => r[0] === "X" && r[1] in DOSYALAR); sec.forEach((r, i) => { const d = DOSYALAR[r[1] as DosyaKodu]; if (i) k.yeni(); kapak(k, { ...d }, v, bil); k.yeni(); k.metin(`${ust(d.ad)}`, { size: 13, bold: true, align: "center" }); k.metin("İÇİNDEKİLER", { size: 11, align: "center", renk: GRI }); k.bosluk(10); const l = dosyaKartlari(r[1] as DosyaKodu).filter((x) => x.evraklar[0].slug !== "dosya-kapaklari").map((x) => x.ad); cizelge(k, ["Sıra", "Evrak", "Dosyaya konduğu tarih", "Not"], [...l, "", "", "", ""].map((s, n) => [String(n + 1), s, "", ""]), [0.5, 3.6, 1.5, 1.2], { min: 23, hiza: ["center"] }); }); if (!sec.length) k.metin("Kapak seçilmedi.", { size: 11 }); }
    }
  }
  dok();
  const sayfalar = pdf.doc.getPages().slice(k.ilk), sol = cleanText([e.kaynak ? `Kaynak: ${e.kaynak}` : "", opt.premium ? "" : "minikfikirler.com ile hazırlanmıştır"].filter(Boolean).join("  •  "));
  const kapakVar = !kapaksiz; sayfalar.forEach((p, i) => { if (kapakVar && (e.slug === "portfolyo" ? i === 0 : i % 2 === 0)) return; const W = p.getWidth(); let z = 7.5; while (textWidth(sol, z) > W - M * 2 - 50 && z > 5) z -= 0.25; if (sol) p.drawText(sol, { x: M, y: 26, size: z, font: pdf.n, color: GRI }); if (sayfalar.length > 1 && !kapakVar) { const s = `${i + 1} / ${sayfalar.length}`; p.drawText(s, { x: W - M - textWidth(s, 8), y: 26, size: 8, font: pdf.n, color: GRI }); } });
  k.bitir(); return sayfalar.length;
}
/** Veli izin belgesi (Sosyal Etkinlikler Yönetmeliği EK-5): sayfada iki tane, ortadan kesilir. */
function izinler(k: Kagit, v: EvrakVeri, adli: boolean) {
  const adlar = satir(v, "katilan").map((r) => r[0]?.trim()).filter(Boolean), l = adli && adlar.length ? adlar : ["", ""], tarih = str(v, "tarih") ? tarihYaz(str(v, "tarih")) : "…… / …… / 20……", yari = k.tam / 2; k.yeni();
  l.forEach((ad, i) => {
    if (i && i % 2 === 0) k.yeni(); else if (i % 2) { k.y = k.page.getHeight() - M - yari; k.cizgi(0, k.y, k.W, k.y, 0.8, true, GRI); k.bosluk(14); }
    k.metin("VELİ İZİN BELGESİ", { size: 13, bold: true, align: "center" }); k.bosluk(14); k.metin(str(v, "_okul") ? `${ust(mudurluk(str(v, "_okul")))}NE` : `${NOKTA} MÜDÜRLÜĞÜNE`, { size: 10.5, align: "center" }); k.bosluk(14);
    k.metin(sinifTekrari(`Velisi bulunduğum ${str(v, "_sinif") || "……………………"} sınıfı ${ad || "…………………………………………"} isimli öğrencinin ${tarih} tarihinde planlanan ${str(v, "yer") || "…………………………………………"} gezisine katılmasında herhangi bir sakınca görmediğimi bildiririm.`), { size: 11, satir: 1.6 }); k.bosluk(8);
    const saat = [str(v, "cikis") && `Çıkış: ${str(v, "cikis").replace(":", ".")}`, str(v, "donus") && `Dönüş: ${str(v, "donus").replace(":", ".")}`].filter(Boolean).join("    "); if (saat) k.metin(saat, { size: 10, renk: GRI }); k.bosluk(12);
    const y = k.y; ["Adres: …………………………………………………", "Tel: ……………………………………………………", "e-Posta: ………………………………………………"].forEach((s, n) => k.yaz(s, 0, y - n * 22, { size: 10 })); ["…… / …… / 20……", "(İmza)", "……………………………", "Adı Soyadı"].forEach((s, n) => k.yaz(s, k.W / 2 + 40, y - n * 18, { size: 10, w: k.W / 2 - 40, align: "center" })); k.y = y - 80;
  });
}
