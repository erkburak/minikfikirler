import type { Metadata } from "next";
import Link from "next/link";
import { Palette } from "lucide-react";
import { HubNav, TypeTiles } from "@/components/atolye";
import { Explore, type SP } from "@/components/explore";
import { Crumbs, PageHead } from "@/components/ui";
import { getCategories } from "@/server/contents";
const D = "Hava durumu, takvim, duygu, doğum günü ve sınıf kuralları panoları. Kendi sınıfınıza göre düzenleyin, A4 veya büyük boy yazdırın.";
export const metadata: Metadata = { title: "Sınıf Panosu Örnekleri – Okul Öncesi", description: D, alternates: { canonical: "/sinif-panosu" } };
export default async function Page({ searchParams }: { searchParams: SP }) {
  const cats = await getCategories(), top = cats.find((c) => c.slug === "sinif-panosu");
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Sınıf Panosu"]]} /><HubNav at="/sinif-panosu" /><PageHead title="Sınıf Panosu" desc={D}><Link href="/panel/tasarla?tur=pano" className="btn btn-1"><Palette size={19} />Kendi panomu hazırla</Link></PageHead>
    {top && <TypeTiles cats={cats.filter((c) => c.parent_id === top.id)} />}<h2 className="mb-4 text-2xl">Bütün panolar</h2><Explore base="/sinif-panosu" sp={searchParams} fixed={{ kategori: "sinif-panosu", turler: ["pano"] }} atolye /></div>;
}
