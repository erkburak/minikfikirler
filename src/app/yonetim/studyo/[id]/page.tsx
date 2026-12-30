/* eslint-disable @next/next/no-img-element */
import { notFound } from "next/navigation";
import { StudioEditor } from "@/components/studio";
import { CheckPanel, ReviewPanel } from "@/components/studio-admin";
import { StatusBadge } from "@/components/studio-list";
import { Badge, Crumbs } from "@/components/ui";
import { activityScene } from "@/scene/activity-sheets";
import { SceneView } from "@/scene/SceneView";
import type { Scene } from "@/scene/types";
import { imageKey, visualUrl } from "@/lib/activity";
import { fmtDate } from "@/lib/utils";
import { requireStaff } from "@/server/auth";
import { getContentById } from "@/server/contents";
import { peopleNames } from "@/server/maarif";
import { imageProvider } from "@/server/ai/run";
import { getCheck } from "@/server/second-check";
import { getSettings } from "@/server/system";
import { editorProps, evaluate, getActivity } from "@/server/studio";
import { db, must } from "@/server/supabase";
export const maxDuration = 300;
type Rev = { id: string; revision: number; reviewer_id: string | null; pedagogical_score: number; feedback: string; approval_status: string; created_at: string };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const v = await requireStaff(), a = await getActivity((await params).id); if (!a) notFound(); const [p, c, revs, q, check, img, set, queue, notes] = await Promise.all([editorProps(a), a.content_id ? getContentById(a.content_id) : null, db().then((s) => s.from("expert_reviews").select("*").eq("activity_id", a.id).order("created_at", { ascending: false })).then((r) => must(r) as Rev[]), evaluate({ id: a.id, title: a.title, yas: a.age_group, data: a.data, form: a.form }), getCheck(a.id, a.revision), imageProvider(), getSettings(), db().then((s) => s.from("activities").select("id").eq("status", "incelemede").neq("id", a.id).order("submitted_at").limit(100)).then((r) => must(r) as { id: string }[]), db().then((s) => s.from("visual_assets").select("title,path,ai_check").in("path", Object.values(a.data.images).slice(0, 60))).then((r) => (must(r) as { title: string; path: string; ai_check: { sorun?: string } | null }[]).filter((x) => x.ai_check?.sorun))]), names = await peopleNames([a.user_id, ...revs.map((r) => r.reviewer_id)]), reviewer = ["admin", "uzman"].includes(v.profile.role), scene = a.data.scene as Scene | undefined, sheets = activityScene(a.data);
  const cover = a.data.images[imageKey(a.data.cover.subject)], pages = (scene || sheets || cover) && <section className="mb-6"><h2 className="mb-3 text-xl">Kapak ve yayımlanacak sayfalar</h2><div className="flex gap-4 overflow-x-auto" tabIndex={0} aria-label="Sayfa ön izlemeleri">{cover && <img src={visualUrl(cover)} alt="Kapak" className="h-96 w-auto shrink-0 rounded border border-line bg-white object-contain" />}{[sheets, scene].flatMap((s, k) => (s ? s.pages.map((_, i) => <SceneView key={`${k}-${i}`} scene={s} page={i} imageUrl={visualUrl} title={`Sayfa ${i + 1}`} className="h-96 w-auto shrink-0 rounded border border-line" />) : []))}</div></section>;
  return <><Crumbs items={[["Yönetim", "/yonetim"], ["İçerik Stüdyosu", "/yonetim/studyo"], [a.title]]} /><div className="mb-2 flex flex-wrap items-center gap-3"><h1 className="text-3xl">{a.title}</h1><StatusBadge s={a.status} />{a.origin === "ai" && <Badge tone="lila">Yapay zekâ destekli</Badge>}{!a.staff_made && <Badge>Öğretmen önerisi</Badge>}</div><p className="mb-6 text-soft">Hazırlayan: {names[a.user_id] ?? "Bilinmiyor"}, {fmtDate(a.created_at)}. Sürüm {a.revision}.{queue.length > 0 && ` Onay bekleyen ${queue.length} etkinlik daha var.`}</p>
    {pages}
    {notes.length > 0 && <div className="mb-6 rounded-xl bg-gunes-l p-4"><p className="font-extrabold">Şu çizimlere göz atın</p><ul className="mt-2 flex flex-wrap gap-4">{notes.map((x) => <li key={x.path} className="flex max-w-xs items-center gap-2 text-sm"><img src={visualUrl(x.path)} alt={x.title} className="h-20 w-20 rounded-lg border border-line bg-white object-contain" /><span><b>{x.title}:</b> {x.ai_check!.sorun}</span></li>)}</ul></div>}
    <StudioEditor key={a.id} {...p} price={(img?.price ?? 0) * set.ai_limitler.kur} quality={q} admin canDelete={!a.content_id && (a.user_id === v.profile.id || v.profile.role === "admin")}>
      {reviewer && <CheckPanel id={a.id} check={check} dirtyHint={a.revision > 1} fixable={a.origin === "ai" && !["yayinda", "onaylandi", "arsiv"].includes(a.status)} />}
      {reviewer && <ReviewPanel key={`${a.revision}-${a.status}`} id={a.id} revision={a.revision} status={a.status} live={c?.status === "yayinda"} slug={c?.slug ?? null} premium={c?.is_premium ?? false} hasMapping={a.data.maarif.outcomes.length > 0} critical={q.kritik + q.eksik > 0} next={queue[0]?.id ?? null} kapak={!cover ? "yok" : c && !c.cover_path ? "bekliyor" : "var"} />}
      {revs.length > 0 && <section className="card p-5"><h2 className="text-xl">İnceleme geçmişi</h2><ul className="mt-2 divide-y divide-line text-sm">{revs.map((r) => <li key={r.id} className="py-2"><b>{{ onaylandi: "Onaylandı", duzeltme: "Düzeltme istendi", reddedildi: "Reddedildi" }[r.approval_status]}</b>, sürüm {r.revision}, {names[r.reviewer_id ?? ""] ?? "uzman"}, {fmtDate(r.created_at)}{r.feedback && <span className="block text-soft">{r.feedback}</span>}</li>)}</ul></section>}
    </StudioEditor></>;
}
