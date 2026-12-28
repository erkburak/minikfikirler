import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Gamepad2 } from "lucide-react";
import { AddToPlan } from "@/components/content-client";
import { Grid } from "@/components/content";
import type { SP } from "@/components/explore";
import { ArtSvg, Crumbs } from "@/components/ui";
import { listGames } from "@/server/games";
import { getViewer } from "@/server/auth";
import { favoriteIds, getDetails, getThemes, listContents } from "@/server/contents";
import { approvedFor } from "@/server/maarif";
import { MaarifCard } from "@/components/maarif";
import { AGES, cx } from "@/lib/utils";
import { seo, seoBaslik, temaMetni } from "@/lib/seo";

type P = { params: Promise<{ slug: string }>; searchParams: SP };
const find = async (p: P["params"]) => { const s = (await p).slug; return (await getThemes()).find((t) => t.slug === s); };
export async function generateMetadata({ params }: P): Promise<Metadata> { const t = await find(params); if (!t) return {}; const [, b, a] = temaMetni(t.slug, t.name, t.summary).paket; return seo({ baslik: seoBaslik(b), aciklama: a, yol: `/temalar/${t.slug}`, gorsel: "etkinlik" }); }
const PARTS: [string, string[]][] = [["Hikâyeler", ["hikaye"]], ["Yazdırılabilir çalışma kâğıtları", ["calisma-kagidi"]], ["Kavram kartları ve panolar", ["kart"]], ["Sanat etkinlikleri", ["sanat"]], ["Drama, müzik ve hareket", ["drama", "muzik", "hareket", "turkce"]], ["Plan örnekleri", ["akis"]], ["Aile katılımı", ["aile"]]];
export default async function Page({ params, searchParams }: P) {
  const t = await find(params); if (!t) notFound();
  const y = (await searchParams).yas, yas = typeof y === "string" && y in AGES ? y : undefined;
  const [mm, { items }, favs, v] = await Promise.all([approvedFor("tema", t.id, yas), listContents({ themeId: t.id, yas, limit: 60 }), favoriteIds(), getViewer()]);
  const pack = items.find((c) => c.material_type === "tema-paketi"), body = pack ? (await getDetails(pack.id))?.body : null, games = await listGames(), game = games.find((g) => g.slug === t.game_slug) ?? games[0];
  return (
    <div className="pb-8">
      <div style={{ background: t.color }}><div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Temalar", "/temalar"], [t.name]]} /><div className="flex flex-wrap items-center gap-8"><ArtSvg art={t.art} className="h-36 w-36 sm:h-48 sm:w-48" /><div className="max-w-2xl flex-1 basis-80"><h1 className="text-4xl">{temaMetni(t.slug, t.name, t.summary).paket[0]}</h1><p className="mt-3 text-lg">{t.intro}</p>
        <div className="mt-5 flex flex-wrap gap-2">{pack && (body ? <AddToPlan id={pack.id} title={pack.title} signedIn={!!v} primary label="Bütün paketi planıma ekle" /> : <Link href="/fiyatlandirma" className="btn btn-1">Paketi Premium ile aç</Link>)}{game && <Link href={`/oyunlar/${game.slug}`} className="btn btn-2"><Gamepad2 size={20} />{game.name}</Link>}</div></div></div></div></div>
      <div className="wrap mt-8">
        <nav aria-label="Yaş grubu" className="mb-8 flex flex-wrap gap-2">{[["", "Tüm yaşlar"], ...Object.entries(AGES)].map(([k, n]) => <Link key={k} href={`/temalar/${t.slug}${k ? `?yas=${k}` : ""}`} scroll={false} aria-current={(yas ?? "") === k ? "page" : undefined} className={cx("rounded-lg border px-3.5 py-2 font-extrabold", (yas ?? "") === k ? "border-nar bg-nar text-white" : "border-line bg-card hover:text-nar")}>{n}</Link>)}</nav>
        <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
          <section><h2 className="text-2xl">Öğrenme hedefleri</h2><ul className="mt-3 list-disc space-y-1.5 pl-5 marker:text-nar">{t.goals.map((g) => <li key={g}>{g}</li>)}</ul><p className="mt-4 text-sm text-soft">Bu hedefler temaya yönelik örnek ifadelerdir, resmî öğrenme çıktısı değildir.</p>
            {body?.uyarlama && <div className="mt-5 rounded-2xl bg-yaprak-l p-4 text-sm"><h3 className="text-base">Yaş grubuna uyarlama</h3><p className="mt-1">{yas ? body.uyarlama.match(new RegExp(`${yas} ay: ([^.]+\\.)`))?.[1] ?? body.uyarlama : body.uyarlama}</p></div>}</section>
          <section><h2 className="text-2xl">Günün etkinlikleri</h2>{body ? <dl className="mt-3 divide-y divide-line border-y border-line">{body.alanlar?.map((a) => <div key={a.alan} className="gap-4 py-3.5 sm:grid sm:grid-cols-[8.5rem_1fr]"><dt className="font-extrabold text-nar-d">{a.alan}</dt><dd><p className="font-extrabold">{a.baslik}</p><p className="text-soft">{a.metin}</p></dd></div>)}</dl> : <div className="mt-3 rounded-2xl bg-gunes-l p-5"><p>Türkçe, matematik, fen, sanat, müzik, hareket ve drama etkinlikleri ile aile katılımı ve değerlendirme önerileri Premium üyelikle açılır.</p><Link href="/fiyatlandirma" className="btn btn-1 mt-4">Premium&apos;u incele</Link></div>}</section>
        </div>
        <MaarifCard a={mm} ages={yas ? [yas] : []} signedIn={!!v} />
        {PARTS.map(([n, keys]) => { const l = items.filter((c) => c !== pack && keys.includes(c.theme_section ?? "")); return l.length ? <section key={n} className="mt-12"><h2 className="mb-4 text-2xl">{n}</h2><Grid items={l} favs={favs} signedIn={!!v} /></section> : null; })}
      </div>
    </div>
  );
}
