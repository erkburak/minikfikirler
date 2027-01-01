import Link from "@/components/link";
import { Empty, PageHead } from "@/components/ui";
import { db, must } from "@/server/supabase";
import { requireUser } from "@/server/auth";
import { fmtDate } from "@/lib/utils";
export const metadata = { title: "İndirme geçmişim" };
export default async function Page() { const v = await requireUser(), rows = must(await (await db()).from("downloads").select("id,content_id,title,created_at").eq("user_id", v.profile.id).order("created_at", { ascending: false }).limit(200)) as { id: number; content_id: string | null; title: string; created_at: string }[]; return <div className="wrap max-w-4xl py-8"><PageHead title="İndirme geçmişim" />{rows.length ? <ul className="card divide-y divide-line">{rows.map((r) => <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3"><span><b>{r.title}</b><span className="block text-sm text-soft">{fmtDate(r.created_at, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span></span>{r.content_id && <a className="btn btn-2 btn-s" href={`/api/icerik/${r.content_id}/pdf`}>Yeniden indir</a>}</li>)}</ul> : <Empty minik="kitap" title="Henüz indirme yok" desc="İndirdiğiniz içerikler burada listelenir."><Link href="/etkinlikler" className="btn btn-1">Etkinliklere göz at</Link></Empty>}</div>; }
