import { NextResponse, type NextRequest } from "next/server";
import { activeViewer } from "@/server/auth";
import { getContentById, getDetails } from "@/server/contents";
import { contentPdf, pdfError, pdfResponse } from "@/server/content-pdf";
import { pdfIzi } from "@/server/iz";
import { approvedFor } from "@/server/maarif";
import { masalPdf } from "@/server/masal-pdf";
import { db } from "@/server/supabase";
import { rateLimit } from "@/server/system";
import { BOYAMA_TURU } from "@/content/boyama";
import { surumOku } from "@/scene/atolye";
import { boyamaPdf } from "@/server/boyama";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Bulunamadı", { status: 404 });
  const v = await activeViewer();
  if (!v) return pdfError(401, "Giriş yapmanız gerekiyor", "PDF indirmek için ücretsiz hesabınızla giriş yapın.", ["Giriş yap", "/giris"]);
  if (!(await rateLimit(`pdf:${v.profile.id}`, 60, 3600))) return pdfError(429, "Kısa bir ara verelim", "Bir saatte çok sayıda PDF indirdiniz. Biraz sonra tekrar deneyin.", ["Etkinliklere dön", "/etkinlikler"]);
  const c = await getContentById(id);
  if (!c || !c.has_pdf) return pdfError(404, "PDF bulunamadı", "Bu içerik kaldırılmış olabilir.", ["Etkinliklere dön", "/etkinlikler"]);
  const d = await getDetails(id); // RLS: yetki yoksa null
  if (!d) return pdfError(403, "Bu içerik Premium üyelere açık", "Premium üyelikle tüm materyalleri indirebilirsiniz.", ["Premium'u incele", "/fiyatlandirma"]);
  const s = await db(), bw = req.nextUrl.searchParams.has("sb"), inline = req.nextUrl.searchParams.has("ac"), big = req.nextUrl.searchParams.has("buyuk") && !!d.sheet && c.material_type === "pano", surum = d.sheet?.g === "atolye" && req.nextUrl.searchParams.has("surum") ? surumOku(req.nextUrl.searchParams.get("surum")) : undefined;
  if (!inline) { const { error } = await s.from("downloads").insert({ content_id: id, title: c.title }); if (error) console.error("[indirme kaydı]", error.message); } else await pdfIzi(c.title);
  const { data: files } = await s.from("content_files").select("kind,path,file_name").eq("content_id", id);
  const file = files?.find((x) => x.kind === (bw ? "pdf-sb" : "pdf"));
  if (file && !big) {
    const { data, error } = await s.storage.from("icerik-dosyalari").createSignedUrl(file.path, 60, inline ? undefined : { download: file.file_name });
    if (error) { console.error("[signed url]", error.message); return pdfError(500, "Dosya açılamadı", "Lütfen biraz sonra tekrar deneyin.", ["Geri dön", `/icerik/${c.slug}`]); }
    return NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "no-store" } });
  }
  const uygun = await approvedFor("icerik", id, c.age_groups.length === 1 ? c.age_groups[0] : undefined);
  if (c.material_type === BOYAMA_TURU) {
    const q = req.nextUrl.searchParams, r = q.get("rehber"), o = { sb: bw, iki: q.has("iki"), dev: q.has("buyuk"), rehber: r === "yalniz" ? ("yalniz" as const) : r === null ? undefined : ("hepsi" as const) }, b = await boyamaPdf(c, d.body, uygun, o);
    if (!b) return pdfError(404, "Boyama sayfası bulunamadı", "Bu sayfanın çizimi kaldırılmış olabilir.", ["Boyama sayfalarına dön", "/boyama"]);
    return pdfResponse(b, c.slug + (r === "yalniz" ? "-yonerge" : o.dev ? "-buyuk-boy" : o.iki ? "-iki-sayfa" : "") + (bw ? "-siyah-beyaz" : ""), inline);
  }
  if (d.body.masal) return pdfResponse(await masalPdf(c, d.body.masal, d.body, bw, uygun), c.slug + (bw ? "-siyah-beyaz" : ""), inline);
  return pdfResponse(await contentPdf(c, d.body, d.sheet, bw, uygun, big, surum), c.slug + (surum ? `-${surum}` : "") + (big ? "-buyuk-boy" : "") + (bw ? "-siyah-beyaz" : ""), inline);
}
