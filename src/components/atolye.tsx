import Link from "next/link";
import { listContents, type Card, type Category } from "@/server/contents";
import type { Approved } from "@/server/maarif";
import { ING_KAT, ING_YOL } from "@/content/ingilizce";
import { listGames } from "@/server/games";
import { masallar } from "@/server/masal";
import { PRINTABLE, type ContentBody } from "@/content/types";
import { AGES, cx } from "@/lib/utils";
import { Cover } from "./content";
import { catHref } from "./explore";
import { Badge } from "./ui";

const HUBS = [["/akilli-tahta", "Akıllı tahta"], [ING_YOL, "İngilizce oyunlar"], ["/masallar", "Masallar"], ["/kavram-ve-dikkat", "Kavram ve dikkat"], ["/sinif-panosu", "Sınıf panosu"], ["/yazdirilabilir-materyaller", "Yazdırılabilir materyaller"]] as const;
/** “Sınıfta Kullan” grubunun merkezleri arasında geçiş */
/** Yayında masal ya da İngilizce oyun yoksa bağlantısı gösterilmez. */
export async function HubNav({ at }: { at: (typeof HUBS)[number][0] }) { const [m, g] = await Promise.all([masallar(), listGames({ kategori: ING_KAT })]), l = HUBS.filter(([h]) => h === at || (h === "/masallar" ? m.length > 0 : h === ING_YOL ? g.length > 0 : true)); return <nav aria-label="Sınıfta kullan" className="-mx-4 mb-6 flex gap-2 flex-wrap px-4 sm:mx-0 sm:px-0">{l.map(([h, n]) => <Link key={h} href={h} aria-current={h === at ? "page" : undefined} className={cx("btn btn-s shrink-0", h === at ? "btn-1" : "btn-2")}>{n}</Link>)}</nav>; }

/** Her tür için o türden bir materyalin ön izlemesi. İçeriği olmayan tür gösterilmez. */
export async function TypeTiles({ cats }: { cats: Category[] }) {
  const rows = (await Promise.all(cats.map(async (c) => ({ c, r: await listContents({ kategori: c.slug, turler: PRINTABLE, limit: 1 }) })))).filter((x) => x.r.total);
  return <ul className="mb-10 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">{rows.map(({ c, r }) => <li key={c.id}><Link href={catHref(c)} className="card group flex h-full flex-col overflow-hidden hover:shadow-lift"><Cover c={r.items[0]} /><span className="flex flex-1 flex-col px-3 py-2.5"><span className="font-extrabold leading-snug group-hover:text-nar">{c.name}</span>{r.total > 1 && <span className="mt-auto text-sm text-soft">{r.total} materyal</span>}</span></Link></li>)}</ul>;
}

/** Onaysız eşleştirme taslak olarak belirtilir; içeriği gösterilmez. */
const Outcomes = ({ a, state }: { a: Approved | null; state: string | null }) => a?.outcomes.length ? <><Badge tone="yaprak">Maarif Modeli ile eşleştirilmiştir</Badge><ul className="mt-2 space-y-1">{a.outcomes.map((o) => <li key={o.id}>{o.title} <span className="whitespace-nowrap text-sm text-soft">{o.code}</span></li>)}</ul></>
  : state && state !== "onaylandi" ? <><Badge tone="gunes">Taslak</Badge><p className="mt-1.5">{state === "revizyon" ? "Eşleştirme uzman incelemesinden döndü, düzeltiliyor." : "Eşleştirme hazırlandı ama uzman onayı bekliyor."} Onaylanana kadar öğrenme çıktısı burada gösterilmez.</p></>
  : <p>Bu materyal henüz bir öğrenme çıktısıyla eşleştirilmedi. Planınızda uygun çıktıyı siz seçebilirsiniz.</p>;
export function UsageGuide({ c, b, approved, state }: { c: Card; b?: ContentBody; approved: Approved | null; state: string | null }) {
  const Q = (t: string, x: React.ReactNode) => <div className="py-4"><h3 className="text-lg">{t}</h3><div className="mt-1.5">{x}</div></div>;
  return <section className="mt-8"><h2 className="text-2xl">Eğitimsel kullanım önerisi</h2><div className="mt-2 divide-y divide-line border-y border-line">
    {Q("Hangi yaş grubunda kullanılabilir?", <p>{c.age_groups.map((a) => AGES[a] ?? a).join(", ")}</p>)}
    {Q("Hangi öğrenme alanıyla ilişkilidir?", <p>{c.skill_area ?? "Belirli bir alana bağlı değil."}</p>)}
    {Q("Hangi öğrenme çıktılarıyla eşleştirildi?", <Outcomes a={approved} state={state} />)}
    {!!b?.adimlar?.length && Q("Sınıfta nasıl uygulanabilir?", <ol className="list-decimal space-y-1.5 pl-5 marker:font-extrabold marker:text-nar">{b.adimlar.map((x, i) => <li key={i}>{x}</li>)}</ol>)}
    {!!b?.sorular?.length && Q("Çocuklarla hangi sorular konuşulabilir?", <ul className="list-disc space-y-1.5 pl-5 marker:text-nar">{b.sorular.map((x, i) => <li key={i}>{x}</li>)}</ul>)}
    {b?.fiziksel && Q("Hangi fiziksel etkinlikle desteklenebilir?", <p>{b.fiziksel}</p>)}
  </div></section>;
}
