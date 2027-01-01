import type { NextRequest } from "next/server";
import { elleDolan } from "@/content/evrak";
import { activeViewer } from "@/server/auth";
import { pdfError, pdfResponse } from "@/server/content-pdf";
import { sinifBilgisi, yeniEvrak } from "@/server/evrak";
import { evrakPdf } from "@/server/evrak-pdf";
import { pdfIzi } from "@/server/iz";
import { rateLimit } from "@/server/system";
export const maxDuration = 60;
/** Ailenin elle dolduracağı formlar kaydedilmeden, okul ve sınıf adı yazılı olarak basılır. ?cocuklar: her çocuğun adıyla ayrı kopya (Premium). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, q = req.nextUrl.searchParams, v = await activeViewer();
  if (!v) return pdfError(401, "Giriş yapmanız gerekiyor", "Formu okulunuzun ve sınıfınızın adıyla yazdırmak için ücretsiz üye olun.", ["Giriş yap", `/giris?sonraki=${encodeURIComponent("/panel/evraklar")}`]);
  const y = await yeniEvrak(v, slug); if (!y || !elleDolan(y.e)) return new Response("Bulunamadı", { status: 404 });
  if (q.has("cocuklar") && !v.premium) return pdfError(403, "Bütün sınıfa yazdırma Premium üyelere açık", "Formu ücretsiz olarak tek kopya yazdırıp çoğaltabilirsiniz. Her çocuğun adıyla ayrı kopya Premium üyelikle gelir.", ["Premium’u incele", "/panel/uyelik"]);
  if (!(await rateLimit(`pdf:${v.profile.id}`, 60, 3600))) return pdfError(429, "Kısa bir ara verelim", "Bir saatte çok sayıda PDF hazırladınız. Biraz sonra tekrar deneyin.", ["Evraklarıma dön", "/panel/evraklar"]);
  const { cocuklar } = (await sinifBilgisi(v)).bilgi; if (q.has("cocuklar") && (!cocuklar.length || !y.e.coklu)) return pdfError(400, "Sınıf listeniz boş", "Çocukların adlarını sınıf bilgilerinize bir kez yazın; form her biri için ayrı hazırlansın.", ["Evraklarıma dön", "/panel/evraklar"]);
  await pdfIzi(y.e.ad);
  return pdfResponse(await evrakPdf(y.e, y.e.ad, y.veri, { premium: v.premium, cocuklar: q.has("cocuklar") ? cocuklar : undefined }), slug, q.has("ac"));
}
