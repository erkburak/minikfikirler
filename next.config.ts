import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const dev = process.env.NODE_ENV !== "production";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase}`,
  `media-src 'self' blob: ${supabase}`,
  "font-src 'self' data:",
  `connect-src 'self' ${supabase}${dev ? " ws:" : ""}`,
  "frame-src 'self' https://www.paytr.com",
  "frame-ancestors 'self'", "base-uri 'self'", "form-action 'self'", "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: { "/api/**": ["./src/assets/fonts/*.ttf", "./src/assets/boyama/*.json"] },
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  serverExternalPackages: ["unpdf"],
  turbopack: { root: import.meta.dirname, rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
  async redirects() { return [{ source: "/etkinlikler/okul-oncesi-etkinlikleri", destination: "/okul-oncesi-etkinlikleri", permanent: true }, { source: "/tasarla/cikolata-kilifi", destination: "/tasarla/karne-hediye-kutusu", permanent: true }, { source: "/tasarla/2027-takvimi", destination: "/tasarla", permanent: true }, { source: "/panel/bildirimler", destination: "/panel", permanent: false }]; },
  async headers() {
    // Arka plan silme aracı kendi kutusunda çalışır: dışarıya bağlanamaz, yalnızca orada WebAssembly açıktır.
    const kutu = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self' blob: data:; img-src 'self' data: blob:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'; object-src 'none'";
    return [{ source: "/(.*)", headers: [
      { key: "Content-Security-Policy", value: csp }, { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ] }, // Yalnızca yönetim, oyun sözünü kendi sesiyle kaydedebilir; tarayıcı yine de izin sorar.
    { source: "/yonetim/:yol*", headers: [{ key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" }] }, // Sitenin kendi resimleri: tarayıcı bir gün hiç sormaz, sonra eskisini gösterip arkadan yeniler.
    { source: "/:klasor(oyun-ekran|minik|temalar|atolye|boyama|masal|evrak|tasarim|paylasim)/:dosya(.+\\.(?:webp|jpg|png))", headers: [{ key: "Cache-Control", value: "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000" }] }, { source: "/logo.png", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" }] }, { source: "/arka-plan/(.*)", headers: [{ key: "Content-Security-Policy", value: kutu }, { key: "Cache-Control", value: "public, max-age=604800" }, { key: "X-Robots-Tag", value: "noindex" }] }];
  },
};
export default nextConfig;
