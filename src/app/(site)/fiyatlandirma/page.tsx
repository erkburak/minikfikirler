import type { Metadata } from "next";
import { listGames } from "@/server/games";
import Link from "next/link";
import { Check } from "lucide-react";
import { PageHead } from "@/components/ui";
import { getViewer } from "@/server/auth";
import { db, must } from "@/server/supabase";
import { getSettings } from "@/server/system";
import { fmtTL } from "@/lib/utils";
export const metadata: Metadata = { title: "Üyelik ve Fiyatlandırma", description: "Ücretsiz başlayın, ihtiyaç duyduğunuzda Premium'a geçin. Üyelik kendiliğinden yenilenmez.", alternates: { canonical: "/fiyatlandirma" } };
const L = ({ items }: { items: string[] }) => <ul className="my-6 space-y-2.5">{items.map((x) => <li key={x} className="flex gap-2.5"><Check size={20} className="mt-0.5 shrink-0 text-yaprak" />{x}</li>)}</ul>;
export default async function Page() {
  const [v, st, games, plans] = await Promise.all([getViewer(), getSettings(), listGames(), (await db()).from("membership_plans").select("*").order("sort")]), l = st.ucretsiz_limitler;
  return <div className="wrap max-w-5xl py-10"><PageHead title="Üyelik" desc="Ücretsiz başlayın. Daha fazlasına ihtiyaç duyduğunuzda Premium'a geçin." /><div className="grid gap-6 md:grid-cols-2">
    <section className="card flex flex-col p-7"><h2 className="text-2xl">Ücretsiz</h2><p className="mt-1 text-3xl font-extrabold">{fmtTL(0)}</p><L items={["Ücretsiz içerikleri indirme", `${l.plans ?? 5} plan, ${l.user_designs ?? 3} tasarım, ${l.teacher_documents ?? 5} evrak`, `${games.filter((g) => !g.is_premium).length} akıllı tahta oyunu, ${l.user_games ?? 3} kendi oyununuz`, `Uzman onayına gönderebileceğiniz ${l.activities ?? 5} etkinlik`, "Favoriler ve kişisel çalışma alanı"]} /><Link href={v ? "/panel" : "/kayit"} className="btn btn-2 mt-auto">{v ? "Panelime dön" : "Ücretsiz başla"}</Link></section>
    {must(plans).map((p) => <section key={p.id} className="card flex flex-col !border-2 !border-nar p-7"><h2 className="text-2xl">{p.name}</h2><p className="mt-1 text-3xl font-extrabold">{fmtTL(p.price_kurus)} <span className="text-lg text-soft">/ {p.interval_months === 1 ? "ay" : `${p.interval_months} ay`}</span></p><L items={[`Yapay Zekâ Etkinlik Stüdyosu ve yardımcı (günde ${st.ai_limitler.kullanici_gunluk} kullanım)`, "Premium olarak yayımlanan tüm içerikler ve PDF'ler", "Sınırsız plan, tasarım, evrak, hikâye ve etkinlik", "Sınırsız kendi akıllı tahta oyununuz", "Otomatik yenileme yok, kart saklanmaz"]} /><Link href={v ? "/panel/uyelik" : "/kayit"} className="btn btn-1 mt-auto">Premium&apos;a geç</Link></section>)}
  </div></div>;
}
