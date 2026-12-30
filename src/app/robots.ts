import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/utils";
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: "*", allow: ["/", "/api/onizleme/", "/api/kapak/", "/api/oyun-varlik/cizim/"], disallow: ["/panel", "/yonetim", "/api/", "/auth/", "/giris", "/sifre"] }, sitemap: `${siteUrl()}/sitemap.xml` }; }
