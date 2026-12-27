import { NextResponse } from "next/server";
import { VISUAL_PATH } from "@/lib/activity";
import { db } from "@/server/supabase";
/** Görsel kütüphanesi: erişimi depolama kuralları denetler; onaylı olmayanı yalnızca sahibi ve yönetim ekibi açabilir. */
export async function GET(_: Request, { params }: { params: Promise<{ yol: string[] }> }) {
  const p = (await params).yol.join("/"); if (!VISUAL_PATH.test(p)) return new Response(null, { status: 404 });
  const { data } = await (await db()).storage.from("gorseller").createSignedUrl(p, 600);
  return data ? NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "private, max-age=480" } }) : new Response(null, { status: 404 });
}
