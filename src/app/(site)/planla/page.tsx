import type { Metadata } from "next";
import Link from "next/link";
import { ArtSvg, Crumbs } from "@/components/ui";
export const metadata: Metadata = { title: "Okul Öncesi Eğitim Planlayıcı", description: "Günlük, haftalık, aylık ve öğrenme merkezi planlarınızı hazırlayın; kütüphaneden etkinlik ekleyin ve A4 PDF alın.", alternates: { canonical: "/planla" } };
const F = [["Dört plan türü", "Günlük planda alan alan etkinlik, haftalık planda sürükle-bırak, aylık planda özel günler, merkez planında sekiz öğrenme merkezi."], ["Tekrar tekrar yazmayın", "Önceki planınızı kopyalayın, yalnızca değişenleri düzenleyin."], ["Düzenli çıktı", "Türkçe karakterli, sayfa numaralı ve isterseniz okul bilginizle PDF."]];
export default function Page() {
  return <div className="wrap max-w-5xl py-8"><Crumbs items={[["Ana sayfa", "/"], ["Eğitim Planlayıcı"]]} /><div className="flex flex-wrap items-center gap-8"><div className="flex-1 basis-80"><h1 className="text-4xl">Eğitim Planlayıcı</h1><p className="mt-3 text-lg text-soft">Günlük, haftalık, aylık ve öğrenme merkezi planlarınızı hazırlayın; kütüphaneden etkinlik ekleyin ve A4 PDF alın.</p><Link href="/panel/planla" className="btn btn-1 mt-6">Hemen başla</Link></div><ArtSvg art="kitap" className="h-48 w-48" /></div><dl className="mt-10 grid gap-6 sm:grid-cols-3">{F.map(([t, d]) => <div key={t}><dt className="text-lg font-extrabold">{t}</dt><dd className="mt-1 text-soft">{d}</dd></div>)}</dl></div>;
}
