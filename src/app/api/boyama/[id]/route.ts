import { boyamaBul } from "@/content/boyama";
import { boyamaSvg, cizimOku } from "@/server/boyama";
import { getContentById, getDetails } from "@/server/contents";

/** Boyama sayfasının çizgisi (SVG). Premium sayfayı yalnızca yetkisi olan görür: getDetails RLS ile boş döner. ?yalniz: tahtada boyamak için. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, yok = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } }); if (!/^[0-9a-f-]{36}$/i.test(id)) return yok(404);
  const c = await getContentById(id), k = c && boyamaBul(c); if (!k) return yok(404); if (!(await getDetails(id))) return yok(403);
  const cizim = await cizimOku(k.kod); if (!cizim) return yok(404);
  return new Response(boyamaSvg(cizim, new URL(req.url).searchParams.has("yalniz")), { headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "private, max-age=600", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'", "X-Robots-Tag": "noindex" } });
}
