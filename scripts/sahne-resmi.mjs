// Sahneleri (sayfa tasarımlarını) sunucu olmadan resme çevirir; önizleme betikleri kullanır. Çizimler yayındaki siteden alınıp geçici klasörde saklanır.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import sharp from "sharp";
import { elementPaths, yaziParcalari } from "../src/scene/draw.ts";
import { takvimParcalari } from "../src/scene/takvim.ts";
import { cerceveYollari, desenYollari, katmanlar, sekilYolu } from "../src/scene/sekiller.ts";
import { YAZILAR } from "../src/scene/yazilar.ts";

/** boy: çizimin en uzun kenarı (piksel) */
export const ayar = { adres: "https://minikfikirler.com", boy: undefined };
const KASA = join(tmpdir(), "minik-cizim"); mkdirSync(KASA, { recursive: true });
const fontlar = new Map(), font = (e) => { const f = e.font ? YAZILAR[e.font].dosya : e.bold ? "Nunito-ExtraBold" : "Nunito-Regular"; if (!fontlar.has(f)) fontlar.set(f, fontkit.create(readFileSync(`src/assets/fonts/${f}.ttf`))); return fontlar.get(f); };
const harfYolu = (f, s, size) => { const r = f.layout(s), k = size / f.unitsPerEm; let x = 0; return r.glyphs.map((g, i) => { const p = r.positions[i], d = g.path.toSVG(), o = d ? `<path d="${d}" transform="translate(${(x + p.xOffset) * k} 0) scale(${k} ${-k})"/>` : ""; x += p.xAdvance; return o; }).join(""); };
const resimler = new Map();
/** Yayındaki çizimin kendisi (webp); ek: "c" çizgi, "g" gölge */
export async function hamCizim(key, ek = "") {
  const f = join(KASA, `${key}${ek && `-${ek}`}.webp`); if (existsSync(f)) return readFileSync(f);
  const r = await fetch(`${ayar.adres}/api/oyun-varlik/cizim/${key}${ek && `?${ek}=1`}`); if (!r.ok) throw new Error(`${key}: ${r.status}`); const b = Buffer.from(await r.arrayBuffer()); writeFileSync(f, b); return b;
}
/** Çizimi küçültülmüş PNG olarak verir; indirilen dosya geçici klasörde saklanır. */
export function resim(e) {
  const ek = e.mode === "golge" ? "g" : e.mode === "cizgi" ? "c" : "", k = `${e.key}-${ek}`; if (!resimler.has(k)) resimler.set(k, (async () => {
    const boy = ayar.boy ?? (e.key.startsWith("zemin-") ? 620 : 300); return `data:image/png;base64,${(await sharp(await hamCizim(e.key, ek), { density: 200 }).resize({ width: boy, height: boy, fit: "inside", withoutEnlargement: true }).png().toBuffer()).toString("base64")}`;
  })()); return resimler.get(k);
}
export const yollar = (l) => l.map((p) => `<path d="${p.d}" fill="${p.fill ?? "none"}"${p.stroke ? ` stroke="${p.stroke}" stroke-width="${p.sw ?? 1}"` : ""}${p.dash ? ` stroke-dasharray="${p.dash} ${p.dash}"` : ""} stroke-linecap="round" stroke-linejoin="round"${p.op ? ` opacity="${p.op}"` : ""} transform="translate(${p.dx ?? 0} ${p.dy ?? 0}) scale(${p.sx} ${p.sy})"/>`).join("");
const yazi = (e) => { const f = font(e), l = yaziParcalari(e), renk = e.color ?? "#2F2E41", ciz = (dx = 0, dy = 0) => l.map((q) => `<g transform="translate(${q.x + dx} ${q.y + dy})${q.r ? ` rotate(${q.r})` : ""} translate(${q.dx} 0)">${harfYolu(f, q.s, e.size)}</g>`).join("");
  // Harf yolları ölçeklendiği için kontur kalınlığı ekranda sabit tutulur (vector-effect).
  const hat = (c, w, dash) => l.map((q) => `<g transform="translate(${q.x} ${q.y})${q.r ? ` rotate(${q.r})` : ""} translate(${q.dx} 0)" stroke="${c}" stroke-width="${w * (f.unitsPerEm / e.size)}" stroke-linejoin="round" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash * (f.unitsPerEm / e.size)} ${dash * 2 * (f.unitsPerEm / e.size)}" fill="none"` : ` fill="${c}"`}>${harfYolu(f, q.s, e.size)}</g>`).join("");
  return (e.golge ? `<g fill="${e.golge}">${ciz(e.size * 0.05, e.size * 0.055)}</g>` : "") + (e.kontur ? hat(e.kontur, e.size * 0.2) : "") + (e.nokta ? hat(renk, e.size * 0.028, e.size * 0.03) : `<g fill="${renk}">${ciz()}</g>`); };
let no = 0;
export async function oge(e) {
  let ic; if (e.t === "text") ic = yazi(e); else if (e.t === "takvim") ic = (await Promise.all(takvimParcalari(e).map(oge))).join(""); else if (e.t === "cizim") {
    const id = `k${++no}`, im = `<image href="${await resim(e)}" width="${e.w}" height="${e.h}" preserveAspectRatio="${{ sol: "xMinYMid", sag: "xMaxYMid", ust: "xMidYMin", alt: "xMidYMax" }[e.odak] ?? "xMidYMid"} ${(e.doldur || e.maske) && !e.sigsin ? "slice" : "meet"}"${e.flip ? ` transform="translate(${e.w} 0) scale(-1 1)"` : ""}/>`;
    ic = e.maske || e.doldur ? `<clipPath id="${id}"><path d="${e.maske ? sekilYolu(e.maske, e.w, e.h) : `M0 0H${e.w}V${e.h}H0Z`}"/></clipPath><g clip-path="url(#${id})">${im}</g>` : im;
  } else ic = yollar(elementPaths(e));
  return `<g transform="translate(${e.x} ${e.y})${e.rot ? ` rotate(${e.rot} ${e.w / 2} ${e.h / 2})` : ""}"${e.op ? ` opacity="${e.op}"` : ""}>${ic}</g>`;
}
/** Sahnenin bir sayfası, SVG metni olarak */
export async function sayfaSvg(s, w, no = 0) {
  const p = s.pages[no], [alt, ust] = katmanlar(p), h = Math.round((w * s.h) / s.w);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${s.w} ${s.h}"><rect width="${s.w}" height="${s.h}" fill="${p.bg ?? "#ffffff"}"/>${yollar(desenYollari(p, s.w, s.h))}${(await Promise.all(alt.map(oge))).join("")}${yollar(cerceveYollari(p, s.w, s.h))}${(await Promise.all(ust.map(oge))).join("")}</svg>`;
}
export const sayfaPng = async (s, w, no = 0, kalite = 74) => sharp(Buffer.from(await sayfaSvg(s, w, no)), { unlimited: true }).resize({ width: w }).webp({ quality: kalite, effort: 5 }).toBuffer();
