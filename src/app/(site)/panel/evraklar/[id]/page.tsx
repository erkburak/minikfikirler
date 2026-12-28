import { notFound } from "next/navigation";
import { EvrakDuzenleyici } from "@/components/evrak/duzenleyici";
import { evrakBul, yukselt, type EvrakVeri } from "@/content/evrak";
import { requireUser } from "@/server/auth";
import { mufredatGetir, mufredatIster, sinifBilgisi } from "@/server/evrak";
import { db, must } from "@/server/supabase";
export const metadata = { title: "Evrak" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const v = await requireUser("/panel/evraklar"), { id } = await params; if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const r = must(await (await db()).from("teacher_documents").select("id,template,title,data,updated_at").eq("id", id).maybeSingle()) as { id: string; template: string; title: string; data: EvrakVeri; updated_at: string } | null, e = evrakBul(r?.template); if (!r || !e) notFound();
  const data = yukselt(e, r.data), { bilgi, kayitli } = await sinifBilgisi(v), mufredat = mufredatIster(e) ? await mufredatGetir(typeof data._yas === "string" ? data._yas : bilgi.yas) : null;
  return <EvrakDuzenleyici key={r.id} row={{ id: r.id, title: r.title, data, updated_at: r.updated_at }} e={e} bilgi={bilgi} kayitli={kayitli} mufredat={mufredat} premium={v.premium} />;
}
