import { cleanText, enBuyuk, LINE, satirAraligi, textWidth, wrap } from "./draw.ts";
import { CANLI } from "./sekiller.ts";
import type { El, ShapeEl, TakvimEl, TextEl } from "./types.ts";

export const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"], GUNLER = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
/** n: gün sayısı, bos: ayın ilk gününden önceki boş kutular (hafta pazartesi başlar) */
export const ayBilgisi = (yil: number, ay: number) => { const n = new Date(Date.UTC(yil, ay, 0)).getUTCDate(), bos = (new Date(Date.UTC(yil, ay - 1, 1)).getUTCDay() + 6) % 7; return { n, bos, satir: Math.ceil((bos + n) / 7) }; };

export type Gun = { ay: number; g: number; /** Son gün (birden çok günse) */ s?: number; ad: string; tur: "tatil" | "yarim" | "ozel" };
/** Her yıl aynı tarihte olan resmî tatiller (2429 sayılı Kanun) */
const SABIT: Gun[] = [{ ay: 1, g: 1, ad: "Yılbaşı", tur: "tatil" }, { ay: 4, g: 23, ad: "Ulusal Egemenlik ve Çocuk Bayramı", tur: "tatil" }, { ay: 5, g: 1, ad: "Emek ve Dayanışma Günü", tur: "tatil" }, { ay: 5, g: 19, ad: "Atatürk’ü Anma, Gençlik ve Spor Bayramı", tur: "tatil" }, { ay: 7, g: 15, ad: "Demokrasi ve Millî Birlik Günü", tur: "tatil" }, { ay: 8, g: 30, ad: "Zafer Bayramı", tur: "tatil" }, { ay: 10, g: 28, ad: "Cumhuriyet Bayramı arifesi", tur: "yarim" }, { ay: 10, g: 29, ad: "Cumhuriyet Bayramı", tur: "tatil" }];
/** Dinî bayramlar her yıl değişir; yalnızca Diyanet takvimiyle doğrulanan yıllar yazılır, bilinmeyen yıl için tahmin yapılmaz. */
const DINI: Record<number, Gun[]> = { 2027: [{ ay: 3, g: 8, ad: "Ramazan Bayramı arifesi", tur: "yarim" }, { ay: 3, g: 9, s: 11, ad: "Ramazan Bayramı", tur: "tatil" }, { ay: 5, g: 15, ad: "Kurban Bayramı arifesi", tur: "yarim" }, { ay: 5, g: 16, s: 19, ad: "Kurban Bayramı", tur: "tatil" }] };
const pazar = (yil: number, ay: number, kac: number) => 1 + ((6 - ayBilgisi(yil, ay).bos) % 7) + (kac - 1) * 7;
const OZEL = (yil: number): Gun[] => [{ ay: 3, g: 18, ad: "Çanakkale Zaferi ve Şehitleri Anma Günü", tur: "ozel" }, { ay: 3, g: 22, ad: "Dünya Su Günü", tur: "ozel" }, { ay: 5, g: pazar(yil, 5, 2), ad: "Anneler Günü", tur: "ozel" }, { ay: 6, g: 5, ad: "Dünya Çevre Günü", tur: "ozel" }, { ay: 6, g: pazar(yil, 6, 3), ad: "Babalar Günü", tur: "ozel" }, { ay: 10, g: 4, ad: "Hayvanları Koruma Günü", tur: "ozel" }, { ay: 11, g: 10, ad: "Atatürk’ü Anma Günü", tur: "ozel" }, { ay: 11, g: 20, ad: "Dünya Çocuk Hakları Günü", tur: "ozel" }, { ay: 11, g: 24, ad: "Öğretmenler Günü", tur: "ozel" }];
export const gunler = (yil: number, ay: number, o: { tatil?: boolean; ozel?: boolean }): Gun[] => [...(o.tatil ? [...SABIT, ...(DINI[yil] ?? [])] : []), ...(o.ozel ? OZEL(yil) : [])].filter((x) => x.ay === ay).sort((a, b) => a.g - b.g || (a.s ?? a.g) - (b.s ?? b.g));
export const diniBilinen = (yil: number) => yil in DINI;

const AY_NO = new Map([...AYLAR.map((a, i) => [a.toLocaleLowerCase("tr"), i + 1] as const), ...AYLAR.map((a, i) => [a.toLocaleLowerCase("tr").slice(0, 3), i + 1] as const)]);
/** "Ada 14 Mart", "Ada 14.03" ya da "Ada, 14/3/2022" satırlarını okur; yıl atılır, okunamayan satırlar ayrıca döner. */
export function dogumOku(metin: string): { liste: { ad: string; g: number; ay: number }[]; okunamadi: string[] } {
  const liste: { ad: string; g: number; ay: number }[] = [], okunamadi: string[] = [];
  for (const s of metin.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 80)) {
    const m = /^(.*?\p{L}.*?)[\s,;:–-]+(\d{1,2})[\s./-]+(\d{1,2}|\p{L}+)(?:[\s./-]+\d{2,4})?\.?$/u.exec(s), g = Number(m?.[2]), a = m && (/^\d/.test(m[3]) ? Number(m[3]) : AY_NO.get(m[3].toLocaleLowerCase("tr")) ?? AY_NO.get(m[3].toLocaleLowerCase("tr").slice(0, 3)));
    if (m && a && a >= 1 && a <= 12 && g >= 1 && g <= new Date(Date.UTC(2028, a, 0)).getUTCDate()) liste.push({ ad: m[1].trim().slice(0, 40), g, ay: a }); else okunamadi.push(s);
  }
  return { liste, okunamadi };
}

/** Takvimin çizilecek parçaları, kendi kutusunun sol üstüne göre. Ekran ve PDF aynı listeyi kullanır. */
export function takvimParcalari(e: TakvimEl): El[] {
  const l: El[] = []; let no = 0;
  const S = (shape: ShapeEl["shape"], x: number, y: number, w: number, h: number, fill?: string, o: Partial<ShapeEl> = {}) => { l.push({ id: `p${no++}`, t: "shape", shape, x, y, w, h, fill, ...o }); };
  /** (x, y, w, h) kutusunun ortasına tek satır yazı */
  const Y = (text: string, x: number, y: number, w: number, h: number, size: number, o: Partial<TextEl> = {}) => { l.push({ id: `p${no++}`, t: "text", text, x, y: y + (h - size * satirAraligi(o.font)) / 2, w, h: size * satirAraligi(o.font), size, bold: true, align: "center", color: e.koyu, ...o }); };
  const mini = e.stil === "mini", plan = e.stil === "cizgili", pay = e.panel ? Math.min(e.w, e.h) * (mini ? 0.06 : 0.045) : 0, W = e.w - pay * 2, { n, bos, satir } = ayBilgisi(e.yil, e.ay);
  if (e.panel) S("dikdortgen", 0, 0, e.w, e.h, e.panel, { r: Math.min(mini ? 12 : 26, e.h / 6) });
  let y = pay, alt = e.h - pay; const x0 = pay, ozel = gunler(e.yil, e.ay, e), notlar = (e.notlar ?? []).filter((q) => q.g <= n).sort((a, b) => a.g - b.g);
  if (e.ad) { const h = Math.min(e.h * (mini ? 0.17 : 0.15), W * 0.16), m = AYLAR[e.ay - 1]; Y(m, x0, y, W, h, enBuyuk(m, W * 0.8, h * 0.82, e.font, !e.font), { font: e.font, color: e.vurgu }); y += h * 1.06; }
  // Alt satırda günlerin anlamı
  const yazi = [...ozel.map((q) => ({ g: q.g, t: `${q.s ? `${q.g}-${q.s}` : q.g} ${q.ad}` })), ...notlar.map((q) => ({ g: q.g, t: `${q.g} ${q.ad}` }))].sort((a, b) => a.g - b.g).map((q) => cleanText(q.t));
  const icinde = plan && (alt - y) / (satir + 0.6) > 46 && W / 7 > 44;
  if (yazi.length && !mini && !icinde) {
    // Gün numarası, adının ilk sözcüğüyle aynı satırda kalır.
    const soz = yazi.flatMap((q, i) => { const [no, ilk = "", ...son] = q.split(" "); return [...(i ? [" • "] : []), `${no} ${ilk}`, ...son]; }), sar = (b: number) => soz.reduce<string[]>((l, q) => { const t = l.length ? `${l.at(-1)} ${q}` : q; if (l.length && textWidth(t, b, true) > W) l.push(q); else l.splice(-1, 1, t); return l; }, []);
    let size = Math.min(12.5, Math.max(8, W * 0.027)), s = sar(size); while (s.length > (W < 420 ? 3 : 2) && size > 6.5) { size -= 0.5; s = sar(size); }
    s = s.map((q) => q.replace(/^\s*•\s*|\s*•\s*$/g, "").trim()); const sat = size * LINE, h = s.length * sat; alt -= h; s.forEach((q, i) => Y(q, x0, alt + i * sat, W, sat, size, { color: e.koyu })); alt -= Math.min(6, size * 0.6);
  }
  const cw = W / 7, renk = (i: number) => CANLI[i % CANLI.length], bh = Math.min(cw * 0.5, (alt - y) / (satir + 1)), bs = Math.min(bh * 0.62, cw * 0.36, 17);
  GUNLER.forEach((g, i) => { const X = x0 + i * cw; if (e.stil === "renkli") S("dikdortgen", X + 2, y + 1, cw - 4, bh - 3, renk(i), { r: (bh - 3) / 2 }); else if (plan) S("dikdortgen", X, y, cw, bh, e.vurgu, { r: 0 }); Y(mini ? g[0] : g, X, y, cw, bh, mini ? Math.min(bs, cw * 0.5) : bs, { color: plan ? "#FFFFFF" : e.stil === "renkli" ? "#2F2E41" : i > 4 ? e.vurgu : e.koyu, ...(mini ? { op: 0.7 } : {}) }); });
  y += bh; const ch = (alt - y) / (mini ? 6 : Math.max(5, satir));
  for (let g = 1; g <= n; g++) {
    const k = bos + g - 1, i = k % 7, X = x0 + i * cw, Yy = y + Math.floor(k / 7) * ch, o = ozel.find((q) => g >= q.g && g <= (q.s ?? q.g) && q.tur === "tatil") ?? ozel.find((q) => g >= q.g && g <= (q.s ?? q.g)), tatil = o?.tur === "tatil", nt = notlar.filter((q) => q.g === g), hs = i > 4, cap = Math.min(cw, ch);
    if (plan) {
      S("dikdortgen", X, Yy, cw, ch, tatil || hs ? e.dolgu : "#FFFFFF", { r: 0, stroke: e.vurgu, sw: 0.8 }); const ns = Math.min(18, ch * 0.34, cw * 0.3); Y(String(g), X + 5, Yy + 3, cw - 10, ns * 1.2, ns, { align: "left", color: tatil || hs ? e.vurgu : e.koyu });
      if (icinde) { const t = [...ozel.filter((q) => g >= q.g && g <= (q.s ?? q.g)).map((q) => q.ad), ...nt.map((q) => q.ad)].join(", "), yer = ch - ns * 1.3 - 5; if (t) { let size = 8, s = wrap(t, size, cw - 8, true); while (size > 5 && s.length * size * LINE > yer) { size -= 0.5; s = wrap(t, size, cw - 8, true); } s.slice(0, Math.max(1, Math.floor(yer / (size * LINE)))).forEach((q, j) => Y(q, X + 4, Yy + ns * 1.3 + 3 + j * size * LINE, cw - 8, size * LINE, size, { align: "left", color: tatil ? e.vurgu : e.koyu })); } }
      else if (nt.length) S("kalp", X + cw - 14, Yy + 5, 9, 9, e.vurgu);
      continue;
    }
    const d = cap * 0.86, size = mini ? Math.min(cw * 0.56, ch * 0.74) : cap * (e.stil === "sade" ? 0.52 : 0.44), dx = X + (cw - d) / 2, dy = Yy + (ch - d) / 2, m = Math.min(3, cap * 0.05);
    if (e.stil === "kutu") S("dikdortgen", X + m, Yy + m, cw - m * 2, ch - m * 2, tatil ? e.vurgu : e.dolgu, { r: Math.min(12, cap * 0.24) });
    else if (e.stil === "yuvarlak") S("daire", dx, dy, d, d, tatil ? e.vurgu : e.dolgu);
    else if (e.stil === "renkli") S("daire", dx, dy, d, d, renk(i), { op: tatil ? 1 : 0.38 });
    else if (tatil && !mini) S("daire", dx, dy, d, d, e.vurgu);
    if (!tatil && !mini && (o || nt.length) && e.stil !== "kutu") S("daire", dx, dy, d, d, undefined, { stroke: e.vurgu, sw: Math.max(1, cap * 0.05) });
    if (!tatil && !mini && (o || nt.length) && e.stil === "kutu") S("dikdortgen", X + m, Yy + m, cw - m * 2, ch - m * 2, undefined, { r: Math.min(12, cap * 0.24), stroke: e.vurgu, sw: Math.max(1, cap * 0.05) });
    Y(String(g), X, Yy, cw, ch, size, { bold: !mini || tatil || hs, color: tatil && !mini && e.stil !== "renkli" ? "#FFFFFF" : hs || tatil ? e.vurgu : e.koyu });
    if (nt.length && !mini) S("kalp", X + cw / 2 + cap * 0.2, Yy + ch / 2 - cap * 0.46, cap * 0.26, cap * 0.26, e.vurgu, { stroke: "#FFFFFF", sw: Math.max(0.6, cap * 0.03) });
  }
  return l;
}
/** Doğrulama ve testler için: takvimdeki en geniş yazı kutusundan taşmaz mı? */
export const tasanYazi = (e: TakvimEl) => takvimParcalari(e).filter((q): q is TextEl => q.t === "text" && textWidth(q.text, q.size, q.bold, q.font) > q.w + 0.5);
