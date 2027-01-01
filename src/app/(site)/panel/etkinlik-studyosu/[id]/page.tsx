import Link from "@/components/link";
import { notFound } from "next/navigation";
import { StudioEditor } from "@/components/studio";
import { StatusBadge } from "@/components/studio-list";
import { Badge, Crumbs } from "@/components/ui";
import { requireUser } from "@/server/auth";
import { getContentById } from "@/server/contents";
import { editorProps, getActivity } from "@/server/studio";
export const metadata = { title: "Etkinlik düzenle" };
export const maxDuration = 180;
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const v = await requireUser(), a = await getActivity((await params).id); if (!a || a.user_id !== v.profile.id) notFound(); const [p, c] = await Promise.all([editorProps(a), a.content_id ? getContentById(a.content_id) : null]);
  return <div className="wrap py-8"><Crumbs items={[["Panelim", "/panel"], ["Etkinlik Stüdyosu", "/panel/etkinlik-studyosu?bolum=etkinliklerim"], [a.title]]} /><div className="mb-6 flex flex-wrap items-center gap-3"><h1 className="text-3xl">{a.title}</h1><StatusBadge s={a.status} />{a.origin === "ai" && <Badge tone="lila">Yapay zekâ destekli</Badge>}{c?.status === "yayinda" && <Link className="font-extrabold text-nar hover:underline" href={`/okul-oncesi-etkinlikleri/${c.slug}`}>Yayındaki hâlini gör</Link>}</div>
    {c?.status === "yayinda" && a.status !== "yayinda" && <p className="mb-5 rounded-xl bg-deniz-l p-4">Değişiklikleriniz uzman onayından geçene kadar sitede önceki hâli görünmeye devam eder.</p>}
    <StudioEditor key={a.id} {...p} canDelete={!a.content_id} /></div>;
}
