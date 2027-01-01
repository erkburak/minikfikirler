import { ProposeButton } from "@/components/studio";
import Link from "@/components/link";
import { Grid } from "@/components/content";
import { StoryNew } from "@/components/story";
import { RowActions } from "@/components/work";
import { PageHead } from "@/components/ui";
import { favoriteIds, listContents } from "@/server/contents";
import { db, must } from "@/server/supabase";
import { fmtDate } from "@/lib/utils";
export const metadata = { title: "Hikâye Stüdyosu" };
export default async function Page() {
  const [r, lib, favs] = await Promise.all([(await db()).from("user_stories").select("id,title,is_ai,updated_at").order("updated_at", { ascending: false }).limit(60), listContents({ tur: "hikaye", limit: 8 }), favoriteIds()]), rows = must(r) as { id: string; title: string; is_ai: boolean; updated_at: string }[];
  return <div className="wrap py-8"><PageHead minik="kitap" title="Hikâye Stüdyosu" desc="Sınıfınıza özel bir hikâye hazırlayın, tahtada sayfa sayfa okuyun veya PDF olarak yazdırın." /><StoryNew />{rows.length > 0 && <><h2 className="mb-3 mt-10 text-2xl">Hikâyelerim</h2><ul className="card divide-y divide-line">{rows.map((x) => <li key={x.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5"><Link href={`/panel/hikaye-studyosu/${x.id}`} className="min-w-52 flex-1 font-extrabold hover:text-nar">{x.title}<span className="block text-sm font-normal text-soft">{fmtDate(x.updated_at)}{x.is_ai && ", yapay zekâ taslağı"}</span></Link><ProposeButton kind="hikaye" id={x.id} className="btn btn-2 btn-s">Yayına öner</ProposeButton><RowActions table="user_stories" id={x.id} title={x.title} href={`/panel/hikaye-studyosu/${x.id}`} /></li>)}</ul></>}<h2 className="mb-4 mt-12 text-2xl">Hazır hikâyeler</h2><Grid items={lib.items} favs={favs} signedIn /></div>;
}
