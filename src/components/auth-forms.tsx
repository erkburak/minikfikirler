"use client";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { requestReset, signIn, signUp, updatePassword } from "@/server/actions/auth";
import type { Result } from "@/lib/utils";

type V = { fullName: string; email: string; password: string; terms: boolean };
type Mode = "giris" | "kayit" | "unuttum" | "yenile";
const mail = z.email("Geçerli bir e-posta yazın."), pw = z.string().min(8, "Şifre en az 8 karakter olmalı.").max(72);
const any = { fullName: z.any(), email: z.any(), password: z.any(), terms: z.any() };
const SC = { giris: z.object({ ...any, email: mail, password: z.string().min(1, "Şifrenizi yazın.") }), kayit: z.object({ fullName: z.string().trim().min(2, "Adınızı yazın."), email: mail, password: pw, terms: z.literal(true, "Devam etmek için koşulları kabul edin.") }), unuttum: z.object({ ...any, email: mail }), yenile: z.object({ ...any, password: pw }) };
const TX = { giris: ["Tekrar hoş geldiniz", "Giriş yap"], kayit: ["Ücretsiz hesap oluşturun", "Hesap oluştur"], unuttum: ["Şifrenizi sıfırlayın", "Bağlantı gönder"], yenile: ["Yeni şifrenizi belirleyin", "Şifreyi kaydet"] };
export function AuthForm({ mode, next, notice }: { mode: Mode; next?: string; notice?: string }) {
  const f = useForm<V>({ resolver: zodResolver(SC[mode]) as never, defaultValues: { fullName: "", email: "", password: "", terms: false } }), [err, setErr] = useState(""), [done, setDone] = useState(""), e = f.formState.errors;
  const submit = f.handleSubmit(async (v) => {
    setErr("");
    try {
      const r: Result<unknown> | undefined = mode === "giris" ? await signIn({ email: v.email, password: v.password, next }) : mode === "kayit" ? await signUp(v) : mode === "unuttum" ? await requestReset({ email: v.email }) : await updatePassword({ password: v.password });
      if (!r) return;
      if (!r.ok) return setErr(r.error);
      setDone({ giris: "", kayit: "E-posta adresinize bir doğrulama bağlantısı gönderdik. Hesabınızı açmak için bağlantıya dokunun.", unuttum: "Bu adresle kayıtlı bir hesap varsa sıfırlama bağlantısı gönderdik. Gelen kutunuzu kontrol edin.", yenile: "Şifreniz değişti." }[mode]);
    } catch (x) { if ((x as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw x; setErr("Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin."); }
  });
  if (done) return <div role="status"><h1 className="text-3xl">{mode === "yenile" ? "Şifreniz yenilendi" : "E-postanızı kontrol edin"}</h1><p className="mt-3 text-lg text-soft">{done}</p><Link href={mode === "yenile" ? "/panel" : "/giris"} className="btn btn-1 mt-6">{mode === "yenile" ? "Çalışma alanıma git" : "Giriş sayfasına dön"}</Link></div>;
  const field = (n: "fullName" | "email" | "password", label: string, type: string, ac: string, hint?: string) => <div><label className="label" htmlFor={n}>{label}</label><input id={n} type={type} autoComplete={ac} className="input" aria-invalid={!!e[n]} aria-describedby={e[n] || hint ? `${n}-m` : undefined} {...f.register(n)} />{(e[n] || hint) && <p id={`${n}-m`} className={e[n] ? "mt-1 text-sm font-bold text-[#a8332b]" : "mt-1 text-sm text-soft"}>{(e[n]?.message as string) ?? hint}</p>}</div>;
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <h1 className="mb-6 text-3xl">{TX[mode][0]}</h1>
      {notice && <p className="rounded-xl bg-gunes-l p-3 font-bold">{notice}</p>}
      {mode === "kayit" && field("fullName", "Adınız ve soyadınız", "text", "name")}
      {mode !== "yenile" && field("email", "E-posta", "email", "email")}
      {mode !== "unuttum" && field("password", mode === "yenile" ? "Yeni şifre" : "Şifre", "password", mode === "giris" ? "current-password" : "new-password", mode === "giris" ? undefined : "En az 8 karakter")}
      {mode === "kayit" && <div><label className="flex gap-3"><input type="checkbox" className="mt-1 h-5 w-5 accent-nar" {...f.register("terms")} /><span><Link href="/kullanim-kosullari" target="_blank" className="font-bold text-nar underline">Kullanım koşullarını</Link> ve <Link href="/gizlilik" target="_blank" className="font-bold text-nar underline">gizlilik metnini</Link> okudum, kabul ediyorum.</span></label>{e.terms && <p className="mt-1 text-sm font-bold text-[#a8332b]">{e.terms.message as string}</p>}</div>}
      {err && <p role="alert" className="rounded-xl bg-nar-l p-3 font-bold text-nar-d">{err}</p>}
      <button className="btn btn-1 w-full text-lg" disabled={f.formState.isSubmitting}>{f.formState.isSubmitting ? "Lütfen bekleyin..." : TX[mode][1]}</button>
      <p className="pt-2 text-center text-soft">{mode === "giris" ? <><Link href="/sifremi-unuttum" className="font-bold text-nar">Şifremi unuttum</Link><span className="mx-2">·</span><Link href="/kayit" className="font-bold text-nar">Hesap oluştur</Link></> : mode !== "yenile" && <>Hesabınız var mı? <Link href="/giris" className="font-bold text-nar">Giriş yapın</Link></>}</p>
    </form>
  );
}
