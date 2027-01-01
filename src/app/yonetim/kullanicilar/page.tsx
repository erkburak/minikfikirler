import Link from "@/components/link";
import { PremiumVer } from "@/components/premium-ver";
import { Badge, PageHead } from "@/components/ui";
import { once } from "@/lib/hareket";
import { requireAdmin, type Profile, type Subscription } from "@/server/auth";
import { db, must } from "@/server/supabase";
import { fmtDate } from "@/lib/utils";

const ROL: Record<string, string> = { admin: "Yönetici", editor: "Editör", uzman: "Uzman" };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; sayfa?: string }> }) {
  await requireAdmin(); const p = await searchParams, n = Math.max(1, Math.floor(Number(p.sayfa)) || 1), s = await db(), term = (p.q ?? "").replace(/[%_,()*\\]/g, "").trim().slice(0, 80); let q = s.from("profiles").select("*", { count: "exact" }).order("created_at", { ascending: false }).order("id").range((n - 1) * 50, n * 50 - 1); if (term) q = q.ilike(term.includes("@") ? "email" : "full_name", `%${term}%`);
  const r = await q, rows = must(r) as (Profile & { created_at: string })[], ids = rows.map((x) => x.id), [subs, son] = rows.length ? await Promise.all([s.from("subscriptions").select("*").in("user_id", ids).then((x) => must(x) as Subscription[]), s.rpc("usage_last_seen", { p_ids: ids }).then((x) => must(x) as { user_id: string; at: string | null }[])]) : [[], []], now = new Date(), sayfa = (k: number) => `?q=${encodeURIComponent(p.q ?? "")}&sayfa=${k}`;
  return <><PageHead title="Kullanıcılar" desc={`${r.count ?? 0} kayıt. Premium üyeliği buradan verebilir, uzatabilir veya sonlandırabilirsiniz.`} /><form className="mb-4 flex gap-2"><input name="q" defaultValue={p.q} className="input max-w-sm" placeholder="Ad veya e-posta" aria-label="Kullanıcı ara" /><button className="btn btn-2">Ara</button></form>
    {rows.length ? <ul className="card divide-y divide-line">{rows.map((u) => {
      const sb = subs.find((x) => x.user_id === u.id), prem = !!sb && sb.status !== "expired" && new Date(sb.current_period_end) > now, g = son.find((x) => x.user_id === u.id)?.at, ekip = u.role !== "teacher";
      return <li key={u.id} className="grid gap-x-5 gap-y-2 px-4 py-3.5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1.1fr)_minmax(0,1fr)_9.5rem] lg:items-center">
        <div className="min-w-0"><p className="flex flex-wrap items-center gap-2"><Link href={`/yonetim/kullanicilar/${u.id}`} className="font-extrabold hover:text-nar">{u.full_name || "Adsız"}</Link>{ekip && <Badge tone="lila">{ROL[u.role] ?? u.role}</Badge>}{u.status !== "active" && <Badge tone="nar">Askıda</Badge>}</p><p className="truncate text-sm text-soft">{u.email}</p></div>
        <div>{ekip ? <span className="text-sm text-soft">Ekip hesabı, her şey açık</span> : prem ? <><Badge tone="yaprak">Premium</Badge><span className="mt-0.5 block text-sm text-soft">{fmtDate(sb.current_period_end)} tarihine kadar</span></> : <><span>Ücretsiz</span>{sb && <span className="block text-sm text-soft">Premium {fmtDate(sb.current_period_end)} tarihinde bitti</span>}</>}</div>
        <div className="text-sm"><p>{g ? <>Son görülme: <b title={fmtDate(g, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}>{once(g, now) ?? fmtDate(g)}</b></> : "Henüz giriş yapmadı"}</p><p className="text-soft">Kayıt: {fmtDate(u.created_at)}</p></div>
        <div className="lg:text-right">{!ekip && <PremiumVer id={u.id} ad={u.full_name || u.email} bitis={prem ? sb.current_period_end : undefined} />}</div></li>; })}</ul> : <p className="card p-6 text-soft">Aramanıza uyan kullanıcı yok.</p>}
    <nav className="mt-4 flex gap-2" aria-label="Sayfalar">{n > 1 && <Link className="btn btn-2 btn-s" href={sayfa(n - 1)}>Önceki</Link>}{n * 50 < (r.count ?? 0) && <Link className="btn btn-2 btn-s" href={sayfa(n + 1)}>Sonraki</Link>}</nav></>;
}
