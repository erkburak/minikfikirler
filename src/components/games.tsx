import Link from "next/link";
import { ArrowRight, Clock, Lock, Maximize, SlidersHorizontal } from "lucide-react";
import { gameHref, LAB_BASE } from "@/games/href";
import { LAB_TUR } from "@/games/lab";
import { ING_KAT, ING_YOL } from "@/content/ingilizce";
import { OYUN_ALANLARI } from "@/content/types";
import { AGES, cx } from "@/lib/utils";
import { getViewer } from "@/server/auth";
import { gameApprovals, gameFavIds, getGameCats, listGames, type GameCategory, type GameFilters, type GameModule, type GameRow } from "@/server/games";
import { activeVersion, getOutcomes } from "@/server/maarif";
import type { SP } from "./explore";
import { GameFav } from "./games-client";
import { OyunEkrani } from "./oyun-ekrani";
import { Badge, Empty } from "./ui";

export const ageRange = (a: string[]) => { const l = [...a].sort(); return l.length ? `${l[0].split("-")[0]}–${l.at(-1)!.split("-")[1]} ay` : "Yaş belirtilmedi"; };
export const LEVEL: Record<string, string> = { ayarlanir: "Kolay, orta, zor", kolay: "Kolay", orta: "Orta", zor: "Zor" };
export function GameCard({ g, fav, signedIn, ok }: { g: GameRow; fav: boolean; signedIn: boolean; ok?: boolean }) {
  const href = gameHref(g), lab = g.module === "laboratuvar";
  return <article className="group flex flex-col rounded-3xl p-3 pb-4 transition hover:shadow-lift" style={{ background: g.color }}>
    <Link href={href} tabIndex={-1} aria-hidden className="block overflow-hidden rounded-2xl"><OyunEkrani g={g} className="transition duration-300 group-hover:scale-[1.03]" /></Link>
    <div className="flex flex-1 flex-col px-2 pt-3"><h3 className="text-xl"><Link href={href} className="hover:text-nar-d">{g.name}</Link></h3><p className="text-sm">{g.summary}</p>
    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold"><span>{ageRange(g.age_groups)}</span>{g.skill_area && <span>{g.skill_area}</span>}{g.duration_min && <span className="flex items-center gap-1"><Clock size={14} aria-hidden />{g.duration_min} dk</span>}</p><p className="text-sm">{lab ? (g.is_premium ? "Tahtada Premium, ilk sayfası ücretsiz" : "Tahtada ve kâğıtta") : `Zorluk: ${LEVEL[g.difficulty]}`}</p>
    {(g.is_premium || ok || !lab) && <p className="mt-2 flex flex-wrap gap-1.5">{g.is_premium ? <Badge tone="gunes"><Lock size={12} />Premium</Badge> : !lab && <Badge tone="yaprak">Ücretsiz</Badge>}{ok && <Badge tone="yaprak">Maarif Modeli ile eşleştirilmiştir</Badge>}</p>}
    <div className="mt-auto flex items-center justify-between gap-1 pt-4">{lab ? <Link href={href} className="btn btn-1 btn-s" aria-label={`${g.name}: etkinliği aç`}>Etkinliği aç<ArrowRight size={17} /></Link> : <Link href={`${href}?tam=1`} className="btn btn-1 btn-s" aria-label={`${g.name}: tam ekran başlat`}><Maximize size={17} />Tam ekran başlat</Link>}<GameFav id={g.id} name={g.name} fav={fav} signedIn={signedIn} /></div></div></article>;
}
export const GameGrid = ({ items, favs, signedIn, ok }: { items: GameRow[]; favs: Set<string>; signedIn: boolean; ok?: Map<string, string[]> }) => <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{items.map((g) => <GameCard key={g.id} g={g} fav={favs.has(g.id)} signedIn={signedIn} ok={ok?.has(g.slug)} />)}</div>;
/** Ortak süzgeç. Seçimler adreste durur; bağlantı paylaşılabilir. */
export async function GameExplorer({ base, sp, cat, mod = "tahta" }: { base: string; sp: SP; cat?: GameCategory; mod?: GameModule }) {
  const lab = mod === "laboratuvar", root = lab ? LAB_BASE : "/akilli-tahta", ad = lab ? "etkinlik" : "oyun";
  const raw = await sp, g = (k: string) => { const v = raw[k]; return (Array.isArray(v) ? v[0] : v)?.slice(0, 100) || undefined; }, keys = ["yas", "sure", "zorluk", "alan", "kavram", "cikti", "erisim", "onay", "tur"] as const;
  const f: GameFilters = { q: g("q"), kategori: cat?.slug, ...Object.fromEntries(keys.map((k) => [k, g(k)])) }, [items, all, cats, favs, v, ok, ver] = await Promise.all([listGames(f, mod), listGames({}, mod), getGameCats(mod), gameFavIds(), getViewer(), gameApprovals(), activeVersion()]);
  const used = new Set([...ok.values()].flat()), outs = ver && used.size ? (await getOutcomes(ver.id)).outcomes.filter((o) => used.has(o.id)) : [], active = keys.filter((k) => g(k)).length, tags = [...new Set((cat ? all.filter((x) => x.category_id === cat.id) : all).flatMap((x) => x.tags))].sort((a, b) => a.localeCompare(b, "tr"));
  const sel = (name: string, label: string, opts: [string, string][]) => <div key={name}><label className="label" htmlFor={`f-${name}`}>{label}</label><select id={`f-${name}`} name={name} defaultValue={g(name) ?? ""} className="input"><option value="">Tümü</option>{opts.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></div>;
  return <>
    <nav aria-label={lab ? "Etkinlik kategorileri" : "Oyun kategorileri"} className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">{[{ slug: "", name: lab ? "Tüm etkinlikler" : "Tüm oyunlar", id: "" }, ...cats.filter((c) => all.some((x) => x.category_id === c.id))].map((c) => <Link key={c.slug} href={c.slug === ING_KAT ? ING_YOL : c.slug ? `${root}/${c.slug}` : root} aria-current={c.id === (cat?.id ?? "") ? "page" : undefined} className={cx("shrink-0 rounded-lg border px-3 py-1.5 text-sm font-extrabold", c.id === (cat?.id ?? "") ? "border-nar bg-nar text-white" : "border-line bg-card hover:border-nar hover:text-nar")}>{c.name}</Link>)}</nav>
    <form action={base} className="card mb-6 p-4"><div className="flex gap-2"><label className="flex-1"><span className="sr-only">{lab ? "Etkinlik ara" : "Oyun ara"}</span><input type="search" name="q" defaultValue={g("q")} maxLength={80} placeholder="Örüntü, sayma, duygu..." className="input" /></label><button className="btn btn-1">Ara</button></div>
      <details className="mt-3" open={active > 0}><summary className="inline-flex items-center gap-2 rounded-lg py-1.5 font-extrabold text-soft hover:text-nar"><SlidersHorizontal size={18} />Filtreler{active > 0 && ` (${active})`}</summary><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{sel("yas", "Yaş grubu", Object.entries(AGES))}{sel("alan", "Öğrenme alanı", OYUN_ALANLARI.map((a) => [a, a]))}{sel("kavram", "Kavram", tags.map((t) => [t, t]))}{sel("sure", "Süre", [["kisa", "8 dakikaya kadar"], ["uzun", "8 dakikadan uzun"]])}{lab ? sel("tur", "Etkinlik türü", Object.values(LAB_TUR).map((t) => [t, t[0].toLocaleUpperCase("tr") + t.slice(1)])) : sel("zorluk", "Zorluk", [["kolay", "Kolay"], ["orta", "Orta"], ["zor", "Zor"]])}{all.some((x) => x.is_premium) && all.some((x) => !x.is_premium) && sel("erisim", "Erişim", [["ucretsiz", "Ücretsiz"], ["premium", "Premium"]])}{sel("onay", "Maarif Modeli eşleştirmesi", [["onayli", "Uzman onaylı"], ["onaysiz", "Henüz onaylanmadı"]])}{outs.length > 0 && sel("cikti", "Öğrenme çıktısı", outs.map((o) => [o.id, `${o.title.slice(0, 90)} (${o.code})`]))}</div><div className="mt-4 flex gap-2"><button className="btn btn-1 btn-s">Uygula</button><Link href={base} className="btn btn-3 btn-s">Temizle</Link></div></details></form>
    <p className="mb-4 font-bold text-soft" role="status">{items.length} {ad}</p>
    {items.length ? <GameGrid items={items} favs={favs} signedIn={!!v} ok={ok} /> : <Empty minik="buyutec" title={`Bu aramaya uygun ${ad} yok`} desc="Filtrelerden birini kaldırın veya kendi oyununuzu hazırlayın."><Link href={root} className="btn btn-1">{lab ? "Tüm etkinlikler" : "Tüm oyunlar"}</Link><Link href="/panel/oyunlarim" className="btn btn-2">Kendi oyunumu oluştur</Link></Empty>}
  </>;
}
