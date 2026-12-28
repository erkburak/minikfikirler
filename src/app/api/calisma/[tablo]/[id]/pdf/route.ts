import type { NextRequest } from "next/server";
import { activeViewer } from "@/server/auth";
import { pdfError, pdfResponse } from "@/server/content-pdf";
import { db } from "@/server/supabase";
import { rateLimit } from "@/server/system";
import { workPdf } from "@/server/work-pdf";
import { slugify } from "@/lib/utils";
export const maxDuration = 60;
const T: Record<string, string> = { plan: "plans", tasarim: "user_designs", evrak: "teacher_documents", hikaye: "user_stories" };
export async function GET(req: NextRequest, { params }: { params: Promise<{ tablo: string; id: string }> }) {
  const { tablo, id } = await params, q = req.nextUrl.searchParams, v = await activeViewer();
  if (!v) return pdfError(401, "Giriş yapmanız gerekiyor", "Çalışmanızı indirmek için giriş yapın.", ["Giriş yap", "/giris"]);
  if (!Object.hasOwn(T, tablo) || !/^[0-9a-f-]{36}$/i.test(id)) return new Response("Bulunamadı", { status: 404 });
  if (!(await rateLimit(`pdf:${v.profile.id}`, 60, 3600))) return pdfError(429, "Kısa bir ara verelim", "Bir saatte çok sayıda PDF hazırladınız. Biraz sonra tekrar deneyin.", ["Panelime dön", "/panel"]);
  const { data } = await (await db()).from(T[tablo]).select("*").eq("id", id).maybeSingle();
  if (!data) return pdfError(404, "Çalışma bulunamadı", "Bu çalışma silinmiş olabilir.", ["Panelime dön", "/panel"]);
  if (q.has("buyuk") && !v.premium) return pdfError(403, "Büyük boy pano Premium üyelere açık", "Tasarımınızı A4 olarak ücretsiz indirebilirsiniz. Dört sayfaya bölünen büyük boy çıktı Premium üyelikle açılır.", ["Premium’u incele", "/panel/uyelik"]);
  return pdfResponse(await workPdf(tablo, data, v.profile, { bw: q.has("sb"), big: q.has("buyuk") }), slugify(data.title) || tablo, q.has("ac"));
}
