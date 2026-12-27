import type { Metadata } from "next";
import Link from "next/link";
import { ArtSvg, Crumbs, PageHead } from "@/components/ui";
import { getThemes } from "@/server/contents";
const D = "Uzaydan ailem temasına: öğrenme hedefleri, alan etkinlikleri, çalışma kâğıtları, kartlar, oyun ve aile katılımı bir arada.";
export const metadata: Metadata = { title: "Okul Öncesi Tema Paketleri", description: D, alternates: { canonical: "/temalar" } };
export default async function Page() {
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Tema paketleri"]]} /><PageHead title="Projeler ve temalar" desc={D} />
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{(await getThemes()).map((t) => <Link key={t.id} href={`/temalar/${t.slug}`} className="group flex min-h-56 flex-col rounded-2xl p-5 transition hover:shadow-lift" style={{ background: t.color }}><ArtSvg art={t.art} className="mb-auto h-24 w-24 transition group-hover:-rotate-6 group-hover:scale-105" /><h2 className="mt-4 text-xl">{t.name}</h2><p className="mt-1 text-sm">{t.summary}</p></Link>)}</div></div>;
}
