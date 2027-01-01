import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Grid } from "@/components/content";
import { AddToPlan } from "@/components/content-client";
import { ageRange, GameGrid, LEVEL } from "@/components/games";
import { GameFav } from "@/components/games-client";
import { MaarifCard } from "@/components/maarif";
import { KilitliOyun } from "@/components/oyun-ekrani";
import { ArtSvg } from "@/components/art-svg";
import { Badge, Crumbs, JsonLd } from "@/components/ui";
import { ING_KAT, ING_YOL } from "@/content/ingilizce";
import { gameHref } from "@/games/href";
import { GamePlayer } from "@/games/player";
import { AGES, fmtDate, siteUrl } from "@/lib/utils";
import { oyunMetni, seo } from "@/lib/seo";
import { getViewer } from "@/server/auth";
import { favoriteIds } from "@/server/contents";
import { gameFavIds, getGame, getGameCats, playable, relatedContents, similarGames } from "@/server/games";
import { approvedFor } from "@/server/maarif";
type P = { params: Promise<{ slug: string }>; searchParams: Promise<{ tam?: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const g = await getGame((await params).slug); return g ? seo({ ...oyunMetni(g), yol: gameHref(g), gorsel: "tahta", gizli: g.status !== "yayinda" }) : {}; }
const List = ({ t, a, num }: { t: string; a?: string[]; num?: boolean }) => !a?.length ? null : <section><h2 className="text-xl">{t}</h2>{num ? <ol className="mt-2 list-decimal space-y-1.5 pl-5 marker:font-extrabold marker:text-nar">{a.map((x, i) => <li key={i}>{x}</li>)}</ol> : <ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-nar">{a.map((x, i) => <li key={i}>{x}</li>)}</ul>}</section>;
const Text = ({ t, s }: { t: string; s?: string }) => !s ? null : <section><h2 className="text-xl">{t}</h2><p className="mt-1.5">{s}</p></section>;
export default async function Page({ params, searchParams }: P) {
  const g = await getGame((await params).slug); if (!g) notFound(); if (g.module === "laboratuvar") permanentRedirect(gameHref(g)); const [v, mm, cats, favs, gf, sim, tam] = await Promise.all([getViewer(), approvedFor("oyun", g.slug), getGameCats(), favoriteIds(), gameFavIds(), similarGames(g), searchParams.then((s) => s.tam === "1")]);
  const ing = g.cat_slug === ING_KAT, cat = cats.find((c) => c.id === g.category_id), [play, rel] = await Promise.all([playable(g, !!v?.premium), relatedContents(cat)]), k = g.guide;
  return <div className="mx-auto w-full max-w-[100rem] px-3 py-5 sm:px-6"><Crumbs items={[["Ana sayfa", "/"], ...(ing ? [["İngilizce oyunlar", ING_YOL] as [string, string]] : [["Akıllı Tahta Merkezi", "/akilli-tahta"], ...(cat ? [[cat.name, `/akilli-tahta/${cat.slug}`]] : [])] as [string, string][]), [g.name]]} /><JsonLd data={{ "@context": "https://schema.org", "@type": "LearningResource", learningResourceType: "Oyun", name: g.name, description: g.summary, inLanguage: ing ? ["tr", "en"] : "tr", isAccessibleForFree: !g.is_premium, url: `${siteUrl()}/oyunlar/${g.slug}`, dateModified: g.updated_at, ...(g.duration_min ? { timeRequired: `PT${g.duration_min}M` } : {}) }} />
    {g.status !== "yayinda" && <p className="card mb-4 bg-gunes-l p-3 font-bold">Bu oyun yayında değil; yalnızca yönetim ekibi görüyor.</p>}
    {play ? <GamePlayer game={play} sorular={k.sorular} fiziksel={k.fiziksel} auto={tam} /> : g.is_premium && !v?.premium ? <KilitliOyun g={g} yan title="Bu oyun Premium üyelere açık"><p className="mt-2 max-w-md">{ing ? "Uygulama rehberini aşağıda okuyabilirsiniz. Ücretsiz deneyebileceğiniz bir şarkımız ve herkese açık sözcük kartlarımız da var." : "Uygulama rehberini aşağıda okuyabilirsiniz. Aynı kavramların ücretsiz yazdırılabilir sayfaları da var."}</p><div className="mt-5 flex flex-wrap justify-center gap-2"><Link href={v ? "/panel/uyelik" : "/fiyatlandirma"} className="btn btn-1">Premium&apos;u incele</Link><Link href={ing ? ING_YOL : "/yazdirilabilir-materyaller"} className="btn btn-2">{ing ? "Ücretsiz deneyin" : "Ücretsiz materyaller"}</Link></div></KilitliOyun> : <div className="grid min-h-80 place-items-center rounded-3xl p-8 text-center" style={{ background: g.color }}><div><ArtSvg art={g.art} className="mx-auto h-36 w-36" /><p className="mt-3 text-2xl font-extrabold">Bu oyunun içeriği henüz hazırlanmadı</p></div></div>}
    <div className="wrap mt-8 max-w-5xl"><div className="flex flex-wrap items-start justify-between gap-4"><div className="max-w-2xl"><h1 className="text-3xl">{g.name}</h1><p className="mt-2 text-lg">{g.summary}</p></div><div className="flex flex-wrap gap-2">{g.status === "yayinda" && <AddToPlan id={g.slug} oyun title={g.name} signedIn={!!v} label="Planıma ekle" />}<GameFav id={g.id} name={g.name} fav={gf.has(g.id)} signedIn={!!v} label /></div></div>
      <dl className="mt-5 grid grid-cols-2 gap-4 border-y border-line py-4 sm:grid-cols-4"><div><dt className="font-extrabold">Yaş grubu</dt><dd>{ageRange(g.age_groups)}</dd></div>{g.skill_area && <div><dt className="font-extrabold">{ing ? "Konu" : "Öğrenme alanı"}</dt><dd>{g.skill_area}</dd></div>}{g.duration_min && <div><dt className="font-extrabold">Süre</dt><dd>Yaklaşık {g.duration_min} dakika</dd></div>}<div><dt className="font-extrabold">Zorluk</dt><dd>{LEVEL[g.difficulty]}</dd></div></dl>
      {g.tags.length > 0 && <p className="mt-4 flex flex-wrap gap-1.5"><span className="sr-only">Kavramlar:</span>{g.tags.map((t) => <Link key={t} href={`/akilli-tahta?kavram=${encodeURIComponent(t)}`}><Badge tone="lila">{t}</Badge></Link>)}</p>}
      <div className="mt-6 grid gap-x-10 gap-y-7 md:grid-cols-2"><Text t="Etkinliğin amacı" s={k.amac} /><List t="Gerekli materyaller" a={k.materyal} /><Text t="Hazırlık" s={k.hazirlik} /><List t="Uygulama" a={k.adimlar} num /><List t="Birlikte konuşalım" a={k.sorular} /><List t="Gözlem önerileri" a={k.gozlem} /><Text t="Kolaylaştırmak için" s={k.kolay} /><Text t="Zorlaştırmak için" s={k.zor} /><Text t="Ekrandan sonra" s={k.fiziksel} /><Text t="Günlük yaşamda" s={k.gunluk} /></div>
      <MaarifCard a={mm} ages={g.age_groups} signedIn={!!v} empty />
      <p className="mt-7 border-t border-line pt-5 text-sm text-soft">Hazırlayan: {g.prepared_by || "belirtilmedi"}. Güncelleme: {fmtDate(g.updated_at)}. {g.age_groups.length > 0 && `Uygun yaşlar: ${g.age_groups.map((a) => AGES[a] ?? a).join(", ")}. `}{g.license_note}</p></div>
    <div className="wrap">{rel.length > 0 && <section className="mt-12"><h2 className="mb-5 text-2xl">İlgili materyaller</h2><Grid items={rel} favs={favs} signedIn={!!v} /></section>}{sim.length > 0 && <section className="mt-12"><h2 className="mb-5 text-2xl">Benzer etkinlikler</h2><GameGrid items={sim} favs={gf} signedIn={!!v} /></section>}</div></div>;
}
