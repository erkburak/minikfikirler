import Link from "./link";
import { Play } from "lucide-react";
import { ING_KAT, ING_YOL } from "@/content/ingilizce";
import { listGames } from "@/server/games";
import { Minik } from "./minik";
import { OyunEkrani } from "./oyun-ekrani";

/** Ana sayfa ve paneldeki tanıtım. Yayında İngilizce oyun yoksa hiç görünmez. */
export async function IngilizceSeridi({ className, premium }: { className?: string; premium?: boolean }) {
  const l = await listGames({ kategori: ING_KAT }); if (!l.length) return null; const acik = l.find((g) => !g.is_premium);
  return <section className={className}><div className="grid items-center gap-7 rounded-3xl bg-deniz-l p-5 sm:p-8 lg:grid-cols-[1fr_1.3fr]">
    <div className="min-w-0"><div className="flex items-end gap-4"><Minik d="sevin" className="h-20 sm:h-24" /><h2 className="text-2xl sm:text-3xl">Okul öncesi İngilizce oyunlar</h2></div><p className="mt-3 text-lg">Minik yönergeyi Türkçe söyler, sözü İngilizce öğretir. Parmak sayma şarkısı, renkler, hayvanlar, duygular ve bütün sınıfın ayağa kalktığı hareket oyunları.</p>
      <div className="mt-5 flex flex-wrap gap-2"><Link href={ING_YOL} className="btn btn-1">{l.length} İngilizce oyunu görün</Link>{acik && !premium && <Link href={`/oyunlar/${acik.slug}?tam=1`} className="btn btn-2 max-w-full !whitespace-normal"><Play size={18} fill="currentColor" className="shrink-0" />{acik.name}: ücretsiz deneyin</Link>}</div></div>
    <ul className="grid grid-cols-2 gap-3 sm:gap-4">{l.slice(0, 4).map((g) => <li key={g.slug}><Link href={`/oyunlar/${g.slug}`} className="group block overflow-hidden rounded-2xl bg-card shadow-paper transition hover:shadow-lift"><OyunEkrani g={g} /><span className="block px-3 py-2.5 font-extrabold leading-snug group-hover:text-nar-d">{g.name}</span></Link></li>)}</ul></div></section>;
}
