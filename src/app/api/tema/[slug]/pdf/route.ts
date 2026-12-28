import type { NextRequest } from "next/server";
import { temaSayfasi } from "@/scene/tema-seti";
import { activeViewer } from "@/server/auth";
import { pdfError, pdfResponse } from "@/server/content-pdf";
import { getThemes } from "@/server/contents";
import { db } from "@/server/supabase";
import { rateLimit } from "@/server/system";
import { temaPdf } from "@/server/tema";
export const maxDuration = 60;

/** ?sayfa=boyama tek sayfayı, sayfa verilmezse temanın bütün setini (Premium) verir. ?sb siyah-beyaz, ?ac tarayıcıda açar. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, q = req.nextUrl.searchParams, t = (await getThemes()).find((x) => x.slug === slug && x.is_published), back: [string, string] = t ? ["Temaya dön", `/temalar/${t.slug}`] : ["Temalara dön", "/temalar"];
  if (!t) return pdfError(404, "Tema bulunamadı", "Bu tema kaldırılmış olabilir.", back);
  const v = await activeViewer(); if (!v) return pdfError(401, "Giriş yapmanız gerekiyor", "Sayfaları indirmek için ücretsiz hesabınızla giriş yapın.", ["Giriş yap", "/giris"]);
  const k = q.get("sayfa"), p = k ? temaSayfasi(k) : null; if (k && !p) return pdfError(404, "Sayfa bulunamadı", "Bu sayfa kaldırılmış olabilir.", back);
  if (!v.premium && !p?.acik) return pdfError(403, p ? "Bu sayfa Premium üyelere açık" : "Bütün set Premium üyelere açık", "Her temada üç sayfa ücretsizdir. Premium üyelikle temanın bütün sayfalarını indirebilirsiniz.", ["Premium'u incele", "/fiyatlandirma"]);
  if (!(await rateLimit(`pdf:${v.profile.id}`, 60, 3600)) || (!p && !(await rateLimit(`temaset:${v.profile.id}`, 12, 3600)))) return pdfError(429, "Kısa bir ara verelim", "Bir saatte çok sayıda PDF indirdiniz. Biraz sonra tekrar deneyin.", back);
  const sb = q.has("sb") && p?.grup === "masa" && t.stil !== "renk", bytes = await temaPdf(t, p ?? null, sb); // renge dayanan sayfa hep renkli basılır
  const { error } = await (await db()).from("downloads").insert({ content_id: null, title: `${t.name} teması: ${p ? p.ad : "bütün sayfalar"}`.slice(0, 160) }); if (error) console.error("[indirme kaydı]", error.message);
  return pdfResponse(bytes, `${t.slug}${p ? `-${p.k}` : "-tema-seti"}${sb ? "-siyah-beyaz" : ""}`, q.has("ac"));
}
