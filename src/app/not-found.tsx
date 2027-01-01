import Link from "@/components/link";
import { Empty } from "@/components/ui";
export default function NotFound() { return <main className="wrap grid min-h-[80dvh] place-items-center"><Empty minik="buyutec" title="Bu sayfayı bulamadık" desc="Adres değişmiş ya da içerik kaldırılmış olabilir."><Link href="/etkinlikler" className="btn btn-1">Etkinliklere git</Link><Link href="/" className="btn btn-2">Ana sayfa</Link></Empty></main>; }
