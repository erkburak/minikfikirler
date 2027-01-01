import Link from "@/components/link";
import { notFound } from "next/navigation";
import { CarryButton, MappingEditor } from "@/components/maarif-admin";
import { Empty, PageHead } from "@/components/ui";
import { gameAdmin } from "@/games/href";
import { getGame } from "@/server/games";
import { AGES, fmtDate } from "@/lib/utils";
import { requireStaff } from "@/server/auth";
import { getContentById, getThemes } from "@/server/contents";
import { getVersions, mappingProps, versionLabel } from "@/server/maarif";
export default async function Page({ params, searchParams }: { params: Promise<{ tur: string; ref: string }>; searchParams: Promise<{ surum?: string }> }) {
  const me = await requireStaff(), { tur, ref } = await params, id = /^[0-9a-f-]{36}$/i.test(ref); let name = "", sum = "", href = "", ages: string[] = [];
  if (tur === "icerik" && id) { const c = await getContentById(ref); if (c) [name, sum, href, ages] = [c.title, c.summary, `/yonetim/icerikler/${ref}`, c.age_groups]; }
  else if (tur === "tema" && id) { const t = (await getThemes()).find((x) => x.id === ref); if (t) [name, sum, href] = [`${t.name} teması`, t.summary, `/temalar/${t.slug}`]; }
  else if (tur === "oyun") { const g = await getGame(ref); if (g) [name, sum, href, ages] = [g.name, g.summary, gameAdmin(g), g.age_groups]; }
  if (!name) notFound(); const kind = tur as "icerik" | "tema" | "oyun", [m, vs] = await Promise.all([mappingProps(kind, ref, (await searchParams).surum), getVersions()]);
  return <div className="max-w-4xl"><PageHead title={name} desc={sum}><Link href={href} className="btn btn-2">{kind !== "tema" ? "İçeriği düzenle" : "Sayfayı aç"}</Link></PageHead>{ages.length > 0 && <p className="mb-4 font-bold">{ages.map((a) => AGES[a] ?? a).join(", ")}</p>}
    {m ? <><MappingEditor key={m.key} kind={kind} target={ref} ages={ages} data={m.data} state={m.state} reviewer={["admin", "uzman"].includes(me.profile.role)} />
      {m.others.length > 0 && <section className="card mt-6 p-5"><h2 className="text-xl">Diğer sürümlerdeki eşleştirmeler</h2><ul className="mt-2 divide-y divide-line">{m.others.map((s) => { const v = vs.find((x) => x.id === s.curriculum_version_id); return <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5"><Link className="font-bold text-deniz hover:underline" href={`?surum=${s.curriculum_version_id}`}>{v ? versionLabel(v) : "Eski sürüm"}<span className="block text-sm font-normal text-soft">{fmtDate(s.mapped_at)}</span></Link>{!m.state && m.data.version.status === "aktif" && <CarryButton sets={[s.id]}>Bu sürüme taşı</CarryButton>}</li>; })}</ul></section>}</> : <Empty title="Önce program sürümü ekleyin" desc="Eşleştirme bir program sürümüne göre yapılır."><Link href="/yonetim/maarif" className="btn btn-1">Program sürümleri</Link></Empty>}</div>;
}
