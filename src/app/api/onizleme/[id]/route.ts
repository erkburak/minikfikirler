import sharp from "sharp";
import { db, service } from "@/server/supabase";
import { buildSheet, type SheetSpec } from "@/scene/sheets";
import { elementPaths } from "@/scene/draw";

const ONBELLEK = "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800";
/** Düşük çözünürlüklü, metinsiz kapak görseli. Premium materyalin baskı kalitesindeki hâlini açığa çıkarmaz. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 404 });
  const s = service() ?? (await db()), { data: pub } = await s.from("contents").select("id,cover").eq("id", id).eq("status", "yayinda").maybeSingle();
  const { data } = pub ? await s.from("content_details").select("sheet").eq("content_id", id).maybeSingle() : { data: null };
  if (!data?.sheet) return new Response(null, { status: 404 });
  const sc = buildSheet(data.sheet as SheetSpec, " "), p = sc.pages[0];
  const safe = (c?: string) => (c && /^#[0-9a-f]{3,6}$/i.test(c) ? c : "none");
  const body = p.els.map((e) => e.t === "text" ? (e.size > 12 && e.text.trim() ? `<rect x="${e.align === "center" ? e.x + e.w * 0.3 : e.x}" y="${e.y + e.size * 0.3}" width="${e.w * (e.align === "center" ? 0.4 : 0.8)}" height="${e.size * 0.5}" rx="${e.size * 0.25}" fill="#DAD5E0"/>` : "") : `<g transform="translate(${e.x} ${e.y})">${elementPaths(e).map((q) => `<path d="${q.d.replace(/[^MLHVCSQTAZmlhvcsqtaz0-9., -]/g, "")}" fill="${safe(q.fill)}" stroke="${safe(q.stroke)}" stroke-width="${q.sw ?? 1}" ${q.dash ? `stroke-dasharray="${q.dash}"` : ""} stroke-linecap="round" stroke-linejoin="round" transform="translate(${q.dx ?? 0} ${q.dy ?? 0}) scale(${q.sx} ${q.sy})"/>`).join("")}</g>`).join("");
  // ?paylas=1: WhatsApp, Facebook ve arama sonuçları için 1200×630, renkli zemin üzerinde sayfa.
  const paylas = new URL(req.url).searchParams.has("paylas"), zemin = safe((pub?.cover as { color?: string } | null)?.color);
  if (paylas) {
    const h = 550, w = Math.min(1080, Math.round((h * sc.w) / sc.h)), x = Math.round(600 - w / 2);
    const og = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="${zemin === "none" ? "#FDE9C9" : zemin}"/><rect x="${x + 6}" y="48" width="${w}" height="${h}" rx="10" fill="#2B2438" opacity="0.14"/><svg x="${x}" y="40" width="${w}" height="${h}" viewBox="0 0 ${sc.w} ${sc.h}" preserveAspectRatio="none"><rect width="100%" height="100%" fill="${safe(p.bg ?? "#ffffff")}"/>${body}</svg></svg>`)).jpeg({ quality: 82 }).toBuffer();
    return new Response(new Uint8Array(og), { headers: { "Content-Type": "image/jpeg", "Cache-Control": ONBELLEK } });
  }
  const img = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="420" viewBox="0 0 ${sc.w} ${sc.h}"><rect width="100%" height="100%" fill="${safe(p.bg ?? "#ffffff")}"/>${body}</svg>`)).webp({ quality: 72 }).toBuffer();
  return new Response(new Uint8Array(img), { headers: { "Content-Type": "image/webp", "Cache-Control": ONBELLEK } });
}
