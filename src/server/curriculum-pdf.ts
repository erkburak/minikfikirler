/**
 * Resmî okul öncesi programı PDF'indeki tabloları (alan tabloları, kavramlar, SDB, değer, eğilim, okuryazarlık) satırlara çevirir.
 * Hiçbir ifade üretmez: hücresi okunamayan veya kodu çözülemeyen satır alınmaz, uyarı olarak bildirilir.
 * Sonuç her zaman yönetici ön izlemesine düşer; doğrudan müfredata yazılmaz.
 */
import { getDocumentProxy, getResolvedPDFJS } from "unpdf";
import { AREAS, type Kind, type Row } from "../lib/maarif.ts";

type Item = { x0: number; x1: number; y: number; h: number; t: string; rot: boolean };
type PageData = { n: number; H: { y: number; x0: number; x1: number }[]; V: number[]; items: Item[]; text: string };
type Line = { t: string; x0: number; y: number; rot: boolean };
type Cell = { y0: number; y1: number; lines: Line[] };
const AGE_KEYS = ["36-48", "48-60", "60-72"], ALPHA = [..."abcçdefgğhıijk"];
const clean = (s: string) => s.normalize("NFC").replace(/[\u0000-\u001f\u00ad]/g, "").replace(/ı\u0307 ?/g, "i").replace(/i\u0307/g, "i").replace(/ė/g, "e").replace(/\u0308/g, "").replace(/\s+/g, " ").trim();
const join = (l: Line[]) => clean(l.map((x) => x.t).join(" ")).replace(/(\p{L})- (\p{Ll})/gu, "$1-$2");
const uniq = (a: number[], e: number) => { const o: number[] = []; for (const v of [...a].sort((x, y) => x - y)) if (!o.length || v - o.at(-1)! > e) o.push(v); return o; };
const title = (s: string) => s.replace(/[A-ZÇĞİÖŞÜ]+/g, (w) => (w.length > 1 || w === "İ" ? w[0] + w.slice(1).toLocaleLowerCase("tr") : w));

/** Bir sütunun hücreleri: o sütunu kaplayan yatay çizgiler arasındaki bantlar. */
function cells(p: PageData, x0: number, x1: number): Cell[] {
  const mid = (x0 + x1) / 2, ys = uniq(p.H.filter((h) => h.x0 <= mid && h.x1 >= mid).map((h) => h.y), 3), out: Cell[] = [];
  for (let i = 0; i + 1 < ys.length; i++) {
    const inside = p.items.filter((t) => { const cx = t.x0 + 2, cy = t.y - t.h / 2; return cx >= x0 - 3 && cx < x1 - 3 && cy > ys[i] && cy < ys[i + 1]; });
    const lines: (Line & { end: number })[] = [];
    for (const t of inside.filter((x) => !x.rot).sort((a, b) => (Math.abs(a.y - b.y) < 3 ? a.x0 - b.x0 : a.y - b.y))) {
      const l = lines.at(-1); if (l && !l.rot && Math.abs(l.y - t.y) < 3) { l.t += (t.x0 - l.end > 1.2 && !l.t.endsWith(" ") ? " " : "") + t.t; l.end = Math.max(l.end, t.x1); } else lines.push({ t: t.t, x0: t.x0, y: t.y, end: t.x1, rot: false });
    }
    // Dikey yazılan hücre: satırlar soldan sağa, harfler aşağıdan yukarıya okunur.
    for (const t of inside.filter((x) => x.rot).sort((a, b) => (Math.abs(a.x0 - b.x0) < 3 ? b.y - a.y : a.x0 - b.x0))) { const l = lines.at(-1); if (l?.rot && Math.abs(l.x0 - t.x0) < 3) l.t += t.t; else lines.push({ t: t.t, x0: t.x0, y: t.y, end: 0, rot: true }); }
    out.push({ y0: ys[i], y1: ys[i + 1], lines: lines.map((l) => ({ ...l, t: clean(l.t) })).filter((l) => l.t) });
  }
  return out;
}

async function readPages(bytes: Uint8Array) {
  const { OPS } = await getResolvedPDFJS(), doc = await getDocumentProxy(bytes, { verbosity: 0 }), texts: { text: string; items: Item[]; heads: string }[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const p = await doc.getPage(n), H = p.view[3], c = await p.getTextContent(), items: Item[] = [];
    for (const i of c.items) if ("str" in i && i.str) { const m = i.transform as number[], rot = Math.abs(m[0]) < 0.01, h = Math.hypot(m[2], m[3]); items.push({ x0: rot ? m[4] - h : m[4], x1: rot ? m[4] : m[4] + i.width, y: rot ? H - m[5] : H - m[5], h: rot ? i.width : h * 0.8, t: i.str, rot }); }
    texts.push({ items, text: clean(c.items.map((i) => ("str" in i ? i.str + (i.hasEOL ? "\n" : "") : "")).join("").replace(/\n/g, " ¶ ")), heads: clean(c.items.slice(0, 40).map((i) => ("str" in i ? i.str : "")).join(" ")) });
  }
  const load = async (n: number): Promise<PageData> => {
    const p = await doc.getPage(n), H = p.view[3], ol = await p.getOperatorList(), hs: PageData["H"] = [], vs: number[] = []; let m = [1, 0, 0, 1, 0, 0]; const st: number[][] = [];
    const seg = (x0: number, y0: number, x1: number, y1: number) => { const t = (x: number, y: number) => [m[0] * x + m[2] * y + m[4], H - (m[1] * x + m[3] * y + m[5])], a = t(x0, y0), b = t(x1, y1); if (Math.abs(a[1] - b[1]) < 1 && Math.abs(a[0] - b[0]) > 1) hs.push({ y: a[1], x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]) }); else if (Math.abs(a[0] - b[0]) < 1 && Math.abs(a[1] - b[1]) > 1) vs.push(a[0]); };
    ol.fnArray.forEach((f: number, i: number) => {
      const a = ol.argsArray[i];
      if (f === OPS.save) st.push([...m]); else if (f === OPS.restore) m = st.pop() ?? m;
      else if (f === OPS.transform) { const [q, r, s, t, u, v] = a as number[]; m = [m[0] * q + m[2] * r, m[1] * q + m[3] * r, m[0] * s + m[2] * t, m[1] * s + m[3] * t, m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]]; }
      else if (f === OPS.constructPath && (a[0] === OPS.stroke || a[0] === OPS.closeStroke) && a[1]?.[0]) {
        const d = Array.from(a[1][0] as ArrayLike<number>); let x = 0, y = 0;
        for (let k = 0; k < d.length;) { const op = d[k++]; if (op === 0) { x = d[k++]; y = d[k++]; } else if (op === 1) { seg(x, y, d[k], d[k + 1]); x = d[k++]; y = d[k++]; } else if (op === 2) { x = d[k + 4]; y = d[k + 5]; k += 6; } else if (op === 3) { x = d[k + 2]; y = d[k + 3]; k += 4; } }
      }
    });
    return { n, H: hs, V: uniq(vs, 6), items: texts[n - 1].items, text: texts[n - 1].text };
  };
  return { texts, load, close: async () => { await doc.loadingTask?.destroy(); } };
}

type Out = { code: string; area: string; seen: { title: string; dom: string; page: number; age: string }[] };
type Comp = { age: string; o: string; l: string; t: string; page: number };
export type PdfParse = { satirlar: Row[]; uyarilar: string[]; sayfa: number };
export async function parseCurriculumPdf(bytes: Uint8Array): Promise<PdfParse> {
  const { texts, load, close } = await readPages(bytes), warn: string[] = [], rows: Row[] = [];
  const R = (tur: Kind, o: Partial<Row>) => rows.push({ tur, kod: "", ad: "", ust: "", yas: "", alan: "", kategori: "", aciklama: "", sayfa: null, aciklama_sayfasi: null, ...o });
  try {
    // 1) Alan tabloları: "TÜRKÇE ALANI (36-48 AY)" başlıklı sayfalar
    const outs = new Map<string, Out>(), comp: Comp[] = []; let firstArea = 0;
    for (let n = 1; n <= texts.length; n++) {
      const m = texts[n - 1].heads.match(/([A-ZÇĞİÖŞÜ ]+?) ALANI? \((\d\d) ?[-–] ?(\d\d) AY\)/); if (!m) continue; firstArea ||= n;
      const area = AREAS.find((a) => a.toLocaleUpperCase("tr") === m[1].trim()), age = `${m[2]}-${m[3]}`, p = await load(n), x = p.V;
      if (!area || !AGE_KEYS.includes(age)) { warn.push(`s. ${n}: alan veya yaş tanınmadı (${m[0]})`); continue; } if (x.length < 4) { warn.push(`s. ${n}: tablo çizgileri okunamadı`); continue; }
      const D = cells(p, x[0], x[1]).filter((c) => c.lines.length && !/Alan Becerisi|ALANI? \(/.test(c.lines[0].t)).map((c) => ({ ...c, text: join(c.lines) })), O = cells(p, x[1], x[2]).map((c) => ({ ...c, code: "" }));
      for (const o of O) {
        const t = join(o.lines); if (!t || /Öğrenme Çıktıları|ALANI? \(/.test(t)) continue; const k = t.match(/^([A-ZÇĞİÖŞÜ]+)\. ?(\d+)\. ?(.+)$/); if (!k) { warn.push(`s. ${n}: öğrenme çıktısı çözülemedi: ${t.slice(0, 90)}`); continue; }
        const dom = D.find((c) => c.y0 <= o.y0 + 3 && c.y1 >= o.y1 - 3)?.text; if (!dom || !/^[A-ZÇĞİÖŞÜ]+\d*\. ?/.test(dom)) { warn.push(`s. ${n}: ${k[1]}.${k[2]} için alan becerisi okunamadı`); continue; }
        o.code = `${k[1]}.${k[2]}`; const e = outs.get(o.code) ?? { code: o.code, area, seen: [] }; e.seen.push({ title: k[3], dom, page: n, age }); outs.set(o.code, e);
      }
      for (const c of cells(p, x[2], x[3])) {
        const t = join(c.lines); if (!t || /Süreç Bileşenleri|ALANI? \(/.test(t)) continue; const o = O.find((y) => y.y0 <= c.y0 + 3 && y.y1 >= c.y1 - 3), k = t.match(/^([a-zçğıöşü])\. ?(.+)$/);
        if (!k || !o?.code) { warn.push(`s. ${n}: süreç bileşeni ${k ? "bir çıktıya bağlanamadı" : "çözülemedi"}: ${t.slice(0, 90)}`); continue; } comp.push({ age, o: o.code, l: k[1], t: k[2], page: n });
      }
    }
    if (!outs.size) return { satirlar: [], uyarilar: ["Belgede alan tabloları bulunamadı. Bu PDF, okul öncesi programının tanınan düzeninde değil; CSV veya JSON ile aktarabilirsiniz."], sayfa: texts.length };
    const pre = (c: string) => c.split(".")[0], order = [...new Set([...outs.keys()].map(pre))], list = [...outs.values()].sort((a, b) => order.indexOf(pre(a.code)) - order.indexOf(pre(b.code)) || +a.code.split(".")[1] - +b.code.split(".")[1]);
    AGE_KEYS.forEach((y) => { const c = comp.find((x) => x.age === y); if (c) R("yas-grubu", { kod: y, ad: `${y.replace("-", "–")} ay`, sayfa: firstArea }); });
    const doms = new Set<string>();
    for (const o of list) { const [c, ...n] = o.seen[0].dom.split(/\. ?/); if (!doms.has(c)) { doms.add(c); R("alan-becerisi", { kod: c, ad: n.join(". "), alan: o.area, sayfa: Math.min(...list.flatMap((q) => q.seen.filter((z) => z.dom === o.seen[0].dom).map((z) => z.page))) }); } }
    for (const o of list) {
      const last = o.seen.at(-1)!, re = new RegExp(`(^|¶ ?)${o.code.replace(".", "\\.")}\\. `), exp = texts.findIndex((t, i) => i >= 10 && i < firstArea - 1 && re.test(t.text)) + 1;
      R("ogrenme-ciktisi", { kod: o.code, ad: last.title, ust: last.dom.split(".")[0], sayfa: last.page, aciklama_sayfasi: exp || null });
      for (const a of AGE_KEYS) {
        const cs = comp.filter((c) => c.o === o.code && c.age === a), s = o.seen.find((x) => x.age === a); if (!s) continue; R("ogrenme-ciktisi", { kod: o.code, ad: s.title, yas: a, sayfa: s.page });
        cs.forEach((c, i) => { if (c.l !== ALPHA[i]) warn.push(`s. ${c.page}: ${o.code} (${a}) bileşen harfi ${c.l}, beklenen ${ALPHA[i]}`); R("surec-bileseni", { kod: c.l, ad: c.t, ust: o.code, yas: a, sayfa: c.page }); });
      }
    }
    // 2) Kodlu ekler: başlığına göre bulunur, bir sonraki eke kadar sürer
    const eks = texts.flatMap((t, i) => { const m = i + 1 > firstArea && t.heads.match(/EK ?- ?\d+/); return m ? [i + 1] : []; }), range = (re: RegExp) => { const a = eks.find((n) => re.test(texts[n - 1].heads)); return a ? [a, (eks.find((n) => n > a) ?? texts.length + 1) - 1] : null; };
    const coded = async (n: number, re: RegExp) => {
      const p = await load(n), o: { code: string | null; t: string; c: number; y0: number }[] = [];
      for (let c = 0; c + 1 < p.V.length; c++) for (const h of cells(p, p.V[c], p.V[c + 1])) { let cur: (typeof o)[number] | null = null; const free: string[] = []; for (const l of h.lines) { const m = l.t.match(re); if (m) { cur = { code: m[1].replace(/\s+/g, "").replace(/\.$/, ""), t: m[2] ?? "", c, y0: h.y0 }; o.push(cur); } else if (cur) cur.t += " " + l.t; else free.push(l.t); } if (free.length) o.push({ code: null, t: free.join(" "), c, y0: h.y0 }); }
      return o.map((r) => ({ ...r, t: clean(r.t).replace(/(\p{L})- (\p{Ll})/gu, "$1-$2") }));
    };
    const tree = async (tur: Kind, head: RegExp, re: RegExp, parent: (c: string) => string, kat?: (c: string) => string, desc = true) => {
      const r = range(head), got = new Set<string>(); if (!r) { warn.push(`Ek bulunamadı: ${tur}`); return; }
      for (let n = r[0]; n <= r[1]; n++) { const l = await coded(n, re); for (const x of l) if (x.code) {
        let { code, t } = x as { code: string; t: string }; const gap = t.match(/^(\d)\.? (.*)/); if (gap && got.has(code)) { code += `.${gap[1]}`; t = gap[2]; warn.push(`s. ${n}: ${code} kodu belgede boşlukla yazılmış`); }
        if (got.has(code)) { if (!/^SDB\d\.\d$/.test(code)) warn.push(`s. ${n}: yinelenen kod alınmadı: ${code} ${t.slice(0, 50)}`); continue; } if (!t) { warn.push(`s. ${n}: ${code} için ifade okunamadı`); continue; } got.add(code);
        const ust = parent(code); R(tur, { kod: code, ad: ust ? t : title(t), ust, kategori: !ust && kat ? kat(code) : "", aciklama: !ust && desc ? l.find((q) => !q.code && q.c === 1 && Math.abs(q.y0 - x.y0) < 4)?.t ?? "" : "", sayfa: n });
      } }
      for (const c of got) if (parent(c) && !got.has(parent(c))) warn.push(`${c}: üst kayıt okunamadı`);
    };
    const up = (c: string) => (c.includes(".") ? c.split(".").slice(0, -1).join(".") : "");
    // Kavram tablosunun başlığı metin değil çizimdir; tablo ilk kategorilerinden tanınır.
    const k0 = texts.findIndex((t, i) => i >= firstArea && /Geometrik[ ¶]+Şekil/.test(t.text) && /Boyut/.test(t.text)) + 1, kav = k0 ? [k0, (eks.find((n) => n > k0) ?? k0 + 1) - 1] : null;
    if (!kav) warn.push("Ek bulunamadı: kavram"); else for (let n = kav[0]; n <= kav[1]; n++) { const p = await load(n), x = p.V; for (const a of [0, 3]) if (x[a + 2] !== undefined) { const cat = cells(p, x[a], x[a + 1]); for (const c of cells(p, x[a + 1], x[a + 2])) { const t = clean(c.lines.map((l) => l.t).join(" ")).replace(/ ?- ?/g, "-"), g = cat.find((q) => q.y0 <= c.y0 + 3 && q.y1 >= c.y1 - 3); if (!t || /^Öğretmen ele/.test(t) || /KAVRAM/.test(t)) continue; if (!g?.lines.length) { warn.push(`s. ${n}: kavramın kategorisi okunamadı: ${t}`); continue; } R("kavram", { ad: t, kategori: join(g.lines), sayfa: n }); } } }
    await tree("deger", /DEĞER-EYLEM/, /^(D\d+(?:\.\d+)*)\. ?(.*)$/, up);
    await tree("sosyal-duygusal", /SOSYAL-DUYGUSAL ÖĞRENME BECERİLERİ TABLOSU/, /^(SDB\d\.\d(?:\.SB\d(?:\. ?G\d+)?)?)\. ?(.*)$/, (c) => (/^SDB\d\.\d$/.test(c) ? "" : up(c)), (c) => ({ SDB1: "Benlik becerileri", SDB2: "Sosyal yaşam becerileri", SDB3: "Ortak / birleşik beceriler" })[c.slice(0, 4)] ?? "");
    await tree("egilim", /EĞİLİMLER TABLOSU/, /^(E\d(?:\.\d+)?)\. ?(.*)$/, () => "", (c) => ({ E1: "Benlik eğilimleri", E2: "Sosyal eğilimler", E3: "Entelektüel eğilimler" })[c.slice(0, 2)] ?? "", false);
    await tree("okuryazarlik", /OKURYAZARLIK BECERİLERİ TABLOSU/, /^(OB\d(?:\.\d)?(?:\.SB\d)?)\. ?(.*)$/, up, undefined, false);
    return { satirlar: rows, uyarilar: warn, sayfa: texts.length };
  } finally { await close(); }
}
