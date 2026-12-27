import type { Metadata } from "next";
import { Explore, type SP } from "@/components/explore";
import { Crumbs, PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "Okul Öncesi Etkinlikleri", description: "Yazdırılabilir çalışma kâğıtları, sanat etkinlikleri, hikâyeler ve oyunlar. Yaş grubuna, alana ve temaya göre süzün.", alternates: { canonical: "/etkinlikler" } };
export default async function Page({ searchParams }: { searchParams: SP }) {
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Okul Öncesi Etkinlikleri"]]} /><PageHead title="Okul Öncesi Etkinlikleri" desc="Yazdırılabilir çalışma kâğıtları, sanat etkinlikleri, hikâyeler ve oyunlar. Yaş grubuna, alana ve temaya göre süzün." /><Explore base="/etkinlikler" sp={searchParams}  /></div>;
}
