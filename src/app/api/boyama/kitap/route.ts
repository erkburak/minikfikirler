import type { NextRequest } from "next/server";
import { boyamaBul, KITAP_SINIRI } from "@/content/boyama";
import { slugify } from "@/lib/utils";
import { activeViewer } from "@/server/auth";
import { boyamaKitabi } from "@/server/boyama";
import { pdfError, pdfResponse } from "@/server/content-pdf";
import { pdfIzi } from "@/server/iz";
import type { Content } from "@/server/contents";
import { db, must } from "@/server/supabase";
import { rateLimit } from "@/server/system";

/** Seçilen boyama sayfalarından tek PDF. Üyenin açamadığı sayfa kitaba girmez; girecek hiçbir sayfa yoksa üyelik sayfasına yönlendirilir. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, ids = [...new Set((q.get("s") ?? "").split(","))].filter((x) => /^[0-9a-f-]{36}$/i.test(x)), geri: [string, string] = ["Boyama sayfalarına dön", "/boyama"];
  const v = await activeViewer(); if (!v) return pdfError(401, "Giriş yapmanız gerekiyor", "Boyama kitabı hazırlamak için ücretsiz hesabınızla giriş yapın.", ["Giriş yap", "/giris"]);
  if (!ids.length) return pdfError(400, "Önce sayfa seçin", "Kitaba girecek boyama sayfalarını seçin, sonra yeniden deneyin.", geri);
  if (ids.length > KITAP_SINIRI) return pdfError(400, "Kitap çok kalın oldu", `Bir kitaba en çok ${KITAP_SINIRI} sayfa girer. Birkaç sayfayı çıkarıp yeniden deneyin.`, geri);
  if (!(await rateLimit(`pdf:${v.profile.id}`, 60, 3600))) return pdfError(429, "Kısa bir ara verelim", "Bir saatte çok sayıda PDF indirdiniz. Biraz sonra tekrar deneyin.", geri);
  const s = await db(), [bilgi, yetki] = await Promise.all([s.from("contents").select("id,title,slug,cover,material_type").in("id", ids), s.from("content_details").select("content_id").in("content_id", ids)]);
  const acik = new Set((must(yetki) as { content_id: string }[]).map((x) => x.content_id)), l = (must(bilgi) as Pick<Content, "id" | "title" | "slug" | "cover" | "material_type">[]).filter((c) => boyamaBul(c)), sira = ids.flatMap((i) => l.find((c) => c.id === i && acik.has(i)) ?? []);
  if (!sira.length) return l.length ? pdfError(403, "Bu sayfalar Premium üyelere açık", "Ücretsiz sayfalardan da kitap yapabilirsiniz; Premium üyelikle hepsi açılır.", ["Premium'u incele", "/fiyatlandirma"]) : pdfError(404, "Sayfalar bulunamadı", "Seçtiğiniz sayfalar kaldırılmış olabilir.", geri);
  const ad = (q.get("ad") ?? "").replace(/\s+/g, " ").trim().slice(0, 40) || "Boyama Kitabım", inline = q.has("ac"), b = await boyamaKitabi(ad, sira, { sb: q.has("sb"), kapak: !q.has("kapaksiz") }); if (!b) return pdfError(500, "Kitap hazırlanamadı", "Lütfen biraz sonra tekrar deneyin.", geri);
  if (!inline) { const { error } = await s.from("downloads").insert(sira.map((c) => ({ content_id: c.id, title: c.title }))); if (error) console.error("[indirme kaydı]", error.message); } else await pdfIzi("Boyama kitabı");
  return pdfResponse(b, slugify(ad) || "boyama-kitabi", inline);
}
