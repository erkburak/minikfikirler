import Link from "next/link";
import { CreateButton, RowActions } from "@/components/work";
import { ArtSvg, PageHead } from "@/components/ui";
import { DOCUMENTS } from "@/content/documents";
import { createDocument } from "@/server/actions/work";
import { db, must } from "@/server/supabase";
import { fmtDate } from "@/lib/utils";
export const metadata = { title: "Öğretmen Evrakları" };
export default async function Page() {
  const rows = must(await (await db()).from("teacher_documents").select("id,template,title,updated_at").order("updated_at", { ascending: false }).limit(100)) as { id: string; template: string; title: string; updated_at: string }[];
  return <div className="wrap py-8"><PageHead title="Öğretmen evrakları" desc="Şablonu açın, bilgilerinizi girin, PDF alın. Bunlar resmî MEB belgesi değil, düzenlenebilir örneklerdir." />
    {rows.length > 0 && <><h2 className="mb-3 text-2xl">Evraklarım</h2><ul className="card mb-10 divide-y divide-line">{rows.map((r) => <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5"><Link href={`/panel/evraklar/${r.id}`} className="min-w-52 flex-1 font-extrabold hover:text-nar">{r.title}<span className="block text-sm font-normal text-soft">{fmtDate(r.updated_at)}</span></Link><RowActions table="teacher_documents" id={r.id} title={r.title} href={`/panel/evraklar/${r.id}`} /></li>)}</ul></>}
    <h2 className="mb-3 text-2xl">Şablonlar</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{DOCUMENTS.map((d) => <CreateButton key={d.slug} action={createDocument.bind(null, d.slug)} base="/panel/evraklar" className="card flex items-center gap-4 p-4 text-left transition hover:shadow-lift disabled:opacity-60"><ArtSvg art={d.art} className="h-12 w-12 shrink-0" /><span><span className="block font-extrabold">{d.ad}</span><span className="text-sm text-soft">{d.ozet}</span></span></CreateButton>)}</div></div>;
}
