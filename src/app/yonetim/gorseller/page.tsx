import Link from "@/components/link";
import { AssetGrid, LibraryDraw } from "@/components/draw-admin";
import { AssetUpload, SOURCE_TYPES, SourceButton, type Asset, type Source } from "@/components/studio-admin";
import { Badge, PageHead } from "@/components/ui";
import { cx, fold } from "@/lib/utils";
import { imageProvider } from "@/server/ai/run";
import { requireStaff } from "@/server/auth";
import { getSettings } from "@/server/system";
import { db, must } from "@/server/supabase";
export const maxDuration = 300;
const ST: [string, string][] = [["bekliyor", "Onay bekleyen"], ["onaylandi", "Kütüphane"], ["reddedildi", "Reddedilen"]];
export default async function Page({ searchParams }: { searchParams: Promise<{ durum?: string; q?: string }> }) {
  const v = await requireStaff(), admin = v.profile.role === "admin", sp = await searchParams, st = ST.some(([k]) => k === sp.durum) ? sp.durum! : "bekliyor", s = await db(); let q = s.from("visual_assets").select("path,title,tags,style,status,source_id,attribution,model,ai_check").eq("status", st); if (sp.q) q = q.ilike("search_text", `%${fold(sp.q.slice(0, 80)).replace(/[%_]/g, "")}%`);
  const [rows, src, img, set, have] = await Promise.all([q.order("created_at", { ascending: false }).limit(120).then((r) => must(r) as Asset[]), s.from("content_sources").select("*").order("name").then((r) => must(r) as Source[]), imageProvider(), getSettings(), s.from("visual_assets").select("title").eq("style", "cizgi").neq("status", "reddedildi").limit(1000).then((r) => (must(r) as { title: string }[]).map((x) => x.title))]), names = src.map((x) => [x.id, x.name] as [string, string]);
  return <><PageHead title="Görsel kütüphanesi" desc="Etkinliklerde ve yazdırılabilir sayfalarda kullanılan çizimler. Yalnızca ticari kullanım ve dağıtım hakkı kayıtlı kaynaklar kütüphaneye girebilir." />{admin && (img ? <LibraryDraw price={img.price} kur={set.ai_limitler.kur} have={have} /> : <p className="card mb-6 p-5">Toplu çizim için <Link className="font-extrabold text-nar underline" href="/yonetim/ai">çizim modelini</Link> seçin.</p>)}
    <nav aria-label="Görsel durumu" className="my-6 flex flex-wrap gap-2">{ST.map(([k, l]) => <Link key={k} href={`?durum=${k}`} aria-current={st === k ? "page" : undefined} className={cx("rounded-lg border px-3.5 py-2 font-extrabold", st === k ? "border-nar bg-nar text-white" : "border-line bg-card")}>{l}</Link>)}<form className="ml-auto flex gap-2"><input type="hidden" name="durum" value={st} /><input type="search" name="q" defaultValue={sp.q} aria-label="Görsel ara" placeholder="Görsel ara" className="input !w-48" /><button className="btn btn-2">Ara</button></form></nav>
    {rows.length ? <AssetGrid key={st} rows={rows} sources={names} pending={st === "bekliyor"} /> : <p className="card p-6 text-soft">Bu bölümde görsel yok.</p>}
    <details className="mt-8"><summary className="cursor-pointer text-lg font-extrabold">Bilgisayarınızdan görsel yükleyin</summary><div className="mt-3"><AssetUpload sources={names} /></div></details>
    <section className="card mt-8 p-5"><div className="flex items-center justify-between"><h2 className="text-xl">Kaynaklar ve lisanslar</h2><SourceButton /></div><ul className="mt-3 divide-y divide-line">{src.map((x) => <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><span><b>{x.name}</b><span className="block text-sm text-soft">{[SOURCE_TYPES[x.source_type], x.license_type, x.license_evidence].filter(Boolean).join(" · ")}</span></span><span className="flex items-center gap-2">{x.commercial_use && x.redistribution ? <Badge tone="yaprak">Kullanılabilir</Badge> : <Badge tone="gunes">Hak eksik</Badge>}<SourceButton s={x} /></span></li>)}</ul></section></>;
}
