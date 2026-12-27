import type { Metadata } from "next";
import Link from "next/link";
import { Palette } from "lucide-react";
import { HubNav, TypeTiles } from "@/components/atolye";
import { catHref, Explore, type SP } from "@/components/explore";
import { Crumbs, PageHead } from "@/components/ui";
import { getCategories } from "@/server/contents";
import { PRINTABLE } from "@/content/types";
const D = "Kavram kartları, sınıf etiketleri, isimlikler ve çalışma kâğıtları. Sınıfınıza göre düzenleyin, renkli veya siyah-beyaz yazdırın.";
const GROUPS = ["kavram-kartlari", "sinif-etiketleri", "yazdirilabilir-etkinlikler", "sinif-materyalleri"], F = ["q", "yas", "alan", "tema", "tur", "sure", "erisim", "onay", "kavram", "cikti", "sirala", "sayfa"];
export const metadata: Metadata = { title: "Yazdırılabilir Materyaller – Okul Öncesi", description: D, alternates: { canonical: "/yazdirilabilir-materyaller" } };
export default async function Page({ searchParams }: { searchParams: SP }) {
  const cats = await getCategories(), sp = await searchParams, searching = F.some((k) => sp[k]), find = <Explore base="/yazdirilabilir-materyaller" sp={searchParams} fixed={{ turler: PRINTABLE }} atolye />;
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Yazdırılabilir Materyaller"]]} /><HubNav at="/yazdirilabilir-materyaller" /><PageHead title="Yazdırılabilir Materyal Atölyesi" desc={D}><Link href="/panel/tasarla" className="btn btn-1"><Palette size={19} />Kendi materyalimi hazırla</Link></PageHead>
    {searching ? find : <>{GROUPS.flatMap((g) => cats.find((c) => c.slug === g) ?? []).map((c) => <section key={c.id}><div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4"><h2 className="text-2xl">{c.name}</h2><Link href={catHref(c)} className="font-extrabold text-nar hover:underline">Tümü</Link></div><TypeTiles cats={cats.filter((x) => x.parent_id === c.id)} /></section>)}<h2 className="mb-4 text-2xl">Materyal ara</h2>{find}</>}</div>;
}
