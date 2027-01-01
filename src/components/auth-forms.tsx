"use client";
import Link from "./link";
import { useState, type FormEvent } from "react";
import { googleGiris, requestReset, signIn, signUp, updatePassword } from "@/server/actions/auth";
import type { Result } from "@/lib/utils";

type V = { fullName: string; email: string; password: string; terms: boolean };
type Mode = "giris" | "kayit" | "unuttum" | "yenile";
const POSTA = /^(?!\.)(?!.*\.\.)[\w'+.-]*[\w+-]@([a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/i;
/** Gönderilmeden önceki hızlı uyarı; asıl denetimi sunucu yapar. */
function denetle(mode: Mode, v: V): Partial<Record<keyof V, string>> {
  return {
    ...(mode === "kayit" && v.fullName.trim().length < 2 && { fullName: "Adınızı yazın." }),
    ...(mode !== "yenile" && !POSTA.test(v.email) && { email: "Geçerli bir e-posta yazın." }),
    ...(mode === "giris" ? !v.password && { password: "Şifrenizi yazın." } : mode !== "unuttum" && (v.password.length < 8 ? { password: "Şifre en az 8 karakter olmalı." } : v.password.length > 72 && { password: "Şifre en fazla 72 karakter olabilir." })),
    ...(mode === "kayit" && !v.terms && { terms: "Devam etmek için koşulları kabul edin." }),
  };
}
const oku = (f: HTMLFormElement): V => { const d = new FormData(f), s = (k: keyof V) => String(d.get(k) ?? ""); return { fullName: s("fullName").trim(), email: s("email").trim(), password: s("password"), terms: d.has("terms") }; };
const TX = { giris: ["Tekrar hoş geldiniz", "Giriş yap"], kayit: ["Ücretsiz hesap oluşturun", "Hesap oluştur"], unuttum: ["Şifrenizi sıfırlayın", "Bağlantı gönder"], yenile: ["Yeni şifrenizi belirleyin", "Şifreyi kaydet"] };
/** Google'ın düğme kurallarına uygun: beyaz zemin, renkli G işareti. */
function GoogleDugmesi({ next, yazi, hata }: { next?: string; yazi: string; hata: (m: string) => void }) {
  const [mesgul, setMesgul] = useState(false);
  const git = async () => { setMesgul(true); hata(""); try { const r = await googleGiris({ next }); if (r.ok) { window.location.assign(r.data.url); setTimeout(() => setMesgul(false), 3000); return; } hata(r.error); } catch { hata("Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin."); } setMesgul(false); };
  return <div className="space-y-4"><button type="button" onClick={() => void git()} disabled={mesgul} className="flex min-h-14 w-full items-center justify-center gap-3 rounded-xl border-2 border-[#747775] bg-white px-5 text-lg font-bold text-[#1f1f1f] transition hover:bg-[#f7f8f8] disabled:opacity-60"><svg viewBox="0 0 48 48" className="h-6 w-6" aria-hidden><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></svg>{mesgul ? "Google açılıyor..." : yazi}</button>
    <p className="text-center text-sm text-soft">Google ile devam ederek <Link href="/kullanim-kosullari" target="_blank" className="font-bold text-nar underline">kullanım koşullarını</Link> ve <Link href="/gizlilik" target="_blank" className="font-bold text-nar underline">gizlilik metnini</Link> kabul etmiş olursunuz.</p>
    <p className="flex items-center gap-3 text-soft before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">ya da e-postanızla</p></div>;
}
export function AuthForm({ mode, next, notice, google }: { mode: Mode; next?: string; notice?: string; google?: boolean }) {
  const [err, setErr] = useState(""), [done, setDone] = useState(""), [mesgul, setMesgul] = useState(false), [e, setE] = useState<ReturnType<typeof denetle> | null>(null);
  const submit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault(); if (mesgul) return; const f = ev.currentTarget, v = oku(f), h = denetle(mode, v), ilk = Object.keys(h)[0]; setErr(""); setE(h);
    if (ilk) return (f.elements.namedItem(ilk) as HTMLInputElement | null)?.focus();
    setMesgul(true);
    try {
      const r: Result<unknown> | undefined = mode === "giris" ? await signIn({ email: v.email, password: v.password, next }) : mode === "kayit" ? await signUp(v) : mode === "unuttum" ? await requestReset({ email: v.email }) : await updatePassword({ password: v.password });
      if (!r) return;
      if (!r.ok) return setErr(r.error);
      setDone({ giris: "", kayit: "E-posta adresinize bir doğrulama bağlantısı gönderdik. Hesabınızı açmak için bağlantıya dokunun.", unuttum: "Bu adresle kayıtlı bir hesap varsa sıfırlama bağlantısı gönderdik. Gelen kutunuzu kontrol edin.", yenile: "Şifreniz değişti." }[mode]);
    } catch (x) { if ((x as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw x; setErr("Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin."); } finally { setMesgul(false); }
  };
  if (done) return <div role="status"><h1 className="text-3xl">{mode === "yenile" ? "Şifreniz yenilendi" : "E-postanızı kontrol edin"}</h1><p className="mt-3 text-lg text-soft">{done}</p><Link href={mode === "yenile" ? "/panel" : "/giris"} className="btn btn-1 mt-6">{mode === "yenile" ? "Çalışma alanıma git" : "Giriş sayfasına dön"}</Link></div>;
  const field = (n: "fullName" | "email" | "password", label: string, type: string, ac: string, hint?: string) => <div><label className="label" htmlFor={n}>{label}</label><input id={n} type={type} autoComplete={ac} className="input" aria-invalid={!!e?.[n]} aria-describedby={e?.[n] || hint ? `${n}-m` : undefined} name={n} />{(e?.[n] || hint) && <p id={`${n}-m`} className={e?.[n] ? "mt-1 text-sm font-bold text-[#a8332b]" : "mt-1 text-sm text-soft"}>{e?.[n] ?? hint}</p>}</div>;
  return (
    <form onSubmit={submit} onChange={(ev) => { if (e) setE(denetle(mode, oku(ev.currentTarget))); }} noValidate className="space-y-4">
      <h1 className="mb-6 text-3xl">{TX[mode][0]}</h1>
      {notice && <p className="rounded-xl bg-gunes-l p-3 font-bold">{notice}</p>}
      {google && <GoogleDugmesi next={next} yazi={mode === "kayit" ? "Google ile kaydol" : "Google ile giriş yap"} hata={setErr} />}
      {mode === "kayit" && field("fullName", "Adınız ve soyadınız", "text", "name")}
      {mode !== "yenile" && field("email", "E-posta", "email", "email")}
      {mode !== "unuttum" && field("password", mode === "yenile" ? "Yeni şifre" : "Şifre", "password", mode === "giris" ? "current-password" : "new-password", mode === "giris" ? undefined : "En az 8 karakter")}
      {mode === "kayit" && <div><label className="flex gap-3"><input type="checkbox" className="mt-1 h-5 w-5 accent-nar" name="terms" aria-invalid={!!e?.terms} aria-describedby={e?.terms ? "terms-m" : undefined} /><span><Link href="/kullanim-kosullari" target="_blank" className="font-bold text-nar underline">Kullanım koşullarını</Link> ve <Link href="/gizlilik" target="_blank" className="font-bold text-nar underline">gizlilik metnini</Link> okudum, kabul ediyorum.</span></label>{e?.terms && <p id="terms-m" className="mt-1 text-sm font-bold text-[#a8332b]">{e.terms}</p>}</div>}
      {err && <p role="alert" className="rounded-xl bg-nar-l p-3 font-bold text-nar-d">{err}</p>}
      <button className="btn btn-1 w-full text-lg" disabled={mesgul}>{mesgul ? "Lütfen bekleyin..." : TX[mode][1]}</button>
      <p className="pt-2 text-center text-soft">{mode === "giris" ? <><Link href="/sifremi-unuttum" className="font-bold text-nar">Şifremi unuttum</Link><span className="mx-2">·</span><Link href="/kayit" className="font-bold text-nar">Hesap oluştur</Link></> : mode !== "yenile" && <>Hesabınız var mı? <Link href="/giris" className="font-bold text-nar">Giriş yapın</Link></>}</p>
    </form>
  );
}
