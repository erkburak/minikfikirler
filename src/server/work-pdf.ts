import "server-only";
import { DOCUMENTS, type DocData } from "@/content/documents";
import { ALANLAR, ayHaftalari, CENTERS, DAILY, DAYS, haftaAraligi, isAlan, itemKind, itemParts, PLAN_NAMES, readPlan, type PlanItem, type PlanRow } from "@/lib/plans";
import { storySchema } from "@/lib/stories";
import { AGES, addDays, fmtDate } from "@/lib/utils";
import { designSchemas, designScene, type DesignKind } from "@/scene/schema";
import { toBlackWhite } from "@/scene/sheets";
import { isA4, type Scene } from "@/scene/types";
import type { Profile } from "./auth";
import { outcomesPdf } from "./content-pdf";
import { resolvePlanRef, versionLabel, type PlanRef } from "./maarif";
import { Flow, Pdf } from "./pdf";
import { loadImage, sceneImages } from "./pdf-images";

/** Günlük planın etkinlikleri alan başlıklarıyla, ardından o gün açılacak oyunlar ve yazdırılacak sayfalar */
function etkinlikler(f: Flow, l: PlanItem[]) {
  for (const x of l.filter((x) => itemKind(x) === "etkinlik" || itemKind(x) === "soru")) { const [b, g] = itemParts(x.text); f.heading(isAlan(x.alan) ? `${ALANLAR[x.alan][0]} etkinliği` : "Etkinlik"); if (g) f.text(b, { bold: true }); f.text(g || b); }
  const liste = (k: "oyun" | "sayfa") => l.filter((x) => itemKind(x) === k).map((x) => `• ${x.text}`).join("\n"); f.section("Akıllı tahta oyunu", liste("oyun")); f.section("Yazdırılacak sayfalar", liste("sayfa"));
}
/** Haftalık tablonun bir gün hücresi: sohbet sorusu, etkinlikler, sonra kısa sayfa ve oyun listesi */
const haftaHucresi = (l: PlanItem[]) => { const sec = (k: string) => l.filter((x) => itemKind(x) === k && x.text), ad = (k: string) => sec(k).map((x) => itemParts(x.text)[0]).join(", "); return [...sec("soru").map((x) => `Sohbet: ${x.text}`), ...sec("etkinlik").map((x) => { const [b, g] = itemParts(x.text); return `• ${b}${g ? (/[?!.]$/.test(b) ? " " : ": ") + g : ""}`; }), [ad("sayfa") && `Yazdırılacak: ${ad("sayfa")}`, ad("oyun") && `Tahta oyunu: ${ad("oyun")}`].filter(Boolean).join("\n")].filter(Boolean).join("\n\n"); };

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function workPdf(kind: string, row: any, profile: Profile, opt: { bw?: boolean; big?: boolean } = {}): Promise<Uint8Array> {
  const pdf = await Pdf.create(row.title), info = profile.show_info_on_pdf ? [profile.full_name, profile.school_name].filter(Boolean).join("  •  ") : "";
  if (kind === "tasarim") {
    const full = designScene(row.kind, designSchemas[row.kind as DesignKind].parse(row.data), row.title), scene: Scene = opt.bw ? toBlackWhite(full) : full;
    const img = await sceneImages(pdf, scene, (p) => p.startsWith("g/") || p.startsWith(profile.id + "/"), opt.big ? 2 : 1);
    if (opt.big && isA4(scene)) { pdf.poster(scene, img); if (scene.pages.length > 1) pdf.scene({ ...scene, pages: scene.pages.slice(1) }, img); } else pdf.scene(scene, img);
    return pdf.save();
  }
  const logo = profile.show_info_on_pdf && profile.logo_path ? await loadImage(pdf, profile.logo_path) : undefined;
  if (kind === "hikaye") {
    const d = storySchema.parse(row.data);
    d.sayfalar.forEach((s, i) => {
      const page: Scene = { w: 595, h: 842, pages: [{ bg: "#FFFDF8", els: [{ id: "a", t: "art", art: s.art, x: 172, y: i ? 80 : 150, w: 250, h: 250 }, ...(i ? [] : [{ id: "t", t: "text" as const, text: row.title, x: 50, y: 60, w: 495, h: 40, size: 28, bold: true, align: "center" as const }]), { id: "m", t: "text", text: s.metin, x: 70, y: i ? 370 : 440, w: 455, h: 300, size: s.metin.length > 700 ? 12 : s.metin.length > 380 ? 15 : 19 }, { id: "n", t: "text", text: String(i + 1), x: 50, y: 795, w: 495, h: 12, size: 10, align: "center", color: "#8A8796" }] }] };
      pdf.scene(page);
    });
    if (row.is_ai) { const f = new Flow(pdf, { footer: "Yapay zekâ desteğiyle hazırlanmıştır; uzman incelemesinden geçmemiştir." }); f.title("Bu hikâye hakkında"); f.text("Metin yapay zekâ desteğiyle hazırlandı. Çocuklara okumadan önce gözden geçirin."); f.finish(); }
    return pdf.save();
  }
  const week = kind === "plan" && row.type === "haftalik", f = new Flow(pdf, { footer: `${info ? info + "  •  " : ""}minikfikirler.com`, landscape: week });
  if (kind === "evrak") {
    const t = DOCUMENTS.find((x) => x.slug === row.template); if (!t) throw new Error("Şablon bulunamadı"); const d = row.data as DocData;
    f.title(row.title, info, logo);
    for (const a of t.alanlar) {
      const val = d[a.k];
      if (a.tip === "tablo") { f.heading(a.ad); f.table(a.sutun!, Array.isArray(val) ? val : [], a.sutun!.map((s, i) => (i === 0 ? 3 : /^(Not|Açıklama|Ne gösteriyor\?)$/.test(s) ? 2 : 1))); }
      else if (a.tip === "uzun") { f.heading(a.ad); if (typeof val === "string" && val.trim()) f.text(val); else f.lines(4); }
      else { f.need(24); f.text(`${a.ad}: ${typeof val === "string" && val ? (a.tip === "tarih" ? fmtDate(val) : val) : "................................................"}`, { size: 11 }); f.gap(5); }
    }
    f.gap(12); f.text("Örnek ve yardımcı şablondur; resmî MEB belgesi değildir.", { size: 8.5, color: "#8A8796" }); f.finish(); return pdf.save();
  }
  const p = row as PlanRow, age = p.age_group ? AGES[p.age_group] : "";
  const date = p.type === "haftalik" ? `${fmtDate(p.plan_date, { day: "numeric", month: "long" })} – ${fmtDate(addDays(p.plan_date, 4))}` : p.type === "aylik" ? fmtDate(p.plan_date, { month: "long", year: "numeric" }) : fmtDate(p.plan_date, { day: "numeric", month: "long", year: "numeric", weekday: "long" });
  f.title(p.title, [PLAN_NAMES[p.type], date, age, info].filter(Boolean).join("  •  "), logo);
  const outcomes = async (ref: PlanRef) => { const r = await resolvePlanRef(ref, p.age_group); if (r) { outcomesPdf(f, "Öğrenme çıktıları ve süreç bileşenleri", r.list, !p.age_group); f.text(`Kaynak: ${versionLabel(r.version)}`, { size: 8.5, color: "#8A8796" }); } };
  if (p.type === "gunluk") { const d = readPlan("gunluk", p.data); for (const [k, n] of DAILY) { if (k === "ciktilar") await outcomes(d.maarif); if (k === "turkce") etkinlikler(f, d.etkinlikler); f.section(n, d[k]); } }
  if (p.type === "haftalik") { const d = readPlan("haftalik", p.data); f.section("Haftanın konusu", d.konu); await outcomes(d.maarif); f.gap(6); f.table(DAYS.map((g, i) => `${g} ${fmtDate(addDays(p.plan_date, i), { day: "numeric", month: "short" })}`), [d.gunler.map((g) => haftaHucresi(g))], undefined, 230); f.section("Notlar", d.notlar); }
  if (p.type === "aylik") {
    const d = readPlan("aylik", p.data), pzt = ayHaftalari(p.plan_date), [y, m] = p.plan_date.split("-").map(Number), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), off = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
    f.section("Aylık temalar", d.temalar); f.section("Aylık hedefler", d.hedefler); f.section("Belirli gün ve haftalar", d.ozelGunler);
    if (d.haftalar.some((h) => h.konu || h.notlar)) { f.heading("Haftalık konu dağılımı"); f.table(["Hafta", "Konu", "Notlar"], d.haftalar.flatMap((h, i) => (h.konu || h.notlar ? [[`${i + 1}. hafta${pzt[i] ? "\n" + haftaAraligi(pzt[i]) : ""}`, h.konu, h.notlar]] : [])), [1.6, 2.5, 4]); }
    f.heading("Etkinlik takvimi"); const cells = Array.from({ length: Math.ceil((off + n) / 7) * 7 }, (_, i) => { const g = i - off + 1; return g > 0 && g <= n ? `${g}${d.gunler[g] ? "\n" + d.gunler[g] : ""}` : ""; });
    f.table(["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"], Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7)), undefined, 48);
  }
  if (p.type === "merkez") { const d = readPlan("merkez", p.data); f.section("Amaç", d.amac); f.gap(6); f.table(["Merkez", "Etkinlik", "Materyaller"], CENTERS.flatMap(([k, n]) => { const c = d.merkezler[k]; return c?.etkinlik || c?.materyal ? [[n, c.etkinlik, c.materyal]] : []; }), [1.3, 3, 2.2]); }
  f.finish(); return pdf.save();
}
