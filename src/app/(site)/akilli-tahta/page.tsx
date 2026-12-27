import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import type { SP } from "@/components/explore";
import { HubNav } from "@/components/atolye";
import { GameExplorer } from "@/components/games";
import { Crumbs, PageHead } from "@/components/ui";
const D = "Akıllı tahta, projeksiyon ve dokunmatik ekranda sınıfça oynanan okul öncesi oyunları. Her oyunda sohbet soruları ve ekrandan sonra yapılacak bir etkinlik bulunur.";
export const metadata: Metadata = { title: "Akıllı Tahta Oyunları – Okul Öncesi", description: D, alternates: { canonical: "/akilli-tahta" } };
export default function Page({ searchParams }: { searchParams: SP }) { return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Akıllı Tahta Merkezi"]]} /><HubNav at="/akilli-tahta" /><PageHead title="Akıllı Tahta Merkezi" desc={D}><Link href="/panel/oyunlarim" className="btn btn-1"><Plus size={19} />Kendi oyunumu oluştur</Link></PageHead><GameExplorer base="/akilli-tahta" sp={searchParams} /></div>; }
