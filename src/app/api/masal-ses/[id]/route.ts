import { MASAL_KOVA } from "@/server/masal";
import { db } from "@/server/supabase";
/** Masal sesi. Satırı ve dosyayı kişinin kendi yetkisi okur (RLS): Premium masalın sesi üye olmayana, bekleyen kayıt yönetim dışına verilmez. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, yok = () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } }); if (!/^[0-9a-f-]{36}$/.test(id)) return yok();
  const s = await db(), { data } = await s.from("tale_audio").select("path").eq("id", id).maybeSingle(), d = data && (await s.storage.from(MASAL_KOVA).download(data.path)).data; if (!d) return yok();
  const b = new Uint8Array(await d.arrayBuffer()); return new Response(b, { headers: { "Content-Type": "audio/mpeg", "Content-Length": String(b.byteLength), "Accept-Ranges": "none", "Cache-Control": "private, max-age=86400" } });
}
