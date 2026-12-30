import Link from "next/link";
import { Minik } from "@/components/minik";
import { PageHead } from "@/components/ui";
import { MASAL_TURU } from "@/content/masal";
import { KIT_TURU } from "@/content/minik-atolye";
import { BroadcastForm } from "@/components/admin";
import { requireStaff } from "@/server/auth";
import { db, must } from "@/server/supabase";
import { secretsReady } from "@/server/system";
import { fmtTL } from "@/lib/utils";
export default async function Page() {
  const v = await requireStaff(); if (v.profile.role !== "admin") return <PageHead title="Hoş geldiniz" desc="Soldaki menüden içerik, tema ve eşleştirmeleri düzenleyebilirsiniz." />;
  const s = must(await (await db()).rpc("admin_stats")) as Record<string, number>, G: [string, [string, string | number][]][] = [["Kullanıcılar", [["Toplam", s.kullanici], ["Son 30 günde kayıt", s.yeni_30], ["Premium", s.premium], ["Ücretli etkin abonelik", s.ucretli]]], ["İçerik", [["Yayında", s.icerik], ["Örnek (demo) kayıt", s.demo], ["Bugünkü indirme", s.indirme_bugun], ["Bu ayki indirme", s.indirme_ay]]], ["Gelir ve yapay zekâ", [["Bu ayki gelir", fmtTL(s.gelir_ay_kurus)], ["Bugünkü AI kullanımı", s.ai_bugun], ["Bu ayki AI kullanımı", s.ai_ay], ["Bugünkü / aylık AI maliyeti", `$${Number(s.ai_maliyet_bugun).toFixed(2)} / $${Number(s.ai_maliyet_ay).toFixed(2)}`]]]];
  const { count: bekleyen } = await (await db()).from("contents").select("id", { count: "exact", head: true }).eq("material_type", KIT_TURU).eq("status", "yayina-hazir");
  const { count: masal } = await (await db()).from("contents").select("id", { count: "exact", head: true }).eq("material_type", MASAL_TURU).eq("status", "yayina-hazir");
  return <><PageHead title="Genel bakış" />{!!masal && <Link href="/yonetim/masallar" className="card mb-6 flex flex-wrap items-center gap-x-5 gap-y-3 bg-lila-l p-5 hover:shadow-lift"><Minik d="kitap" className="h-20" /><span className="flex-1"><span className="block text-xl font-extrabold">{masal} masal onayınızı bekliyor</span><span>Okuyun, dinleyin, isterseniz düzeltin; beğendiklerinizi yayına alın.</span></span><span className="btn btn-1">Masalları incele</span></Link>}{!!bekleyen && <Link href="/yonetim/atolye" className="card mb-6 flex flex-wrap items-center gap-x-5 gap-y-3 bg-gunes-l p-5 hover:shadow-lift"><Minik d="makas" className="h-20" /><span className="flex-1"><span className="block text-xl font-extrabold">{bekleyen} Minik Atölye seti onayınızı bekliyor</span><span>Resimlerine ve kalıplarına bakın, beğendiklerinizi yayına alın.</span></span><span className="btn btn-1">Setleri incele</span></Link>}{!secretsReady() && <p className="mb-6 rounded-xl bg-gunes-l p-4"><b>Sunucu anahtarları eksik.</b> Ödeme, yapay zekâ ve e-posta için SUPABASE_SECRET_KEY ve APP_ENCRYPTION_KEY tanımlanmalı.</p>}<div className="grid gap-6 xl:grid-cols-3">{G.map(([t, l]) => <section key={t} className="card p-5"><h2 className="text-xl">{t}</h2><dl className="mt-2 divide-y divide-line">{l.map(([k, n]) => <div key={k} className="flex justify-between py-2.5"><dt className="text-soft">{k}</dt><dd className="font-extrabold tabular-nums">{n}</dd></div>)}</dl></section>)}</div><div className="mt-6 max-w-xl"><BroadcastForm /></div></>;
}
