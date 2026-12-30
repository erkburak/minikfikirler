import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { welcome } from "@/server/welcome";
import { db } from "@/server/supabase";
import { safeNext } from "@/lib/utils";
/** Site içi yönlendirme. Göreli adres kullanılır: oturum çerezi hangi alan adında yazıldıysa orada kalınır. */
const git = (yol: string) => new NextResponse(null, { status: 307, headers: { location: yol } });
/** E-posta doğrulama, şifre sıfırlama ve Google girişi buraya döner. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, s = await db(), code = q.get("code"), hash = q.get("token_hash"), type = q.get("type") as EmailOtpType | null;
  const { data, error } = code ? await s.auth.exchangeCodeForSession(code) : hash && type ? await s.auth.verifyOtp({ token_hash: hash, type }) : { data: { user: null }, error: true };
  if (error || !data.user) return git(q.get("kaynak") === "google" ? `/giris?hata=google&sonraki=${encodeURIComponent(safeNext(q.get("next")))}` : "/giris?hata=baglanti");
  await welcome(data.user.id);
  return git(safeNext(q.get("next")));
}
