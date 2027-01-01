import Link from "@/components/link";
import { ArrowRight, Search } from "lucide-react";
import { Grid } from "@/components/content";
import { Balon, Minik, mevsimlik, type MinikHali } from "@/components/minik";
import { IngilizceSeridi } from "@/components/ingilizce";
import { ING_YOL } from "@/content/ingilizce";
import { MasalSeridi } from "@/components/masal";
import { AtolyeSeridi } from "@/components/minik-atolye";
import { MASAL_TURU } from "@/content/masal";
import { BoyamaSeridi } from "@/components/boyama";
import { BOYAMA_TURU } from "@/content/boyama";
import { KIT_TURU } from "@/content/minik-atolye";
import { DOSYALAR, siradakiler } from "@/content/evrak";
import { gununFikri } from "@/content/minik-fikir";
import { requireUser } from "@/server/auth";
import { favoriteIds, listContents, type Card } from "@/server/contents";
import { db, must } from "@/server/supabase";
import { DESIGN_NAMES } from "@/scene/schema";
import { PLAN_NAMES } from "@/lib/plans";
import { fmtDate, today } from "@/lib/utils";
import { AYLAR } from "@/scene/takvim";

type W = { id: string; title: string; updated_at: string; type?: string; kind?: string; plan_date?: string };
function Sec({ t, items, href, favs }: { t: string; items: Card[]; href?: string; favs: Set<string> }) {
  if (!items.length) return null;
  return <section className="mt-12"><div className="mb-4 flex items-baseline justify-between"><h2 className="text-2xl">{t}</h2>{href && <Link href={href} className="font-extrabold text-nar hover:underline">Tümü</Link>}</div><Grid items={items} favs={favs} signedIn /></section>;
}
export default async function Page() {
  const v = await requireUser(), s = await db(), rec = (t: string, c: string) => s.from(t).select(`id,title,updated_at${c}`).order("updated_at", { ascending: false }).limit(4);
  const [pl, ds, dc, st, vw, fv, fresh, favs] = await Promise.all([rec("plans", ",type,plan_date"), rec("user_designs", ",kind"), rec("teacher_documents", ""), rec("user_stories", ""), s.from("content_views").select("content_id").order("viewed_at", { ascending: false }).limit(4), s.from("favorites").select("content_id").order("created_at", { ascending: false }).limit(4), listContents({ limit: 4, haricTur: [KIT_TURU, MASAL_TURU, BOYAMA_TURU] }), favoriteIds()]);
  const L = (r: unknown) => must(r as { data: unknown; error: null }) as W[], plans = L(pl), work = [...plans.map((x) => ({ ...x, h: `/panel/planla/${x.id}`, n: PLAN_NAMES[x.type as "gunluk"] })), ...L(ds).map((x) => ({ ...x, h: `/panel/tasarla/${x.id}`, n: DESIGN_NAMES[x.kind as "kart"] })), ...L(dc).map((x) => ({ ...x, h: `/panel/evraklar/${x.id}`, n: "Evrak" })), ...L(st).map((x) => ({ ...x, h: `/panel/hikaye-studyosu/${x.id}`, n: "Hikâye" }))].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  const vids = (must(vw) as { content_id: string }[]).map((x) => x.content_id), fids = (must(fv) as { content_id: string }[]).map((x) => x.content_id), [seen, fav] = await Promise.all([vids.length ? listContents({ ids: vids }) : null, fids.length ? listContents({ ids: fids }) : null]);
  const theme = seen?.items.find((c) => c.theme_id)?.theme_id, sug = await listContents({ limit: 12, haricTur: [BOYAMA_TURU], yas: v.profile.default_age_group ?? undefined, ...(theme ? { themeId: theme } : { featured: true }), ...(v.premium ? {} : { erisim: "ucretsiz" }) }), known = new Set([...vids, ...fids, ...fresh.items.map((x) => x.id)]), rec4 = sug.items.filter((c) => !known.has(c.id)).slice(0, 4);
  const [soz, bag] = gununFikri(today()), sira = siradakiler(today()), order = (l: Card[], ids: string[]) => ids.flatMap((i) => l.find((c) => c.id === i) ?? []);
  return (
    <div className="wrap py-8 sm:py-10">
      <div className="grid items-center gap-x-8 gap-y-5 lg:grid-cols-[1fr_minmax(0,30rem)]"><h1 className="max-w-3xl text-3xl sm:text-4xl">Merhaba {v.profile.full_name.split(" ")[0] || ""} Öğretmenim, bugün sınıfınız için ne hazırlamak istersiniz?</h1>
        <aside aria-label="Günün sınıf fikri" className="flex items-center gap-4"><Minik d={mevsimlik(+today().slice(5, 7))} hemen className="h-28 sm:h-36" /><Balon className="flex-1"><p className="text-sm font-extrabold text-nar-d">Minik&apos;in bugünkü fikri</p><p className="mt-0.5">{soz}</p>{bag && <Link href={bag[1]} className="mt-1 inline-block font-extrabold text-nar hover:underline">{bag[0]}</Link>}</Balon></aside></div>
      <form action="/etkinlikler" role="search" className="mt-6 flex max-w-2xl gap-2"><label className="relative flex-1"><span className="sr-only">Etkinlik ara</span><Search className="absolute left-4 top-3.5 text-soft" size={20} /><input type="search" name="q" className="input min-h-12 pl-12" placeholder="Hayvanlar, örüntü, duygu kartı..." maxLength={80} /></label><button className="btn btn-1">Ara</button></form>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{[["Keşfet", "Hazır etkinlik ve materyaller", "/etkinlikler", "buyutec", "bg-nar-l"], ["Planla", "Günlük, haftalık, aylık plan", "/panel/planla", "plan", "bg-deniz-l"], ["Tasarla", "Afiş, davetiye, çalışma kâğıdı", "/panel/tasarla", "boya", "bg-yaprak-l"], ["Sınıfta Kullan", "Akıllı tahta ve İngilizce oyunlar, kavram çalışmaları, panolar", "/akilli-tahta", "goster", "bg-lila-l"]].map(([t, d, h, a, bg]) => <Link key={h} href={h} className={`group flex min-h-44 flex-col rounded-3xl p-5 transition hover:shadow-lift ${bg}`}><Minik d={a as MinikHali} hemen className="mb-auto h-24 self-start transition group-hover:-rotate-3 sm:h-32" /><span className="mt-3 text-xl font-extrabold sm:text-2xl">{t}</span><span className="text-sm sm:text-base">{d}</span></Link>)}</div>
      <section className="mt-5 grid items-center gap-x-8 gap-y-5 overflow-hidden rounded-3xl bg-gunes-l p-6 sm:p-7 lg:grid-cols-[auto_1fr_auto]"><Minik d="evrak" className="hidden h-40 lg:block" /><div><h2 className="text-2xl">Evraklarım</h2><p className="mt-1 max-w-2xl">Tutanaklar, izin belgeleri, çizelgeler ve raporlar hazır metinleriyle dolu gelir. {AYLAR[sira.ay - 1]} ayında gerekenler:</p><ul className="mt-3 flex flex-wrap gap-2">{sira.evraklar.slice(0, 5).map((e) => <li key={e.slug}><Link href={`/panel/evraklar?ac=${e.slug}`} className="flex min-h-11 items-center gap-2 rounded-xl bg-card px-4 font-bold shadow-paper hover:text-nar"><span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: DOSYALAR[e.dosya].koyu }} />{e.ad}</Link></li>)}</ul></div><Link href="/panel/evraklar" className="btn btn-1 justify-self-start text-lg">Bütün evraklar</Link></section>
      <Link href="/panel/etkinlik-studyosu" className="card mt-5 flex flex-wrap items-center justify-between gap-4 p-5 hover:shadow-lift sm:p-6"><span className="max-w-2xl"><span className="block text-xl font-extrabold sm:text-2xl">Yapay Zekâ Etkinlik Stüdyosu</span><span className="block">Yaş grubunu ve konuyu seçin; uygulama adımları ve yazdırılabilir sayfalarıyla etkinliğiniz hazırlansın.</span></span><span className="btn btn-1">Etkinlik oluştur</span></Link>
      <IngilizceSeridi premium={v.premium} className="mt-12" />
      <BoyamaSeridi yas={v.profile.default_age_group ?? undefined} className="mt-12" /><AtolyeSeridi ay={+today().slice(5, 7)} className="mt-12" /><MasalSeridi className="mt-12" />
      {!work.length && <section className="mt-8"><h2 className="text-2xl">Nereden başlamalıyım?</h2><ol className="mt-3 grid gap-4 md:grid-cols-3">{[["Haftanı planla", "Konuyu seç, beş gün etkinlikleriyle dolu gelsin.", "/panel/planla", "Planımı hazırla"], ["Yazdır", "Temanın boyama, sayma ve pano sayfalarını PDF olarak indir.", "/temalar", "Temalara bak"], ["Sınıfta oyna", "Akıllı tahtada aynı konuyla ilgili bir oyun aç.", "/akilli-tahta", "Oyunlara bak"]].map(([t, d, h, b], i) => <li key={t} className="card flex flex-col p-5"><span className="text-xl font-extrabold">{i + 1}. {t}</span><span className="mb-3 mt-1">{d}</span><Link href={h} className="btn btn-2 btn-s mt-auto self-start">{b}</Link></li>)}</ol></section>}
      <nav aria-label="Diğer araçlar" className="mt-5 flex flex-wrap items-center gap-2"><span className="mr-1 font-extrabold text-soft">Diğer araçlar</span>{[["Etkinliklerim", "/panel/etkinlik-studyosu?bolum=etkinliklerim"], ["İngilizce Oyunlar", ING_YOL], ["Öğrenme Çıktıları", "/panel/maarif"], ["Projeler ve Temalar", "/temalar"], ["Hikâye Stüdyosu", "/panel/hikaye-studyosu"], ["Yardımcı", "/panel/asistan"]].map(([n, h]) => <Link key={h} href={h} className="btn btn-2 btn-s">{n}</Link>)}</nav>
      <div className="mt-12 grid gap-8 lg:grid-cols-2">
        <section><h2 className="mb-4 text-2xl">Kaldığım yerden devam et</h2>{work.length ? <Link href={work[0].h} className="card flex items-center justify-between gap-4 p-5 hover:shadow-lift"><span><span className="text-sm font-bold text-soft">{work[0].n}, {fmtDate(work[0].updated_at, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}</span><span className="block text-xl font-extrabold">{work[0].title}</span></span><ArrowRight className="shrink-0 text-nar" /></Link> : <p className="text-soft">İlk planınızı veya tasarımınızı oluşturduğunuzda buradan devam edebilirsiniz.</p>}</section>
        <section><div className="mb-4 flex items-baseline justify-between"><h2 className="text-2xl">Son planlarım</h2>{plans.length > 0 && <Link href="/panel/planla" className="font-extrabold text-nar hover:underline">Tümü</Link>}</div>{plans.length ? <ul className="card divide-y divide-line">{plans.slice(0, 3).map((p) => <li key={p.id}><Link href={`/panel/planla/${p.id}`} className="flex justify-between gap-3 px-4 py-3 font-bold hover:text-nar"><span className="truncate">{p.title}</span><span className="shrink-0 text-sm text-soft">{fmtDate(p.plan_date!, { day: "numeric", month: "short" })}</span></Link></li>)}</ul> : <Link href="/panel/planla" className="btn btn-2">İlk planımı oluştur</Link>}</section>
      </div>
      <Sec favs={favs} t="Sizin için önerilenler" items={rec4} /><Sec favs={favs} t="Yeni eklenen içerikler" items={fresh.items} href="/etkinlikler" /><Sec favs={favs} t="Favorilerim" items={fav ? order(fav.items, fids) : []} href="/panel/favoriler" /><Sec favs={favs} t="Son görüntülenenler" items={seen ? order(seen.items, vids) : []} />
    </div>
  );
}
