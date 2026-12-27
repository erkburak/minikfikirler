import { notFound } from "next/navigation";
import { ContentForm } from "@/components/admin";
import { PageHead } from "@/components/ui";
import { requireStaff } from "@/server/auth";
import { MappingEditor } from "@/components/maarif-admin";
import { getCategories, getContentById, getDetails, getThemes } from "@/server/contents";
import { mappingProps } from "@/server/maarif";
import { db } from "@/server/supabase";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const v = await requireStaff(), { id } = await params, isNew = id === "yeni"; if (!isNew && !/^[0-9a-f-]{36}$/i.test(id)) notFound(); const s = await db();
  const [cats, themes, c, d, files, mm, designs] = await Promise.all([getCategories(), getThemes(), isNew ? null : getContentById(id), isNew ? null : getDetails(id), isNew ? null : s.from("content_files").select("kind,file_name").eq("content_id", id), isNew ? null : mappingProps("icerik", id), s.from("user_designs").select("id,title,kind").order("updated_at", { ascending: false }).limit(50)]); if (!isNew && !c) notFound();
  const top = cats.filter((x) => !x.parent_id), opts = top.flatMap((t) => [[t.id, t.name], ...cats.filter((x) => x.parent_id === t.id).map((x) => [x.id, `${t.name} › ${x.name}`])]) as [string, string][];
  return <><PageHead title={c?.title ?? "Yeni içerik"} /><ContentForm key={c?.id ?? "yeni"} slugLive={c?.slug} cats={opts} themes={themes.map((t) => [t.id, t.name])} files={files?.data ?? []} cover={!!c?.cover_path} designs={designs.data ?? []}
    init={{ id: c?.id ?? null, title: c?.title ?? "", slug: c?.slug ?? "", summary: c?.summary ?? "", category_id: c?.category_id ?? opts[0]?.[0] ?? "", theme_id: c?.theme_id ?? null, theme_section: c?.theme_section ?? "", skill_area: (c?.skill_area as "Fen") ?? null, material_type: c?.material_type ?? "etkinlik", special_day: c?.special_day ?? "", age_groups: c?.age_groups ?? [], tags: c?.tags ?? [], duration_min: c?.duration_min ?? null, is_premium: c?.is_premium ?? true, is_featured: c?.is_featured ?? false, is_demo: c?.is_demo ?? false, has_pdf: c?.has_pdf ?? true, status: c?.status ?? "taslak", art: c?.cover.art ?? "kitap", color: c?.cover.color ?? "#FDE9C9", prepared_by: c?.prepared_by ?? v.profile.full_name, reviewed_by: c?.reviewed_by ?? "", license_note: c?.license_note ?? "", seo_title: c?.seo_title ?? "", seo_description: c?.seo_description ?? "", body: d?.body ?? {}, sheet: d?.sheet ? JSON.stringify(d.sheet) : ""}} />{mm && c ? <div className="mt-6 max-w-4xl"><MappingEditor key={mm.key} kind="icerik" target={c.id} ages={c.age_groups} data={mm.data} state={mm.state} reviewer={["admin", "uzman"].includes(v.profile.role)} /></div> : isNew && <p className="mt-6 max-w-4xl rounded-xl bg-deniz-l p-4">İçeriği kaydettikten sonra Maarif Modeli eşleştirmesini bu sayfada yapabilirsiniz.</p>}</>;
}
