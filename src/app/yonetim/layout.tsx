import type { Metadata } from "next";
import Link from "@/components/link";
import { NavLinks } from "@/components/nav";
import { requireStaff } from "@/server/auth";
export const metadata: Metadata = { title: "Yönetim", robots: { index: false } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const v = await requireStaff(), items: [string, string][] = [["/yonetim", "Genel bakış"], ["/yonetim/studyo", "İçerik Stüdyosu"], ["/yonetim/gorseller", "Görseller"], ["/yonetim/icerikler", "İçerikler"], ["/yonetim/kategoriler", "Kategori ve etiket"], ["/yonetim/temalar", "Temalar"], ["/yonetim/oyunlar", "Akıllı tahta"], ["/yonetim/laboratuvar", "Laboratuvar"], ["/yonetim/maarif", "Maarif Modeli"], ...(v.profile.role === "admin" ? ([["/yonetim/boyama", "Boyama sayfaları"], ["/yonetim/atolye", "Minik Atölye"], ["/yonetim/masallar", "Masallar"], ["/yonetim/kullanicilar", "Kullanıcılar"], ["/yonetim/hareketler", "Öğretmen hareketleri"], ["/yonetim/odemeler", "Üyelik ve ödeme"], ["/yonetim/ai", "Yapay zekâ"], ["/yonetim/oyun-varliklari", "Oyun çizim ve sesleri"], ["/yonetim/ayarlar", "Ayarlar"], ["/yonetim/kayitlar", "İşlem kayıtları"]] as [string, string][]) : [])];
  return <div className="min-h-dvh lg:grid lg:grid-cols-[14rem_1fr]"><aside className="border-b border-line bg-card p-3 lg:sticky lg:top-0 lg:h-dvh lg:border-b-0 lg:border-r lg:p-4"><p className="mb-2 px-3 text-lg font-extrabold">Yönetim</p><nav aria-label="Yönetim menüsü" className="flex gap-1 overflow-x-auto whitespace-nowrap lg:flex-col"><NavLinks items={items} /></nav><Link href="/panel" className="btn btn-3 btn-s mt-3">Siteye dön</Link></aside><main className="min-w-0 p-4 sm:p-8">{children}</main></div>;
}
