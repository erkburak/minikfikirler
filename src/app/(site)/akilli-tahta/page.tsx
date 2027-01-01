import Link from "@/components/link";
import { Plus } from "lucide-react";
import type { SP } from "@/components/explore";
import { HubNav } from "@/components/atolye";
import { GameExplorer } from "@/components/games";
import { Crumbs, PageHead } from "@/components/ui";
import { sayfaMetni, sayfaSeo } from "@/lib/seo";
const D = "Akıllı tahta, projeksiyon ve dokunmatik ekranda sınıfça oynanan okul öncesi oyunları. Her oyunda sohbet soruları ve ekrandan sonra yapılacak bir etkinlik bulunur.";
export const metadata = sayfaSeo("/akilli-tahta", "tahta");
export default function Page({ searchParams }: { searchParams: SP }) { return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Akıllı Tahta Merkezi"]]} /><HubNav at="/akilli-tahta" /><PageHead title={sayfaMetni("/akilli-tahta").h1} desc={D}><Link href="/panel/oyunlarim" className="btn btn-1"><Plus size={19} />Kendi oyunumu oluştur</Link></PageHead><GameExplorer base="/akilli-tahta" sp={searchParams} /></div>; }
