import Link from "@/components/link";
import { ActivityList, type Row } from "@/components/studio-list";
import { StudioForm } from "@/components/studio";
import { aiReady } from "@/server/ai/run";
import { requireUser } from "@/server/auth";
import { LIST_COLS } from "@/server/studio";
import { db, must } from "@/server/supabase";
import { cx } from "@/lib/utils";
export const metadata = { title: "Etkinlik Stüdyosu" };
/** Üretim ve bir düzeltme denemesi tek istekte tamamlanır. */
export const maxDuration = 300;
const TABS = [["olustur", "Etkinlik oluştur"], ["etkinliklerim", "Etkinliklerim"], ["son", "Son oluşturduklarım"], ["pdf", "PDF materyallerim"]];
export default async function Page({ searchParams }: { searchParams: Promise<{ bolum?: string }> }) {
  const v = await requireUser(), b = (await searchParams).bolum, tab = TABS.some(([k]) => k === b) ? b! : "olustur"; let q = (await db()).from("activities").select(LIST_COLS).eq("user_id", v.profile.id); if (tab === "pdf") q = q.eq("has_printable", true);
  const [ready, rows] = await Promise.all([aiReady(), tab === "olustur" ? [] : q.order(tab === "son" ? "created_at" : "updated_at", { ascending: false }).limit(tab === "son" ? 10 : 100).then((r) => must(r) as unknown as Row[])]);
  return <div className="wrap py-8 sm:py-10">
    <header className="max-w-3xl"><p className="font-extrabold text-yaprak">Yapay Zekâ Etkinlik Stüdyosu</p><h1 className="mt-1 text-3xl sm:text-4xl">Hayalindeki etkinliği birlikte oluşturalım.</h1><p className="mt-2 text-lg text-soft">Yaş grubunu, konuyu ve etkinlik türünü seç. Minik Fikirler senin için Maarif Modeli ile ilişkilendirilmiş etkinlikler hazırlasın.</p></header>
    <nav aria-label="Stüdyo bölümleri" className="-mx-4 my-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">{TABS.map(([k, n]) => <Link key={k} href={`?bolum=${k}`} aria-current={k === tab ? "page" : undefined} className={cx("shrink-0 rounded-lg border px-3.5 py-2 font-extrabold", k === tab ? "border-yaprak bg-yaprak text-white" : "border-line bg-card hover:border-yaprak")}>{n}</Link>)}<Link href="/panel/favoriler" className="shrink-0 rounded-lg border border-line bg-card px-3.5 py-2 font-extrabold hover:border-yaprak">Favorilerim ve kaydettiklerim</Link></nav>
    {tab === "olustur" ? <StudioForm ready={ready} premium={v.premium} /> : rows.length ? <ActivityList rows={rows} base="/panel/etkinlik-studyosu" /> : <div className="card p-8 text-center"><p className="text-lg font-extrabold">{tab === "pdf" ? "Yazdırılabilir materyali olan etkinliğiniz yok" : "Henüz etkinliğiniz yok"}</p><p className="mt-1 text-soft">Birkaç seçimle ilk etkinliğinizi hazırlayabilirsiniz.</p><Link href="?bolum=olustur" className="btn btn-1 mt-4">Etkinlik oluştur</Link></div>}
    {tab === "pdf" && <p className="mt-4"><Link href="/panel/indirmeler" className="font-extrabold text-nar hover:underline">Kütüphaneden indirdiklerim</Link></p>}
    <p className="mt-6 text-sm text-soft">Etkinlikleriniz siz uzman onayına gönderene kadar yalnızca size görünür. Yapay zekâ metinleri taslaktır; uygulamadan önce kontrol edin. Resmî öğrenme çıktıları yalnızca doğrulanmış program kayıtlarından seçilir. minikfikirler bağımsız bir hizmettir, Bakanlık onayı taşımaz.</p>
  </div>;
}
