import { PageHead } from "@/components/ui";
import { BroadcastForm } from "@/components/admin";
import { requireStaff } from "@/server/auth";
import { db, must } from "@/server/supabase";
import { secretsReady } from "@/server/system";
import { fmtTL } from "@/lib/utils";
export default async function Page() {
  const v = await requireStaff(); if (v.profile.role !== "admin") return <PageHead title="Hoş geldiniz" desc="Soldaki menüden içerik, tema ve eşleştirmeleri düzenleyebilirsiniz." />;
  const s = must(await (await db()).rpc("admin_stats")) as Record<string, number>, G: [string, [string, string | number][]][] = [["Kullanıcılar", [["Toplam", s.kullanici], ["Son 30 günde kayıt", s.yeni_30], ["Premium", s.premium], ["Ücretli etkin abonelik", s.ucretli]]], ["İçerik", [["Yayında", s.icerik], ["Örnek (demo) kayıt", s.demo], ["Bugünkü indirme", s.indirme_bugun], ["Bu ayki indirme", s.indirme_ay]]], ["Gelir ve yapay zekâ", [["Bu ayki gelir", fmtTL(s.gelir_ay_kurus)], ["Bugünkü AI kullanımı", s.ai_bugun], ["Bu ayki AI kullanımı", s.ai_ay], ["Bugünkü / aylık AI maliyeti", `$${Number(s.ai_maliyet_bugun).toFixed(2)} / $${Number(s.ai_maliyet_ay).toFixed(2)}`]]]];
  return <><PageHead title="Genel bakış" />{!secretsReady() && <p className="mb-6 rounded-xl bg-gunes-l p-4"><b>Sunucu anahtarları eksik.</b> Ödeme, yapay zekâ ve e-posta için SUPABASE_SECRET_KEY ve APP_ENCRYPTION_KEY tanımlanmalı.</p>}<div className="grid gap-6 xl:grid-cols-3">{G.map(([t, l]) => <section key={t} className="card p-5"><h2 className="text-xl">{t}</h2><dl className="mt-2 divide-y divide-line">{l.map(([k, n]) => <div key={k} className="flex justify-between py-2.5"><dt className="text-soft">{k}</dt><dd className="font-extrabold tabular-nums">{n}</dd></div>)}</dl></section>)}</div><div className="mt-6 max-w-xl"><BroadcastForm /></div></>;
}
