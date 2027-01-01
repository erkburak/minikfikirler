import Link from "@/components/link";
import { Palette } from "lucide-react";
import { HubNav, TypeTiles } from "@/components/atolye";
import { Explore, type SP } from "@/components/explore";
import { Crumbs, PageHead } from "@/components/ui";
import { getCategories } from "@/server/contents";
import { sayfaMetni, sayfaSeo } from "@/lib/seo";
const D = "Okul öncesi pano örnekleri: hava durumu, takvim, duygu, doğum günü ve sınıf kuralları panoları. Kendi sınıfınıza göre düzenleyin, A4 veya büyük boy yazdırın.";
export const metadata = sayfaSeo("/sinif-panosu", "pano");
export default async function Page({ searchParams }: { searchParams: SP }) {
  const cats = await getCategories(), top = cats.find((c) => c.slug === "sinif-panosu");
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Sınıf Panosu"]]} /><HubNav at="/sinif-panosu" /><PageHead title={sayfaMetni("/sinif-panosu").h1} desc={D}><Link href="/panel/tasarla?tur=pano" className="btn btn-1"><Palette size={19} />Kendi panomu hazırla</Link></PageHead>
    {top && <TypeTiles cats={cats.filter((c) => c.parent_id === top.id)} />}<h2 className="mb-4 text-2xl">Bütün panolar</h2><Explore base="/sinif-panosu" sp={searchParams} fixed={{ kategori: "sinif-panosu", turler: ["pano"] }} atolye /></div>;
}
