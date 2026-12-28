import { notFound } from "next/navigation";
import { StudioEditor } from "@/components/studio";
import { CheckPanel, ReviewPanel } from "@/components/studio-admin";
import { StatusBadge } from "@/components/studio-list";
import { Badge, Crumbs } from "@/components/ui";
import { activityScene } from "@/scene/activity-sheets";
import { SceneView } from "@/scene/SceneView";
import type { Scene } from "@/scene/types";
import { visualUrl } from "@/lib/activity";
import { fmtDate } from "@/lib/utils";
import { requireStaff } from "@/server/auth";
import { getContentById } from "@/server/contents";
import { peopleNames } from "@/server/maarif";
import { imageProvider } from "@/server/ai/run";
import { getCheck } from "@/server/second-check";
import { getSettings } from "@/server/system";
import { editorProps, evaluate, getActivity } from "@/server/studio";
import { db, must } from "@/server/supabase";
export const maxDuration = 180;
type Rev = { id: string; revision: number; reviewer_id: string | null; pedagogical_score: number; feedback: string; approval_status: string; created_at: string };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const v = await requireStaff(), a = await getActivity((await params).id); if (!a) notFound(); const [p, c, revs, q, check, img, set] = await Promise.all([editorProps(a), a.content_id ? getContentById(a.content_id) : null, db().then((s) => s.from("expert_reviews").select("*").eq("activity_id", a.id).order("created_at", { ascending: false })).then((r) => must(r) as Rev[]), evaluate({ id: a.id, title: a.title, yas: a.age_group, data: a.data, form: a.form }), getCheck(a.id, a.revision), imageProvider(), getSettings()]), names = await peopleNames([a.user_id, ...revs.map((r) => r.reviewer_id)]), reviewer = ["admin", "uzman"].includes(v.profile.role), scene = a.data.scene as Scene | undefined, sheets = activityScene(a.data);
  return <><Crumbs items={[["Yönetim", "/yonetim"], ["İçerik Stüdyosu", "/yonetim/studyo"], [a.title]]} /><div className="mb-2 flex flex-wrap items-center gap-3"><h1 className="text-3xl">{a.title}</h1><StatusBadge s={a.status} />{a.origin === "ai" && <Badge tone="lila">Yapay zekâ destekli</Badge>}{!a.staff_made && <Badge>Öğretmen önerisi</Badge>}</div><p className="mb-6 text-soft">Hazırlayan: {names[a.user_id] ?? "Bilinmiyor"}, {fmtDate(a.created_at)}. Sürüm {a.revision}.</p>
    <StudioEditor key={a.id} {...p} price={(img?.price ?? 0) * set.ai_limitler.kur} quality={q} admin canDelete={!a.content_id && (a.user_id === v.profile.id || v.profile.role === "admin")}>
      {reviewer && <CheckPanel id={a.id} check={check} dirtyHint={a.revision > 1} />}
      {reviewer && <ReviewPanel key={`${a.revision}-${a.status}`} id={a.id} revision={a.revision} status={a.status} live={c?.status === "yayinda"} slug={c?.slug ?? null} premium={c?.is_premium ?? false} hasMapping={a.data.maarif.outcomes.length > 0} critical={q.kritik + q.eksik > 0} />}
      {revs.length > 0 && <section className="card p-5"><h2 className="text-xl">İnceleme geçmişi</h2><ul className="mt-2 divide-y divide-line text-sm">{revs.map((r) => <li key={r.id} className="py-2"><b>{{ onaylandi: "Onaylandı", duzeltme: "Düzeltme istendi", reddedildi: "Reddedildi" }[r.approval_status]}</b>, sürüm {r.revision}, {names[r.reviewer_id ?? ""] ?? "uzman"}, {fmtDate(r.created_at)}{r.feedback && <span className="block text-soft">{r.feedback}</span>}</li>)}</ul></section>}
    </StudioEditor>
    {(scene || sheets) && <section className="mt-8"><h2 className="mb-3 text-xl">Yayımlanacak sayfalar</h2><div className="flex gap-4 overflow-x-auto" tabIndex={0} aria-label="Sayfa ön izlemeleri">{[sheets, scene].flatMap((s, k) => (s ? s.pages.map((_, i) => <SceneView key={`${k}-${i}`} scene={s} page={i} imageUrl={visualUrl} title={`Sayfa ${i + 1}`} className="h-96 w-auto shrink-0 rounded border border-line" />) : []))}</div></section>}</>;
}
