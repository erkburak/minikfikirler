import { Explore, type SP } from "@/components/explore";
import { AtolyeBandi } from "@/components/minik-atolye";
import { Crumbs, PageHead } from "@/components/ui";
import { sayfaSeo } from "@/lib/seo";

export const metadata = sayfaSeo("/etkinlikler", "etkinlik");
export default async function Page({ searchParams }: { searchParams: SP }) {
  const suzgec = Object.values(await searchParams).some(Boolean);
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Okul Öncesi Etkinlikleri"]]} /><PageHead minik="buyutec" title="Okul Öncesi Etkinlikleri" desc="Yazdırılabilir çalışma kâğıtları, sanat etkinlikleri, hikâyeler ve oyunlar. Yaş grubuna, alana ve temaya göre süzün." />{!suzgec && <AtolyeBandi className="mb-7" />}<Explore base="/etkinlikler" sp={searchParams} /></div>;
}
