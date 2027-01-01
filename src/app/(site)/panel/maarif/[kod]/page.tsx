import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { AiIdeas } from "@/components/ai-tools";
import { Grid } from "@/components/content";
import { outcomeHref, VersionNote } from "@/components/maarif";
import { ArtSvg } from "@/components/art-svg";
import { CreateButton } from "@/components/work";
import { gameHref } from "@/games/href";
import { everyGame } from "@/server/games";
import { PRINTABLE } from "@/content/types";
import { NO_APPROVED, pdfPage } from "@/lib/maarif";
import { AGES, cx } from "@/lib/utils";
import { createPlanFrom } from "@/server/actions/work";
import { aiReady } from "@/server/ai/run";
import { requireUser } from "@/server/auth";
import { favoriteIds, getThemes, listContents } from "@/server/contents";
import { activeVersion, findTargets, getComponents, getOutcomes } from "@/server/maarif";
type P = { params: Promise<{ kod: string }>; searchParams: Promise<{ yas?: string }> };
export const metadata: Metadata = { title: "Öğrenme çıktısı" };
export default async function Page({ params, searchParams }: P) {
  const me = await requireUser("/panel/maarif"), kod = decodeURIComponent((await params).kod), v = await activeVersion(); if (!v) notFound(); const { domains, outcomes } = await getOutcomes(v.id), o = outcomes.find((x) => x.code.replace(".", "-") === kod); if (!o) notFound();
  const q = (await searchParams).yas, yas = q && o.ages.includes(q) ? q : me.profile.default_age_group && o.ages.includes(me.profile.default_age_group) ? me.profile.default_age_group : o.ages.at(-1) ?? "", d = domains.find((x) => x.id === o.domain_id)!, title = o.titles[yas] ?? o.title;
  const [comps, t, favs, themes, ai] = await Promise.all([getComponents(v.id, [o.id]), findTargets([o.id], null, []), favoriteIds(), getThemes(), me.premium ? aiReady() : false]), items = t.contents.length ? (await listContents({ ids: t.contents.slice(0, 150), limit: 48 })).items : [], mine = comps.filter((c) => c.age === yas), games = (await everyGame()).filter((g) => g.status === "yayinda" && t.games.includes(g.slug)), th = themes.filter((x) => t.themes.includes(x.id)), acts = items.filter((c) => !PRINTABLE.includes(c.material_type) && c.material_type !== "tema-paketi"), mats = items.filter((c) => PRINTABLE.includes(c.material_type)), packs = items.filter((c) => c.material_type === "tema-paketi"), none = !items.length && !games.length && !th.length;
  return <div className="wrap max-w-5xl py-8"><Link href={`/panel/maarif?alan=${encodeURIComponent(d.area)}${yas ? `&yas=${yas}` : ""}`} className="font-bold text-nar hover:underline">{d.area}, {d.name}</Link><h1 className="mt-2 text-3xl">{title}</h1><p className="mt-1 text-sm text-soft">Öğrenme çıktısı {o.code}</p>
    {o.ages.length > 0 && <nav aria-label="Yaş grubu" className="mt-4 flex flex-wrap gap-2">{o.ages.map((a) => <Link key={a} href={outcomeHref(o.code, a)} scroll={false} aria-current={a === yas ? "page" : undefined} className={cx("rounded-lg border px-3.5 py-2 font-extrabold", a === yas ? "border-nar bg-nar text-white" : "border-line bg-card hover:text-nar")}>{AGES[a] ?? a}</Link>)}</nav>}
    {o.description && <p className="mt-5">{o.description}</p>}{v.document_url && o.explanation_page && <p className="mt-4"><a className="font-bold text-deniz hover:underline" href={pdfPage(v.document_url, o.explanation_page)} target="_blank" rel="noopener noreferrer">Programdaki açıklamayı oku (sayfa {o.explanation_page})</a></p>}
    {mine.length > 0 && <section className="card mt-6 p-5"><h2 className="text-xl">Çocuklar bu süreçte neler yapar?</h2><p className="text-sm text-soft">Süreç bileşenleri, {AGES[yas] ?? yas}</p><ul className="mt-3 space-y-2">{mine.map((c) => <li key={c.id} className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-deniz-l text-sm font-extrabold text-deniz">{c.code}</span><span className="pt-0.5">{c.title}</span></li>)}</ul></section>}
    <div className="mt-6 flex flex-wrap gap-2"><CreateButton action={createPlanFrom.bind(null, { type: "gunluk", title: title.slice(0, 160), age: yas, data: { maarif: { surum: v.id, ciktilar: [o.id], bilesenler: [] } } })} base="/panel/planla" className="btn btn-1">Bu çıktıyla günlük plan hazırla</CreateButton></div>
    {ai && <AiIdeas outcome={o.id} yas={yas} />}
    <h2 className="mt-12 text-2xl">Sınıfta kullanabilecekleriniz</h2>{none && <p className="mt-3 rounded-xl bg-gunes-l p-4 font-bold">{NO_APPROVED}</p>}
    {([["Etkinlikler", acts], ["Materyaller", mats], ["Tema paketleri", packs]] as const).map(([n, l]) => l.length ? <section key={n} className="mt-6"><h3 className="mb-3 text-xl">{n}</h3><Grid items={l} favs={favs} signedIn /></section> : null)}
    {games.length > 0 && <section className="mt-8"><h3 className="mb-3 text-xl">Oyunlar ve kavram etkinlikleri</h3><ul className="grid gap-3 sm:grid-cols-3">{games.map((g) => <li key={g.slug}><Link href={gameHref(g)} className="flex items-center gap-3 rounded-2xl p-4 font-extrabold hover:shadow-lift" style={{ background: g.color }}><ArtSvg art={g.art} className="h-12 w-12" />{g.name}</Link></li>)}</ul></section>}
    {th.length > 0 && <section className="mt-8"><h3 className="mb-3 text-xl">Temalar</h3><ul className="grid gap-3 sm:grid-cols-3">{th.map((x) => <li key={x.id}><Link href={`/temalar/${x.slug}`} className="flex items-center gap-3 rounded-2xl p-4 font-extrabold hover:shadow-lift" style={{ background: x.color }}><ArtSvg art={x.art} className="h-12 w-12" />{x.name}</Link></li>)}</ul></section>}
    <div className="mt-10"><VersionNote v={v} page={o.source_page} /></div></div>;
}
