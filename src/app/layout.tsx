import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import { getSettings } from "@/server/system";
import { coverUrl } from "@/server/contents";
import { ToastProvider } from "@/components/client";
import { MARKA, seoBaslik } from "@/lib/seo";
import { siteUrl } from "@/lib/utils";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin", "latin-ext"], display: "swap" });
export const viewport: Viewport = { themeColor: "#fffbf3", colorScheme: "light" };
export async function generateMetadata(): Promise<Metadata> {
  const { site, seo } = await getSettings();
  return { metadataBase: new URL(siteUrl()), applicationName: MARKA, title: { default: seoBaslik(seo.baslik), template: `%s | ${site.ad}` }, description: seo.aciklama, openGraph: { type: "website", locale: "tr_TR", siteName: MARKA, images: ["/paylasim/genel.jpg"] }, ...(seo.google ? { verification: { google: seo.google } } : {}), ...(site.favicon ? { icons: { icon: coverUrl(site.favicon) } } : {}) };
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="tr" className={nunito.variable} data-scroll-behavior="smooth"><body className="flex min-h-dvh flex-col"><ToastProvider>{children}</ToastProvider></body></html>;
}
