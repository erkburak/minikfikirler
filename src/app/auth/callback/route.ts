import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { welcome } from "@/server/welcome";
import { db } from "@/server/supabase";
import { safeNext } from "@/lib/utils";
/** E-posta doğrulama ve şifre sıfırlama bağlantıları buraya döner. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, s = await db(), code = q.get("code"), hash = q.get("token_hash"), type = q.get("type") as EmailOtpType | null;
  const { data, error } = code ? await s.auth.exchangeCodeForSession(code) : hash && type ? await s.auth.verifyOtp({ token_hash: hash, type }) : { data: { user: null }, error: true };
  if (error || !data.user) return NextResponse.redirect(new URL("/giris?hata=baglanti", req.url));
  await welcome(data.user.id);
  return NextResponse.redirect(new URL(safeNext(q.get("next")), req.url));
}
