import sharp from "sharp";
import { KAPAK_EN } from "@/lib/kapak";
import { coverUrl } from "@/server/contents";

/** Herkese açık kapakların küçültülmüş hâli. Kapak dosyasının adı her yüklemede yenilendiğinden yanıt kalıcı olarak ara bellekte tutulur. */
export async function GET(req: Request, { params }: { params: Promise<{ yol: string[] }> }) {
  const yol = (await params).yol.join("/"), g = Number(new URL(req.url).searchParams.get("g")), en = KAPAK_EN.find((e) => e === g) ?? 720;
  if (!/^[\w-]{1,60}\/[\w-]{1,60}\.(png|jpeg|jpg|webp)$/.test(yol)) return new Response(null, { status: 404 });
  const r = await fetch(coverUrl(yol), { cache: "no-store" }).catch(() => null);
  if (!r?.ok) return new Response(null, { status: r && r.status < 500 ? 404 : 502, headers: { "Cache-Control": "no-store" } });
  const b = await sharp(await r.arrayBuffer()).rotate().resize({ width: en, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
  return new Response(new Uint8Array(b), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" } });
}
