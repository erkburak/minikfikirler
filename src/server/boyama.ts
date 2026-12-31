import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cache } from "react";
import { BOYAMA_TURU, BOYAMA_TURLERI, boyamaBul, KITAP_SINIRI, KOD_KALIBI, YAS_ADI, type BoyamaListe } from "@/content/boyama";
import type { ContentBody } from "@/content/types";
import { AGES } from "@/lib/utils";
import { boyamaSahnesi, type BoyamaCizim } from "@/scene/boyama";
import { elementPaths, yaziParcalari } from "@/scene/draw";
import type { Scene, TextEl } from "@/scene/types";
import { maarifPdf } from "./content-pdf";
import { getThemes, type Card, type Content } from "./contents";
import type { Approved } from "./maarif";
import { Flow, Pdf } from "./pdf";
import { db } from "./supabase";

/** Sayfanın çizgisi. Dosyalar yalnızca sunucudadır; çağıran, içeriğe yetkiyi önce denetler. */
export async function cizimOku(kod: string): Promise<BoyamaCizim | null> {
  if (!KOD_KALIBI.test(kod)) return null;
  try { return JSON.parse(await readFile(join(process.cwd(), "src", "assets", "boyama", `${kod}.json`), "utf8")) as BoyamaCizim; } catch (e) { console.error("[boyama]", kod, e instanceof Error ? e.message : e); return null; }
}
const YASLAR = ["36-48", "48-60", "60-72"], TURLER = Object.keys(BOYAMA_TURLERI);
/** Küçük yaştan büyüğe; her yaşta önce ücretsizler, sonra tür sırası. */
export const boyamaSirala = <T extends Pick<Card, "age_groups" | "is_premium" | "cover" | "material_type">>(l: T[]) => l.map((c) => ({ c, s: YASLAR.indexOf(c.age_groups[0]) * 1000 + +c.is_premium * 100 + TURLER.indexOf(boyamaBul(c)?.tur ?? "buyuk") })).sort((a, b) => a.s - b.s).map((x) => x.c);
/** Yayındaki boyama sayfaları */
export const boyamalar = cache(async (): Promise<Card[]> => {
  const { data, error } = await (await db()).from("contents").select("id,slug,title,summary,category_id,theme_id,theme_section,skill_area,material_type,special_day,age_groups,tags,duration_min,is_premium,is_featured,is_demo,has_pdf,cover,cover_path,origin,published_at").eq("status", "yayinda").eq("material_type", BOYAMA_TURU).order("title").limit(1000);
  if (error) throw new Error(error.message); return boyamaSirala((data as unknown as Card[]).filter((c) => boyamaBul(c)));
});
/** Menü için: yayında boyama sayfası var mı? Her sayfada sorulduğundan yalnızca sayı alınır. */
export const boyamaVar = cache(async () => { const { count, error } = await (await db()).from("contents").select("id", { count: "exact", head: true }).eq("status", "yayinda").eq("material_type", BOYAMA_TURU); if (error) console.error("[boyama sayısı]", error.message); return !!count; });
/** Hazır listenin (yaş, tür ya da konu) sayfaları */
export async function listedekiler(l: Pick<BoyamaListe, "yas" | "tur" | "temalar">): Promise<Card[]> {
  const [hepsi, temalar] = await Promise.all([boyamalar(), l.temalar ? getThemes() : []]), t = new Set(temalar.filter((x) => l.temalar!.includes(x.slug)).map((x) => x.id));
  return hepsi.filter((c) => (!l.yas || c.age_groups.includes(l.yas)) && (!l.tur || boyamaBul(c)!.tur === l.tur) && (!l.temalar || t.has(c.theme_id ?? "")));
}

const kacis = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** Sayfanın SVG'si: ekranda gösterim ve tahtada boyama için. `yalniz` verilirse yalnızca çizgi ve işaretler kalır; ad satırı ile renk anahtarı girmez. */
export function boyamaSvg(c: BoyamaCizim, yalniz = false): string {
  const s = boyamaSahnesi(c), h = yalniz ? s.h - (c.kod || (c.kare && !c.kare.model) ? 96 : 58) : s.h;
  const yazi = (e: TextEl) => yaziParcalari(e).map((q) => `<text x="${q.x}" y="${q.y}" font-size="${e.size}" font-weight="${e.bold ? 800 : 400}" fill="${e.color ?? "#2F2E41"}">${kacis(q.s)}</text>`).join("");
  const govde = s.pages[0].els.filter((e) => !yalniz || e.y < h).map((e) => `<g transform="translate(${e.x} ${e.y})">${e.t === "text" ? yazi(e) : elementPaths(e).map((q) => `<path d="${q.d}" fill="${q.fill ?? "none"}"${q.stroke ? ` stroke="${q.stroke}" stroke-width="${q.sw ?? 1}"` : ""}${q.dash ? ` stroke-dasharray="${q.dash}"` : ""} stroke-linecap="round" stroke-linejoin="round" transform="translate(${q.dx ?? 0} ${q.dy ?? 0}) scale(${q.sx} ${q.sy})"/>`).join("")}</g>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s.w}" height="${h}" viewBox="0 0 ${s.w} ${h}" font-family="Nunito, 'Segoe UI', Arial, sans-serif">${govde}</svg>`;
}

const DIPNOT = "minikfikirler.com  •  Sınıf içi kullanım içindir";
function rehber(pdf: Pdf, c: Content, b: ContentBody, maarif: Approved | null) {
  const f = new Flow(pdf, { footer: DIPNOT, olcek: 0.88 }), list = (t: string, a?: string[], num = false) => { if (a?.length) { f.heading(t); f.bullets(a, num); } };
  f.title(`Öğretmen yönergesi: ${c.title}`, [c.age_groups.map((a) => AGES[a] ?? a).join(", "), c.skill_area, c.duration_min && `${c.duration_min} dakika`].filter(Boolean).join("  •  ")); f.text(c.summary, { color: "#55526A" });
  list("Çocuğa söyleyin", b.metin?.split("\n"), true); list("Boyarken konuşalım", b.sorular); list("Uygulama adımları", b.adimlar, true); list("Hedefler", b.hedef); list("Malzeme ve hazırlık", [...(b.materyal ?? []), ...(b.hazirlik ? [b.hazirlik] : [])]); f.section("Öğretmen rehberi", b.rehber); list("Çocuğa göre uyarlayın", [b.kolay && `Kolaylaştırmak için: ${b.kolay}`, b.zor && `Zenginleştirmek için: ${b.zor}`].filter((x): x is string => !!x)); f.section("Masadan kalkınca", b.fiziksel); list("Gözlem önerileri", b.gozlem); list("Güvenlik", b.guvenlik); list("Sergi ve aile", [b.sergi, b.aile && `Veliye: ${b.aile}`].filter((x): x is string => !!x)); list("Değerlendirme soruları", b.degerlendirme);
  maarifPdf(f, maarif, false); f.gap(6); f.text(c.license_note, { size: 8.5, color: "#8A8796" }); f.finish();
}
export type BoyamaBaski = { sb?: boolean; iki?: boolean; dev?: boolean; /** hepsi: sayfa ve yönerge, rehber: yalnızca yönerge */ rehber?: "hepsi" | "yalniz" };
/** Sayfa tek başına basılır: öğretmen onu çoğaltır. Yönerge istenirse eklenir ya da ayrı alınır. */
export async function boyamaPdf(c: Content, b: ContentBody, maarif: Approved | null, o: BoyamaBaski): Promise<Uint8Array | null> {
  const k = boyamaBul(c), cizim = k && (await cizimOku(k.kod)); if (!cizim) return null; const pdf = await Pdf.create(c.title);
  if (o.rehber !== "yalniz") { const s = boyamaSahnesi(cizim, { sb: o.sb, iki: o.iki && !o.dev }); if (o.dev) pdf.poster(s); else pdf.scene(s); }
  if (o.rehber) rehber(pdf, c, b, maarif); return pdf.save();
}

/** Kitabın kapağı: seçilen sayfalardan küçük resimler, başlık ve ad satırı. Kapak da boyanır. */
function kapak(ad: string, l: BoyamaCizim[]): Scene {
  let no = 0; const id = () => `k${++no}`, INK = "#2F2E41", yazi = (y: number, text: string, size: number, o: Partial<TextEl> = {}): TextEl => ({ id: id(), t: "text", x: 40, y, w: 515, h: size * 1.4, text, size, color: INK, align: "center", ...o });
  const boy = ad.length > 26 ? 30 : ad.length > 16 ? 38 : 48, els: Scene["pages"][number]["els"] = [{ id: id(), t: "shape", shape: "dikdortgen", x: 26, y: 26, w: 543, h: 790, r: 26, stroke: INK, sw: 3 }, { id: id(), t: "shape", shape: "dikdortgen", x: 36, y: 36, w: 523, h: 770, r: 20, stroke: INK, sw: 1, dash: 6 }, yazi(74, ad, boy, { bold: true })];
  const g = l.length > 3 ? 2 : 1, n = Math.min(l.length, 4), en = g === 2 ? 225 : 330, yuk = g === 2 ? 235 : n === 1 ? 460 : 470 / n;
  l.slice(0, n).forEach((c, i) => { const s = boyamaSahnesi(c), p = s.pages[0].els.filter((e) => e.t === "path" && (c.kare ? e.stroke === "#55536A" : e.fill === "#000000")), e = p[0]; if (!e || e.t !== "path") return; const k = Math.min(en / e.w, yuk / e.h), w = e.w * k, h = e.h * k, cx = g === 2 ? 178 + (i % 2) * 239 : 297, cy = 180 + yuk / 2 + (g === 2 ? Math.floor(i / 2) : i) * (yuk + 10); els.push({ ...e, id: id(), x: cx - w / 2, y: cy - h / 2, w, h, ...(e.sw ? { sw: e.sw * k } : {}) }); });
  els.push(yazi(716, "Bu kitabı boyayan:", 17), { id: id(), t: "path", x: 147, y: 772, w: 300, h: 1, vw: 300, vh: 1, d: "M0 0H300", stroke: INK, sw: 1 }, yazi(784, "minikfikirler.com", 9, { color: "#7A7788" })); return { w: 595, h: 842, pages: [{ els }] };
}
/** Seçilen sayfalardan tek dosya. Yetki, çağrıdan önce denetlenmiştir. */
export async function boyamaKitabi(ad: string, l: Pick<Content, "cover" | "material_type">[], o: { sb?: boolean; kapak?: boolean }): Promise<Uint8Array | null> {
  const c = (await Promise.all(l.slice(0, KITAP_SINIRI).map(async (x) => { const k = boyamaBul(x); return k ? cizimOku(k.kod) : null; }))).filter((x) => x !== null); if (!c.length) return null;
  const pdf = await Pdf.create(ad); if (o.kapak !== false) pdf.scene(kapak(ad, c)); for (const x of c) pdf.scene(boyamaSahnesi(x, { sb: o.sb })); return pdf.save();
}
export const boyamaEtiketi = (c: Pick<Card, "age_groups" | "cover" | "material_type">) => { const k = boyamaBul(c); return { yas: YAS_ADI[c.age_groups[0]] ?? "3-6 yaş", tur: k ? BOYAMA_TURLERI[k.tur][0] : "Boyama" }; };
