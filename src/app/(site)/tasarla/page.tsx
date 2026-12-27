import type { Metadata } from "next";
import Link from "next/link";
import { ArtSvg, Crumbs } from "@/components/ui";
export const metadata: Metadata = { title: "Okul Öncesi Materyal Tasarlayıcı", description: "Çalışma kâğıdı, kavram kartı ve sınıf panosunu sürükleyerek tasarlayın. Hazır bloklar ve özgün çizimlerle dakikalar içinde yazdırın.", alternates: { canonical: "/tasarla" } };
const F = [["Hazır bloklarla başlayın", "Labirent, eşleştirme, çizgi takip ve sayı yazma alanlarını tek dokunuşla ekleyin."], ["Özgün çizimler", "Altmıştan fazla çizimi renkli, boyama ya da gölge olarak kullanın."], ["Yazdırmaya hazır", "A4 veya A5, dikey veya yatay PDF alın."]];
export default function Page() {
  return <div className="wrap max-w-5xl py-8"><Crumbs items={[["Ana sayfa", "/"], ["Materyal Tasarlayıcı"]]} /><div className="flex flex-wrap items-center gap-8"><div className="flex-1 basis-80"><h1 className="text-4xl">Materyal Tasarlayıcı</h1><p className="mt-3 text-lg text-soft">Çalışma kâğıdı, kavram kartı ve sınıf panosunu sürükleyerek tasarlayın. Hazır bloklar ve özgün çizimlerle dakikalar içinde yazdırın.</p><Link href="/panel/tasarla" className="btn btn-1 mt-6">Hemen başla</Link></div><ArtSvg art="kalem" className="h-48 w-48" /></div><dl className="mt-10 grid gap-6 sm:grid-cols-3">{F.map(([t, d]) => <div key={t}><dt className="text-lg font-extrabold">{t}</dt><dd className="mt-1 text-soft">{d}</dd></div>)}</dl></div>;
}
