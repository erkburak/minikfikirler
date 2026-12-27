import type { Metadata } from "next";
import { Explore, type SP } from "@/components/explore";
import { Crumbs, PageHead } from "@/components/ui";
import { getCategories } from "@/server/contents";
export const metadata: Metadata = { title: "Okul Öncesi Eğitim Planları", description: "Kendi sınıfınıza uyarlayabileceğiniz günlük, haftalık ve aylık plan örnekleri.", alternates: { canonical: "/planlar" } };
export default async function Page({ searchParams }: { searchParams: SP }) {
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Okul Öncesi Eğitim Planları"]]} /><PageHead title="Okul Öncesi Eğitim Planları" desc="Kendi sınıfınıza uyarlayabileceğiniz günlük, haftalık ve aylık plan örnekleri." /><Explore base="/planlar" sp={searchParams} fixed={{ kategori: "egitim-planlari" }} cat={(await getCategories()).find((c) => c.slug === "egitim-planlari")} /></div>;
}
