import { notFound } from "next/navigation";
import { UserForm } from "@/components/admin";
import { PageHead } from "@/components/ui";
import { requireAdmin, type Profile } from "@/server/auth";
import { db, must } from "@/server/supabase";
import { fmtDate, fmtTL } from "@/lib/utils";
const H = ({ t, l }: { t: string; l: [string, string][] }) => <section className="card p-5"><h2 className="text-xl">{t}</h2>{l.length ? <ul className="mt-2 divide-y divide-line">{l.map(([a, d], i) => <li key={i} className="flex justify-between gap-3 py-2"><span>{a}</span><span className="shrink-0 text-sm text-soft">{fmtDate(d)}</span></li>)}</ul> : <p className="mt-2 text-soft">Kayıt yok.</p>}</section>;
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin(); const { id } = await params; if (!/^[0-9a-f-]{36}$/i.test(id)) notFound(); const s = await db(), [u, sub, pay, dl, au] = await Promise.all([s.from("profiles").select("*").eq("id", id).maybeSingle(), s.from("subscriptions").select("*").eq("user_id", id).maybeSingle(), s.from("payments").select("*").eq("user_id", id).order("created_at", { ascending: false }).limit(30), s.from("downloads").select("*").eq("user_id", id).order("created_at", { ascending: false }).limit(30), s.from("audit_logs").select("*").eq("entity_id", id).order("created_at", { ascending: false }).limit(30)]), p = must(u) as Profile | null; if (!p) notFound();
  return <><PageHead title={p.full_name || "Adsız"} desc={p.email} /><UserForm id={id} role={p.role} status={p.status} end={sub.data?.current_period_end?.slice(0, 10) ?? ""} /><div className="mt-6 grid gap-6 xl:grid-cols-3"><H t="Ödemeler" l={must(pay).map((x) => [`${fmtTL(x.amount_kurus)}, ${({ pending: "bekliyor", paid: "ödendi", failed: "başarısız", refunded: "iade" } as Record<string, string>)[x.status]}`, x.created_at])} /><H t="İndirmeler" l={must(dl).map((x) => [x.title, x.created_at])} /><H t="Hesap değişiklikleri" l={must(au).map((x) => [Object.entries(x.meta as Record<string, { eski: string; yeni: string }>).map(([k, v]) => `${k}: ${v.eski} → ${v.yeni}`).join(", ") || x.action, x.created_at])} /></div></>;
}
