import "server-only";
import type { Content } from "./contents";
import type { GameRow } from "./games";
import type { ContentBody } from "@/content/types";
import { buildSheet, toBlackWhite, type SheetSpec } from "@/scene/sheets";
import type { Surum } from "@/scene/atolye";
import type { Scene } from "@/scene/types";
import { AGES } from "@/lib/utils";
import { ITEM_KINDS, KINDS } from "@/lib/maarif";
import { versionLabel, type Approved } from "./maarif";
import { Flow, Pdf } from "./pdf";
import { sceneImages } from "./pdf-images";

/** Çıktılar + bileşenler; plan ve içerik PDF'lerinde aynı görünür. */
export function outcomesPdf(f: Flow, title: string, list: { code: string; title: string; components: { code: string; title: string; age: string }[] }[], showAge: boolean) {
  if (!list.length) return; f.heading(title);
  for (const o of list) { f.need(30); f.text(`${o.title} (${o.code})`, { bold: true }); f.gap(2); for (const c of o.components) { f.text(`${c.code}) ${c.title}${showAge ? ` (${AGES[c.age] ?? c.age})` : ""}`, { x: 14, size: 10 }); f.gap(1); } f.gap(4); }
}

/** Yalnızca onaylı eşleştirme yazılır. */
export function maarifPdf(f: Flow, maarif: Approved | null, showAge: boolean) {
  if (!maarif) return; outcomesPdf(f, "Maarif Modeli öğrenme çıktıları ve süreç bileşenleri", maarif.outcomes, showAge);
  for (const k of ITEM_KINDS) f.section(KINDS[k], maarif.items.filter((x) => x.kind === k).map((x) => x.name).join(", "));
  f.gap(4); f.text(`Kaynak: ${versionLabel(maarif.version)}. Eşleştirme uzman tarafından onaylandı; Bakanlık onayı anlamına gelmez.`, { size: 8.5, color: "#8A8796" });
}
/** Etkinlik stüdyosu taslağı. İnceleme bitmeden çıktının üzerinde bunun yazması zorunludur; onaysız eşleştirme yazılmaz. */
export async function activityPdf(title: string, meta: string, summary: string, body: ContentBody, scene: Scene | null, note: string, part: "hepsi" | "sayfalar" | "rehber") {
  const pdf = await Pdf.create(title); if (scene && part !== "rehber") pdf.scene(scene, await sceneImages(pdf, scene, (p) => p.startsWith("g/"))); if (part === "sayfalar") return pdf.save();
  const f = new Flow(pdf, { footer: `minikfikirler.com  •  ${note}` }), list = (t: string, a?: string[], num = false) => { if (a?.length) { f.heading(t); f.bullets(a, num); } };
  f.title(`Öğretmen yönergesi: ${title}`, meta); f.text(note, { size: 10, color: "#8A8796" }); f.gap(4); f.text(summary, { color: "#55526A" }); list("Hedefler", body.hedef); f.section("Çalışma düzeni", [body.grup, body.ortam].filter(Boolean).join(", ")); list("Materyaller", body.materyal); list("Güvenlik", body.guvenlik); f.section("Hazırlık", body.hazirlik); list("Uygulama adımları", body.adimlar, true); f.section("Öğretmen rehberi", body.rehber); list("Değerlendirme soruları", body.degerlendirme); list("Gözlem önerileri", body.gozlem); f.section("Kolaylaştırmak için", body.kolay); f.section("Zenginleştirmek için", body.zor); f.section("Bireysel destek", body.bireysel); f.section("Aile katılımı", body.aile);
  f.finish(); return pdf.save();
}
/** Laboratuvar etkinliği: seçilen yaşın sayfası ve o yaşa göre öğretmen yönergesi. */
export async function labPdf(g: GameRow, yas: string, sheet: SheetSpec, bw: boolean, only: boolean, maarif: Approved | null) {
  const pdf = await Pdf.create(g.name), s = buildSheet(sheet, g.name); pdf.scene(bw ? toBlackWhite(s) : s); if (only) return pdf.save();
  const f = new Flow(pdf, { footer: "minikfikirler.com  •  Sınıf içi kullanım içindir" }), k = g.guide, y = k.yaslar?.[yas], list = (t: string, a?: string[], num = false) => { if (a?.length) { f.heading(t); f.bullets(a, num); } };
  f.title(`Öğretmen yönergesi: ${g.name}`, [AGES[yas], g.skill_area, y && `${y.sure} dakika`].filter(Boolean).join("  •  ")); f.text(g.summary, { color: "#55526A" });
  f.section("Etkinliğin amacı", k.amac); if (y) { f.section(`Bu yaşta beklenen düşünme (${AGES[yas]})`, y.dusunme); f.section("Çocuklara yönerge", `“${y.yonerge}”`); }
  list("Gerekli materyaller", k.materyal); f.section("Hazırlık", k.hazirlik); list("Uygulama", k.adimlar, true); list("Birlikte konuşalım", k.sorular); list("Gözlem önerileri", k.gozlem);
  f.section("Kolaylaştırmak için", k.kolay); f.section("Zorlaştırmak için", k.zor); f.section("Fiziksel etkinlikle destekleyin", k.fiziksel); f.section("Günlük yaşamda", k.gunluk);
  maarifPdf(f, maarif, false); f.gap(10); f.text(g.license_note, { size: 8.5, color: "#8A8796" }); f.finish(); return pdf.save();
}
export async function contentPdf(c: Content, body: ContentBody, sheet: SheetSpec | null, bw: boolean, maarif: Approved | null = null, big = false, surum?: Surum) {
  const pdf = await Pdf.create(c.title);
  // Atölye setinin siyah-beyazı, çizgileri korunmuş boyamalı sürümüdür.
  if (sheet?.g === "atolye") { sheet = { ...sheet, surum: surum ?? (bw ? "boyama" : sheet.surum) }; bw = false; }
  if (sheet) { const s = bw ? toBlackWhite(buildSheet(sheet, c.title)) : buildSheet(sheet, c.title); const img = await sceneImages(pdf, s, (p) => p.startsWith("g/"), big ? 2 : 1); if (big) { pdf.poster(s, img); if (s.pages.length > 1) pdf.scene({ ...s, pages: s.pages.slice(1) }, img); return pdf.save(); } pdf.scene(s, img); }
  const f = new Flow(pdf, { footer: `minikfikirler.com  •  Sınıf içi kullanım içindir${c.is_demo ? "  •  Örnek içerik" : ""}` });
  f.title(sheet ? `Öğretmen yönergesi: ${c.title}` : c.title, [c.age_groups.map((a) => AGES[a]).join(", "), c.skill_area, c.duration_min && `${c.duration_min} dakika`].filter(Boolean).join("  •  "));
  if (c.summary) f.text(c.summary, { color: "#55526A" });
  const list = (t: string, a?: string[], num = false) => { if (a?.length) { f.heading(t); f.bullets(a, num); } };
  const story = ["hikaye", "parmak-oyunu", "tekerleme", "bilmece", "aile"].includes(c.material_type);
  if (body.metin) { f.gap(8); f.text(body.metin.replace(/\n/g, story ? "\n\n" : "\n"), { size: story ? 13 : 10.5 }); }
  list("Sohbet soruları", body.sorular); list("Hedefler", body.hedef); if (body.grup || body.ortam) f.section("Çalışma düzeni", [body.grup, body.ortam].filter(Boolean).join(", ")); list("Materyaller", body.materyal); list("Güvenlik", body.guvenlik); f.section("Hazırlık", body.hazirlik); list("Uygulama adımları", body.adimlar, true); f.section("Öğretmen rehberi", body.rehber); list("Gözlem önerileri", body.gozlem); f.section("Kolaylaştırmak için", body.kolay); f.section("Zenginleştirmek için", body.zor); f.section("Bireysel destek", body.bireysel);
  for (const a of body.alanlar ?? []) f.section(`${a.alan}: ${a.baslik}`, a.metin);
  f.section("Fiziksel etkinlikle destekleyin", body.fiziksel); f.section("Uyarlama önerisi", body.uyarlama); f.section("Sergileme önerisi", body.sergi); f.section("Aile katılımı", body.aile); list("Değerlendirme soruları", body.degerlendirme);
  maarifPdf(f, maarif, c.age_groups.length !== 1);
  f.gap(10); f.text(c.license_note, { size: 8.5, color: "#8A8796" }); f.finish();
  return pdf.save();
}
/** Barındırma tek parça yanıtı 4,5 MB ile sınırlar; büyük belgeler parça parça gönderilir. */
const akis = (b: Uint8Array) => { let i = 0; return new ReadableStream<Uint8Array>({ pull(c) { if (i >= b.length) return c.close(); c.enqueue(b.subarray(i, (i += 262_144))); } }); };
export const pdfResponse = (bytes: Uint8Array, name: string, inline: boolean) => new Response((bytes.length > 3_500_000 ? akis(bytes) : bytes) as BodyInit, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${name.replace(/[^a-z0-9-]/g, "")}.pdf"`, "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });
/** Tarayıcıda açılan indirme bağlantılarında JSON yerine anlaşılır sayfa döner. */
export const pdfError = (status: number, title: string, text: string, link: [string, string]) => new Response(`<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><body style="font-family:system-ui;background:#fffbf3;color:#2f2e41;display:grid;place-items:center;min-height:90vh;text-align:center;padding:24px"><div><h1>${title}</h1><p>${text}</p><p><a style="display:inline-block;background:#c4502b;color:#fff;padding:12px 20px;border-radius:12px;font-weight:700;text-decoration:none" href="${link[1]}">${link[0]}</a></p></div></body></html>`, { status, headers: { "Content-Type": "text/html; charset=utf-8" } });
