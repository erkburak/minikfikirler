import { NextResponse } from "next/server";
import { activeViewer } from "@/server/auth";
import { db } from "@/server/supabase";
/** Öğretmenin kendi yüklediği görsel: kısa süreli imzalı adrese yönlendirir. */
export async function GET(_: Request, { params }: { params: Promise<{ yol: string[] }> }) {
  const v = await activeViewer(), p = (await params).yol; if (!v || p.length !== 2 || p[0] !== v.profile.id) return new Response(null, { status: 404 });
  const { data } = await (await db()).storage.from("ogretmen-dosyalari").createSignedUrl(p.join("/"), 300);
  return data ? NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "private, max-age=240" } }) : new Response(null, { status: 404 });
}
