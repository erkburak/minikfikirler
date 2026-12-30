import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/** Oturum çerezini yeniler ve korumalı alanlara oturumsuz girişi erken keser. Asıl yetki kontrolü sayfalarda ve RLS'tedir. */
export async function proxy(req: NextRequest) {
  // Dönüş adresi izin listesinde yoksa Supabase kullanıcıyı ana sayfaya bırakır; giriş yine de tamamlanır.
  if (req.nextUrl.pathname === "/" && req.nextUrl.searchParams.has("code")) { const u = req.nextUrl.clone(); u.pathname = "/auth/callback"; return NextResponse.redirect(u); }
  let res = NextResponse.next({ request: req });
  const s = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { cookies: {
    getAll: () => req.cookies.getAll(),
    setAll: (list) => { list.forEach(({ name, value }) => req.cookies.set(name, value)); res = NextResponse.next({ request: req }); list.forEach(({ name, value, options }) => res.cookies.set(name, value, options)); },
  } });
  if (!req.cookies.getAll().some((c) => c.name.startsWith("sb-")) && !/^\/(panel|yonetim)/.test(req.nextUrl.pathname)) return res;
  const { data: { user } } = await s.auth.getUser();
  if (!user && /^\/(panel|yonetim)/.test(req.nextUrl.pathname)) {
    const u = req.nextUrl.clone(); u.pathname = "/giris"; u.search = `?sonraki=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}`;
    return NextResponse.redirect(u);
  }
  return res;
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|icon|robots.txt|sitemap.xml|api/odeme/bildirim|api/cron|api/oyun-varlik|.*\\.(?:svg|png|jpg|webp)$).*)"] };
