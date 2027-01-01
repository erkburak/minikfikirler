import Link from "@/components/link";
import { NewGame } from "@/components/game-editor";
import { ArtSvg, PremiumKutu } from "@/components/art-svg";
import { PageHead } from "@/components/ui";
import { RowActions } from "@/components/work";
import { CUSTOM_KINDS, type CustomKind } from "@/games/custom";
import { AGES, fmtDate } from "@/lib/utils";
import { requireUser } from "@/server/auth";
import { db, must } from "@/server/supabase";
import { getSettings } from "@/server/system";
export const metadata = { title: "Oyunlarım" };
export default async function Page() {
  const v = await requireUser("/panel/oyunlarim"), acik = v.premium || (await getSettings()).ucretsiz_limitler.user_games !== 0, rows = must(await (await db()).from("user_games").select("id,kind,title,age_group,updated_at").order("updated_at", { ascending: false }).limit(200)) as { id: string; kind: CustomKind; title: string; age_group: string | null; updated_at: string }[];
  return <div className="wrap py-8"><PageHead title="Kendi oyunumu oluştur" desc="Bir tür seçin, görsellerinizi ekleyin, tahtada sınıfça oynayın. Hazırladığınız oyunları yalnızca siz görürsünüz."><Link href="/akilli-tahta" className="btn btn-2">Hazır oyunlar</Link></PageHead>{acik ? <NewGame /> : <PremiumKutu signedIn art="top" title="Kendi oyununuzu hazırlamak Premium'da" desc="Kendi fotoğraf ve seslerinizle hafıza, eşleştirme, sıralama gibi oyunlar hazırlayıp tahtada sınıfça oynayabilirsiniz." />}
    {rows.length > 0 && <><h2 className="mb-3 mt-10 text-2xl">Oyunlarım</h2><ul className="card divide-y divide-line">{rows.map((x) => <li key={x.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5"><ArtSvg art={CUSTOM_KINDS[x.kind].art} className="h-10 w-10" /><Link href={`/panel/oyunlarim/${x.id}`} className="min-w-52 flex-1 font-extrabold hover:text-nar">{x.title}<span className="block text-sm font-normal text-soft">{CUSTOM_KINDS[x.kind].ad}{x.age_group && `, ${AGES[x.age_group] ?? x.age_group}`}, {fmtDate(x.updated_at)}</span></Link><RowActions table="user_games" id={x.id} title={x.title} href={`/panel/oyunlarim/${x.id}`} /></li>)}</ul></>}</div>;
}
