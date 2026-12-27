import type { Metadata } from "next";
import Link from "next/link";
import { Explore, type SP } from "@/components/explore";
import { Crumbs, PageHead } from "@/components/ui";
const T = "Uzman Onaylı Okul Öncesi Etkinlikleri", D = "Öğretmenlerin ve minikfikirler ekibinin hazırladığı, uzman incelemesinden geçmiş okul öncesi etkinlikleri. Yaşa, alana ve süreye göre bulun.";
export const metadata: Metadata = { title: T, description: D, alternates: { canonical: "/okul-oncesi-etkinlikleri" } };
export default function Page({ searchParams }: { searchParams: SP }) {
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], [T]]} /><PageHead title={T} desc={D}><Link href="/panel/etkinlik-studyosu" className="btn btn-1">Etkinlik oluştur</Link></PageHead><Explore base="/okul-oncesi-etkinlikleri" sp={searchParams} fixed={{ kategori: "okul-oncesi-etkinlikleri" }} /></div>;
}
