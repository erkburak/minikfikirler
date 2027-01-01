import { listGames } from "@/server/games";
import { UCRETSIZ_CIZIM } from "@/scene/cizimler";
import { TEMA_SAYFALARI } from "@/scene/tema-seti";
import Link from "@/components/link";
import { Check } from "lucide-react";
import { PageHead } from "@/components/ui";
import { sayfaSeo } from "@/lib/seo";
import { getViewer } from "@/server/auth";
import { ING_KAT } from "@/content/ingilizce";
import { masallar } from "@/server/masal";
import { db, must } from "@/server/supabase";
import { getSettings } from "@/server/system";
import { fmtTL, waPremium } from "@/lib/utils";
import { WaDugme } from "@/components/wa";
import { providerWithSecrets } from "@/server/payments";
export const metadata = sayfaSeo("/fiyatlandirma");
const L = ({ items }: { items: string[] }) => <ul className="my-6 space-y-2.5">{items.map((x) => <li key={x} className="flex gap-2.5"><Check size={20} className="mt-0.5 shrink-0 text-yaprak" />{x}</li>)}</ul>;
const acikSayfa = TEMA_SAYFALARI.filter((p) => p.acik).length;
export default async function Page() {
  const [v, st, games, lab, masal, plans] = await Promise.all([getViewer(), getSettings(), listGames(), listGames({}, "laboratuvar"), masallar(), (await db()).from("membership_plans").select("*").order("sort")]), l = st.ucretsiz_limitler, ucretsizMasal = masal.filter((c) => !c.is_premium).length, odeme = !!(st.odeme.saglayici && (await providerWithSecrets(st.odeme.saglayici))), wa = st.site.whatsapp;
  return <div className="wrap max-w-5xl py-10"><PageHead title="Üyelik" desc="Ücretsiz başlayın. Daha fazlasına ihtiyaç duyduğunuzda Premium'a geçin." /><div className="grid gap-6 md:grid-cols-2">
    <section className="card flex flex-col p-7"><h2 className="text-2xl">Ücretsiz</h2><p className="mt-1 text-3xl font-extrabold">{fmtTL(0)}</p><L items={["Ücretsiz etkinlikleri ve çalışma sayfalarını indirme", ...(ucretsizMasal ? [`${ucretsizMasal} sesli ve resimli masal`] : []), ...games.filter((g) => !g.is_premium).slice(0, 2).map((g) => (g.cat_slug === ING_KAT ? `${g.name} (İngilizce oyun)` : g.name)), `Her temada ${acikSayfa} hazır sayfa ve beş günlük akış`, `Tasarla: ${l.user_designs ?? 3} tasarım, tüm yazı tipleri ve şekiller, ${UCRETSIZ_CIZIM.size} çizim`, `${l.plans ?? 5} plan, ${l.teacher_documents ?? 5} evrak, ${l.user_stories ?? 3} hikâye`, "Ailelerin dolduracağı evrakları sınırsız yazdırma", "Her laboratuvar etkinliğinin ilk örnek sayfası", `Uzman onayına gönderebileceğiniz ${l.activities ?? 5} etkinlik`, "Maarif Modeli keşfi ve favoriler"]} /><Link href={v ? "/panel" : "/kayit"} className="btn btn-2 mt-auto">{v ? "Panelime dön" : "Ücretsiz başla"}</Link></section>
    {must(plans).map((p) => <section key={p.id} className="card flex flex-col !border-2 !border-nar p-7"><h2 className="text-2xl">{p.name}</h2><p className="mt-1 text-3xl font-extrabold">{fmtTL(p.price_kurus)} <span className="text-lg text-soft">/ {p.interval_months === 1 ? "ay" : `${p.interval_months} ay`}</span></p><L items={[`${games.length} akıllı tahta oyunu ve ${lab.length} laboratuvar etkinliğinin tamamı`, ...(masal.length ? [`${masal.length} resimli masal: tahtada okuma, masal kitabı ve rehberi`] : []), `Her temanın ${TEMA_SAYFALARI.length} hazır sayfası: indirme ve stüdyoda düzenleme`, "Kendi akıllı tahta oyununuzu hazırlama", "Uzman onaylı Premium etkinlikler ve PDF’leri", "Tasarla: sınırsız tasarım, tüm çizimler, sahneler ve büyük boy pano", `Yapay Zekâ Etkinlik Stüdyosu ve yardımcı (günde ${st.ai_limitler.kullanici_gunluk} kullanım)`, "Sınırsız plan, evrak ve hikâye", "İzin ve veli formlarını her çocuğun adıyla tek seferde yazdırma", "Otomatik yenileme yok, kart saklanmaz"]} /><div className="mt-auto grid gap-2.5">{(odeme || !wa) && <Link href={v ? "/panel/uyelik" : "/kayit"} className="btn btn-1">Premium&apos;a geç</Link>}{wa && <WaDugme href={waPremium(wa, `${p.name}, ${fmtTL(p.price_kurus)}`)}>WhatsApp&apos;tan Premium üye ol</WaDugme>}{wa && !v && <p className="text-sm text-soft">Premium sitedeki hesabınıza tanımlanır. Hesabınız yoksa önce <Link href="/kayit" className="font-bold text-nar underline">ücretsiz üye olun</Link>, sonra WhatsApp&apos;tan yazın.</p>}</div></section>)}
  </div></div>;
}
