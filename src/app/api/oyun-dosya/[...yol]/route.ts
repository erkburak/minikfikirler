import { NextResponse } from "next/server";
import { activeViewer } from "@/server/auth";
import { db } from "@/server/supabase";
const U = "[0-9a-f-]{36}", OK = new RegExp(`^(yayin/)?(${U})/${U}\\.(png|jpg|mp3|wav|ogg|m4a)$`);
/** Oyun görseli veya sesi. Öğretmen dosyası yalnızca sahibine, katalog dosyası oyunu açabilene; son söz storage RLS'inde. */
export async function GET(_: Request, { params }: { params: Promise<{ yol: string[] }> }) {
  const p = (await params).yol.join("/"), m = p.match(OK), no = () => new Response(null, { status: 404 }); if (!m || (!m[1] && (await activeViewer())?.profile.id !== m[2])) return no();
  const { data } = await (await db()).storage.from("oyun-dosyalari").createSignedUrl(p, 3600); return data ? NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "private, max-age=3000" } }) : no();
}
