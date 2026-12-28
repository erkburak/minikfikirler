import type { NextRequest } from "next/server";
import { LAB_BASE, gameHref } from "@/games/href";
import { SAYFA_NO } from "@/games/lab";
import { activeViewer } from "@/server/auth";
import { labPdf, pdfError, pdfResponse } from "@/server/content-pdf";
import { everyGame, labPage, sayfaAcik } from "@/server/games";
import { approvedFor } from "@/server/maarif";
import { renkGerek } from "@/scene/sheets";
import { db } from "@/server/supabase";
import { rateLimit } from "@/server/system";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, q = req.nextUrl.searchParams, back: [string, string] = ["Etkinliklere dön", LAB_BASE];
  const v = await activeViewer(); if (!v) return pdfError(401, "Giriş yapmanız gerekiyor", "PDF indirmek için ücretsiz hesabınızla giriş yapın.", ["Giriş yap", "/giris"]);
  if (!(await rateLimit(`pdf:${v.profile.id}`, 60, 3600))) return pdfError(429, "Kısa bir ara verelim", "Bir saatte çok sayıda PDF indirdiniz. Biraz sonra tekrar deneyin.", back);
  const g = (await everyGame()).find((x) => x.id === id && x.module === "laboratuvar"), yas = q.get("yas") ?? ""; if (!g || !g.age_groups.includes(yas)) return pdfError(404, "Sayfa bulunamadı", "Bu etkinlik kaldırılmış olabilir.", back);
  const notes = q.has("gozlem"), no = Math.min(SAYFA_NO, Math.max(1, Math.floor(Number(q.get("sayfa"))) || 1)); if (!notes && !sayfaAcik(g, no, v.premium)) return pdfError(403, "Bu sayfa Premium üyelere açık", "İlk örnek sayfa ücretsizdir. Premium üyelikle diğer örnekleri de indirebilirsiniz.", ["Premium'u incele", "/fiyatlandirma"]);
  const page = await labPage(g, yas, no, v.premium); if (!page && !notes) return pdfError(404, "Sayfa henüz hazır değil", "Bu yaş için çalışma sayfası hazırlanmadı.", ["Etkinliğe dön", gameHref(g)]);
  const bw = q.has("sb") && !(page && !notes && renkGerek(page.sheet)); // renge dayanan sayfa hep renkli basılır
  const bytes = await labPdf(g, yas, notes ? { g: "gozlem", bakalim: (g.guide.gozlem ?? []).slice(0, 6) } : page!.sheet, bw, notes, notes ? null : await approvedFor("oyun", g.slug, yas));
  const { error } = await (await db()).from("downloads").insert({ content_id: null, title: `${g.name}${notes ? ", gözlem notu" : ""} (${yas} ay)`.slice(0, 160) }); if (error) console.error("[indirme kaydı]", error.message);
  return pdfResponse(bytes, `${g.slug}-${yas}${notes ? "-gozlem" : page!.own ? "" : `-${no}`}${bw ? "-siyah-beyaz" : ""}`, q.has("ac"));
}
