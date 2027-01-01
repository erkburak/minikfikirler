import type { SarkiZamani } from "@/games/sarki-zaman";
import { RENKLER } from "@/games/varlik";
import { ART, artPaths } from "@/scene/art";
import { boya, cizgile, golgele } from "@/server/oyun-cizim";
import { KOVA } from "@/server/oyun-varlik";
import { anon, db } from "@/server/supabase";
import { getViewer } from "@/server/auth";
/** Oyun çizimi ve sesi. Yayındaki hâl herkese açıktır ve ara bellekte tutulur; yayında çizim yoksa elle çizilmiş yedeği döner.
 *  /cizim/<anahtar>?g=1 (gölge) &c=1 (boyama çizgisi) &r=<renk> &y=<yedek çizim>  ·  /ses/<anahtar>  ·  /sarki/<anahtar> (?zaman: hecelerin anları)  ·  /taslak/<kayıt no> (yalnızca yönetim) */
const UZUN = "public, max-age=600, s-maxage=600, stale-while-revalidate=2592000", KISA = "public, max-age=60, s-maxage=60", RENK = new Set([...RENKLER].map((c) => c.slice(1).toLowerCase()));
const yok = (cache = KISA) => new Response(null, { status: 404, headers: { "Cache-Control": cache } });
const ver = (b: Uint8Array, tip: string, cache = UZUN) => new Response(new Uint8Array(b), { headers: { "Content-Type": tip, "Cache-Control": cache, "Content-Length": String(b.byteLength) } });
export async function GET(req: Request, { params }: { params: Promise<{ tur: string; ad: string }> }) {
  const { tur, ad } = await params, q = new URL(req.url).searchParams; if (!/^[a-z0-9_-]{1,80}$/.test(ad)) return yok();
  if (tur === "taslak") {
    if (!/^[0-9a-f-]{36}$/.test(ad) || !(await getViewer())?.staff) return yok("no-store"); const s = await db(), { data } = await s.from("game_assets").select("path").eq("id", ad).maybeSingle(), d = data && (await s.storage.from(KOVA).download(data.path)).data;
    return d ? ver(new Uint8Array(await d.arrayBuffer()), data.path.endsWith("mp3") ? "audio/mpeg" : "image/webp", "private, max-age=3600") : yok("no-store");
  }
  if (tur === "sarki") {
    const s = anon(), { data, error } = await s.from("game_assets").select("id,path,zaman").eq("kind", "sarki").eq("key", ad).eq("status", "yayinda").maybeSingle(); if (error) console.error("[şarkı]", error.message); if (!data) return yok();
    if (q.has("zaman")) { const z = data.zaman as SarkiZamani; return Response.json({ id: data.id, anlar: z.anlar, son: z.son, sira: z.sira }, { headers: { "Cache-Control": KISA } }); }
    const d = (await s.storage.from(KOVA).download(data.path)).data; return d ? ver(new Uint8Array(await d.arrayBuffer()), "audio/mpeg") : yok();
  }
  if (tur !== "cizim" && tur !== "ses") return yok();
  const s = anon(), { data, error } = await s.from("game_assets").select("path").eq("kind", tur).eq("key", ad).eq("status", "yayinda").maybeSingle(); if (error) console.error("[oyun varlığı]", error.message);
  const d = data ? (await s.storage.from(KOVA).download(data.path)).data : null, bytes = d ? new Uint8Array(await d.arrayBuffer()) : null; if (tur === "ses") return bytes ? ver(bytes, "audio/mpeg") : yok();
  const golge = q.get("g") === "1", cizgi = q.get("c") === "1", renk = q.get("r"); if (renk && !RENK.has(renk)) return yok();
  if (bytes) return ver(golge ? await golgele(bytes) : cizgi ? await cizgile(bytes) : renk ? await boya(bytes, renk) : bytes, "image/webp");
  const y = Object.hasOwn(ART, ad) ? ad : q.get("y"); if (!y || !Object.hasOwn(ART, y)) return yok();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400">${artPaths(y, golge ? "golge" : cizgi ? "boyama" : "renkli", renk ? `#${renk}` : undefined).map((p) => `<path d="${p.d}" fill="${p.f ?? "none"}"${p.s ? ` stroke="${p.s}" stroke-width="${p.w ?? 1}"` : ""} stroke-linecap="round" stroke-linejoin="round"/>`).join("")}</svg>`;
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": KISA, "X-Yedek": "1" } });
}
