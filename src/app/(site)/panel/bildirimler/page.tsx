import Link from "next/link";
import { Empty, PageHead } from "@/components/ui";
import { MarkRead } from "@/components/profile";
import { db, must } from "@/server/supabase";
import { cx, fmtDate, safeNext } from "@/lib/utils";
export const metadata = { title: "Bildirimler" };
export default async function Page() { const rows = must(await (await db()).from("notifications").select("*").order("created_at", { ascending: false }).limit(60)) as { id: number; title: string; body: string; link: string | null; read_at: string | null; created_at: string }[]; return <div className="wrap max-w-3xl py-8"><PageHead title="Bildirimler">{rows.some((r) => !r.read_at) && <MarkRead />}</PageHead>{rows.length ? <ul className="card divide-y divide-line">{rows.map((r) => <li key={r.id} className={cx("px-5 py-4", !r.read_at && "bg-gunes-l/50")}><b>{r.link ? <Link className="hover:text-nar" href={safeNext(r.link)}>{r.title}</Link> : r.title}</b><p className="text-soft">{r.body}</p><p className="mt-1 text-sm text-soft">{fmtDate(r.created_at)}</p></li>)}</ul> : <Empty art="zil" title="Yeni bildirim yok" desc="Üyelik ve içerik duyuruları burada görünür." />}</div>; }
