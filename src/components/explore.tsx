import Link from "next/link";
import { getViewer } from "@/server/auth";
import { favoriteIds, getCategories, getThemes, listContents, printableTags, type Category, type Filters } from "@/server/contents";
import { BOYAMA_TURU } from "@/content/boyama";
import { boyamaVar } from "@/server/boyama";
import { MATERIAL_TYPES, PRINTABLE, SKILL_AREAS } from "@/content/types";
import { AGES, cx } from "@/lib/utils";
import { SlidersHorizontal } from "lucide-react";
import { Grid } from "./content";
import { Empty } from "./ui";

export type SP = Promise<Record<string, string | string[] | undefined>>;
const DAYS = ["29 Ekim Cumhuriyet Bayramı", "10 Kasım Atatürk'ü Anma", "24 Kasım Öğretmenler Günü", "Yerli Malı Haftası", "23 Nisan Ulusal Egemenlik ve Çocuk Bayramı", "Orman Haftası", "Hayvanları Koruma Günü", "Dünya Çocuk Hakları Günü"];
/** Kategori adresi, kategorinin ait olduğu bölüme göre kanoniktir. */
export const catHref = (c: Pick<Category, "section" | "slug">) => (c.slug === "egitim-planlari" ? "/planlar" : c.slug === c.section || c.slug === "okul-oncesi-etkinlikleri" ? `/${c.slug}` : `/${c.section}/${c.slug}`);

export async function Explore({ base, sp, fixed = {}, cat, atolye }: { base: string; sp: SP; fixed?: Filters; cat?: Category; atolye?: boolean }) {
  const raw = await sp, g = (k: string) => { const v = raw[k]; return (Array.isArray(v) ? v[0] : v)?.slice(0, 100) || undefined; };
  const page = Math.min(500, Math.max(1, Math.floor(Number(g("sayfa"))) || 1)), f: Filters = { q: g("q"), yas: g("yas"), alan: g("alan"), tema: g("tema"), tur: g("tur"), sure: g("sure"), gun: g("gun"), erisim: g("erisim"), sirala: g("sirala"), onay: g("onay"), cikti: /^[0-9a-f-]{36}$/i.test(g("cikti") ?? "") ? g("cikti") : undefined, kavram: g("kavram"), sayfa: page, ...fixed };
  // Boyama sayfaları çoktur; aranmadıkça ya da seçilmedikçe öteki etkinlikleri geriye itmesin diye kendi bölümünde durur.
  const ayri = !(f.q || f.tur || f.tema || f.themeId || f.kategori || f.kategoriler || f.turler || f.cikti || f.ids); if (ayri) f.haricTur = [BOYAMA_TURU];
  const [{ items, total }, favs, v, themes, cats, tags] = await Promise.all([listContents(f), favoriteIds(), getViewer(), getThemes(), getCategories(), atolye ? printableTags() : []]);
  const sel = (name: string, label: string, opts: [string, string][]) => fixed[name as keyof Filters] ? null : (
    <div key={name}><label className="label" htmlFor={`f-${name}`}>{label}</label><select id={`f-${name}`} name={name} defaultValue={g(name) ?? ""} className="input"><option value="">Tümü</option>{opts.map(([val, n]) => <option key={val} value={val}>{n}</option>)}</select></div>);
  const filters = [sel("yas", "Yaş grubu", Object.entries(AGES)), sel("alan", "Alan", SKILL_AREAS.map((a) => [a, a])), sel("tema", "Tema", themes.map((t) => [t.slug, t.name])), atolye && sel("kavram", "Kavram", tags.map((t) => [t, t])), sel("tur", "Materyal türü", Object.entries(MATERIAL_TYPES).filter(([k]) => !atolye || PRINTABLE.includes(k))), sel("sure", "Uygulama süresi", [["15", "15 dakikaya kadar"], ["30", "15–30 dakika"], ["60", "30 dakikadan uzun"]]), !atolye && sel("gun", "Özel gün", DAYS.map((d) => [d, d])), sel("erisim", "Erişim", [["ucretsiz", "Ücretsiz"], ["premium", "Premium"]]), sel("onay", "Maarif eşleştirmesi", [["onayli", "Uzman onaylı"], ["onaysiz", "Onay bekleyen veya eşleştirilmemiş"]]), sel("sirala", "Sıralama", [["ad", "Ada göre"]])];
  const active = ["yas", "alan", "tema", "tur", "sure", "gun", "erisim", "onay", "kavram"].filter((k) => g(k)).length, pages = Math.ceil(total / 24);
  const href = (n: number) => { const u = new URLSearchParams(Object.entries(raw).flatMap(([k, x]) => (k !== "sayfa" && typeof x === "string" && x ? [[k, x]] : []))); if (n > 1) u.set("sayfa", String(n)); return `${base}${u.size ? "?" + u : ""}`; };
  const parent = cat?.parent_id ?? cat?.id, subs = cats.filter((c) => (parent ? c.parent_id === parent : !c.parent_id));
  return (
    <>
      {!fixed.themeId && !fixed.turler && <nav aria-label="Kategoriler" className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">{subs.map((c) => <Link key={c.id} href={catHref(c)} aria-current={c.id === cat?.id ? "page" : undefined} className={cx("shrink-0 rounded-lg border px-3 py-1.5 text-sm font-extrabold", c.id === cat?.id ? "border-nar bg-nar text-white" : "border-line bg-card hover:border-nar hover:text-nar")}>{c.name}</Link>)}</nav>}
      <form id="ara" action={base} className="card mb-6 scroll-mt-20 p-4">
        <div className="flex gap-2"><label className="flex-1"><span className="sr-only">Arama</span><input type="search" name="q" defaultValue={g("q")} maxLength={80} placeholder="Konu, tema veya beceri yazın" className="input" /></label><button className="btn btn-1">Ara</button></div>
        <details className="mt-3" open={active > 0}><summary className="inline-flex items-center gap-2 rounded-lg py-1.5 font-extrabold text-soft hover:text-nar"><SlidersHorizontal size={18} />Filtreler{active > 0 && ` (${active})`}</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{filters}</div><div className="mt-4 flex gap-2"><button className="btn btn-1 btn-s">Uygula</button><Link href={base} className="btn btn-3 btn-s">Temizle</Link></div></details>
      </form>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 font-bold"><p className="text-soft" role="status">{total} içerik{ayri && (await boyamaVar()) && <>, ayrıca <Link href="/boyama" className="text-nar hover:underline">boyama sayfaları</Link></>}</p><Link href="/panel/maarif" className="text-nar hover:underline">Öğrenme çıktısına göre ara</Link></div>
      {items.length ? <Grid items={items} favs={favs} signedIn={!!v} /> : <Empty minik="buyutec" title="Bu aramaya uygun içerik bulamadık" desc="Daha kısa bir sözcük deneyin veya filtrelerden birini kaldırın."><Link href={base} className="btn btn-1">Aramayı temizle</Link></Empty>}
      {pages > 1 && <nav aria-label="Sayfalar" className="mt-8 flex justify-center gap-2">{page > 1 && <Link className="btn btn-2" rel="prev" href={href(page - 1)}>Önceki</Link>}<span className="self-center px-3 font-bold text-soft">{page} / {pages}</span>{page < pages && <Link className="btn btn-2" rel="next" href={href(page + 1)}>Sonraki</Link>}</nav>}
    </>
  );
}
