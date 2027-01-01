import type { NextRequest } from "next/server";
import { AGES } from "@/lib/utils";
import { sheetProblems } from "@/scene/activity-sheets";
import { activeViewer } from "@/server/auth";
import { activityPdf, pdfError, pdfResponse } from "@/server/content-pdf";
import { pdfIzi } from "@/server/iz";
import { scenePaths } from "@/server/pdf-images";
import { activityBody, activitySheet, contentSlug, evaluate, getActivity } from "@/server/studio";
import { db } from "@/server/supabase";
import { rateLimit } from "@/server/system";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, v = await activeViewer(), q = req.nextUrl.searchParams, back: [string, string] = ["Etkinliğe dön", `/panel/etkinlik-studyosu/${id}`];
  if (!v) return pdfError(401, "Giriş yapmanız gerekiyor", "Etkinliğinizi indirmek için giriş yapın.", ["Giriş yap", "/giris"]);
  const a = await getActivity(id); if (!a) return pdfError(404, "Etkinlik bulunamadı", "Bu etkinlik silinmiş olabilir.", ["Stüdyoya dön", "/panel/etkinlik-studyosu"]);
  if (!(await rateLimit(`pdf:${v.profile.id}`, 60, 3600))) return pdfError(429, "Kısa bir ara verelim", "Bir saatte çok sayıda PDF hazırladınız. Biraz sonra tekrar deneyin.", back);
  const quality = await evaluate({ id, title: a.title, yas: a.age_group, data: a.data, form: a.form }), kritik = quality.sorunlar.find((x) => x.seviye === "kritik");
  if (kritik) return pdfError(409, "PDF şimdilik kapalı", `Önce şu sorunu giderin: ${kritik.mesaj.replace(/[<>&]/g, "")}`, back);
  const part = q.has("sayfalar") ? "sayfalar" : q.has("rehber") ? "rehber" : "hepsi", scene = activitySheet(a.data);
  if (scene && part !== "rehber") { const paths = scenePaths(scene), have = new Set((paths.length ? (await (await db()).from("visual_assets").select("path").in("path", paths)).data ?? [] : []).map((x) => x.path as string)), bad = [...sheetProblems(scene, (p) => have.has(p)), ...quality.sorunlar.filter((x) => x.mesaj.includes("çizim bekleniyor")).map((x) => x.mesaj)]; if (bad.length) return pdfError(409, "Sayfa henüz yazdırılamaz", bad[0].replace(/[<>&]/g, ""), back); }
  if (!scene && part === "sayfalar") return pdfError(404, "Yazdırılabilir sayfa yok", "Bu etkinliğe henüz çalışma sayfası eklenmedi.", back);
  const done = ["onaylandi", "yayinda"].includes(a.status), note = done ? "Sınıf içi kullanım içindir" : "Taslak: uzman incelemesinden geçmedi. Uygulamadan önce kontrol edin.";
  await pdfIzi("Kendi etkinliği");
  return pdfResponse(await activityPdf(a.title, [AGES[a.age_group], a.skill_area, `${a.data.duration} dakika`].filter(Boolean).join("  •  "), a.data.description, activityBody(a.data), scene, note, part), contentSlug(a.title), q.has("ac"));
}
