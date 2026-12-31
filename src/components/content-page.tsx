import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Clock, Download, Lock, Maximize, Pencil, Printer } from "lucide-react";
import { AddToPlan, FavButton } from "@/components/content-client";
import { Cover, Grid } from "@/components/content";
import { AiAdapt } from "@/components/ai-tools";
import { catHref } from "@/components/explore";
import { Badge, Crumbs, JsonLd } from "@/components/ui";
import { CreateButton } from "@/components/work";
import { createDesign } from "@/server/actions/work";
import { buildSheet } from "@/scene/sheets";
import { SceneView } from "@/scene/SceneView";
import { MATERIAL_TYPES, PRINTABLE } from "@/content/types";
import { getViewer } from "@/server/auth";
import { db } from "@/server/supabase";
import { coverUrl, favoriteIds, getCategories, getContent, getDetails, getThemes, listContents, mappingState, type Content } from "@/server/contents";
import { approvedFor } from "@/server/maarif";
import { masalKapakBilgisi } from "@/server/masal";
import { MaarifCard } from "@/components/maarif";
import { UsageGuide } from "@/components/atolye";
import { KitSayfasi } from "@/components/minik-atolye";
import { kitBul } from "@/content/minik-atolye";
import { BoyamaSayfasi } from "@/components/boyama";
import { BOYAMA_TURU, boyamaBul, boyamaKarti } from "@/content/boyama";
import { MasalSayfasi } from "@/components/masal";
import { MASAL_TURU } from "@/content/masal";
import { visualUrl } from "@/lib/activity";
import { icerikMetni, seo } from "@/lib/seo";
import { AGES, contentHref, fmtDate, siteUrl } from "@/lib/utils";

/** Paylaşım görseli: kapak varsa kapak, yazdırılabilir sayfada 1200×630 ön izleme. */
const icerikResmi = (c: Content) => (c.cover_path ? { url: coverUrl(c.cover_path), alt: c.title } : kitBul(c) ? { url: `/atolye/${c.slug}.jpg`, width: 1200, height: 630, alt: kitBul(c)!.alt } : boyamaBul(c) ? { url: boyamaKarti(boyamaBul(c)!.kod), width: 640, height: 480, alt: `${c.title}: çizgili sayfa ve boyanmış örneği` } : masalKapakBilgisi(c) ? { url: `/masal/${c.slug}.jpg`, width: 1200, height: 630, alt: `${c.title} masalının kapağı` } : PRINTABLE.includes(c.material_type) ? { url: `/api/onizleme/${c.id}?paylas=1`, width: 1200, height: 630, alt: `${c.title} sayfa ön izlemesi` } : undefined);
export async function contentMetadata(slug: string): Promise<Metadata> {
  const c = await getContent(slug); if (!c) return {};
  const cat = (await getCategories()).find((x) => x.id === c.category_id);
  return seo({ ...icerikMetni(c, cat?.slug), yol: contentHref(c), tur: "article", gizli: c.status !== "yayinda", gorsel: "etkinlik", resim: icerikResmi(c) });
}
const List = ({ t, a, num }: { t: string; a?: string[]; num?: boolean }) => !a?.length ? null : <section className="mt-7"><h2 className="text-xl">{t}</h2>{num ? <ol className="mt-3 space-y-2.5">{a.map((x, i) => <li key={i} className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-nar-l text-sm font-extrabold text-nar-d">{i + 1}</span><span className="pt-0.5">{x}</span></li>)}</ol> : <ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-nar">{a.map((x, i) => <li key={i}>{x}</li>)}</ul>}</section>;

const P = ({ t, x }: { t: string; x?: string }) => (x ? <section className="mt-7"><h2 className="text-xl">{t}</h2><p className="mt-1.5 whitespace-pre-line">{x}</p></section> : null);
export async function ContentPage({ slug, studio }: { slug: string; studio: boolean }) {
  const c = await getContent(slug); if (!c) notFound(); if ((c.origin === "studyo") !== studio) permanentRedirect(contentHref(c));
  const [d, v, cats, themes, favs, fw, relTheme, state] = await Promise.all([getDetails(c.id), getViewer(), getCategories(), getThemes(), favoriteIds(), approvedFor("icerik", c.id, c.age_groups.length === 1 ? c.age_groups[0] : undefined), listContents({ limit: 4, notId: c.id, haricTur: [BOYAMA_TURU], ...(c.theme_id ? { themeId: c.theme_id } : { alan: c.skill_area ?? undefined }) }), mappingState("icerik", c.id)]);
  if (v?.profile.status === "active") { const { error } = await (await db()).from("content_views").upsert({ content_id: c.id, viewed_at: new Date().toISOString() }, { onConflict: "user_id,content_id" }); if (error) console.error("[görüntüleme]", error.message); }
  const kit = kitBul(c); if (kit) return <KitSayfasi c={c} kit={kit} b={d?.body} v={v} fav={favs.has(c.id)} maarif={fw} theme={themes.find((t) => t.id === c.theme_id)} />;
  const boya = boyamaBul(c); if (boya) return <BoyamaSayfasi c={c} k={boya} b={d?.body} v={v} fav={favs.has(c.id)} maarif={fw} theme={themes.find((t) => t.id === c.theme_id)} />;
  if (c.material_type === MASAL_TURU && masalKapakBilgisi(c)) return <MasalSayfasi c={c} b={d?.body} v={v} fav={favs.has(c.id)} maarif={fw} theme={themes.find((t) => t.id === c.theme_id)} />;
  const cat = cats.find((x) => x.id === c.category_id)!, theme = themes.find((t) => t.id === c.theme_id), printable = PRINTABLE.includes(c.material_type), top = cats.find((x) => x.id === cat.parent_id) ?? cat, b = d?.body, scene = d?.sheet ? buildSheet(d.sheet, c.title) : null, prose = ["hikaye", "tekerleme", "parmak-oyunu", "bilmece", "aile"].includes(c.material_type);
  const near = printable ? (await listContents({ limit: 4, notId: c.id, kategori: cat.slug })).items : [], more = printable && near.length < 4 ? (await listContents({ limit: 8, notId: c.id, kategori: top.slug })).items.filter((x) => !near.some((y) => y.id === x.id)) : [], similar = [...near, ...more].slice(0, 4), rel = { items: relTheme.items.filter((x) => !similar.some((y) => y.id === x.id)) };
  return (
    <div className="wrap py-8">
      <Crumbs items={[["Ana sayfa", "/"], [cat.name, catHref(cat)], [c.title]]} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "LearningResource", ...(c.cover_path ? { image: coverUrl(c.cover_path) } : {}), ...(studio ? { educationalUse: "Sınıf etkinliği", ...(c.skill_area ? { about: c.skill_area } : {}), ...(b?.materyal?.length ? { teaches: b.hedef } : {}) } : {}), name: c.title, description: c.summary, inLanguage: "tr", url: siteUrl() + contentHref(c), learningResourceType: MATERIAL_TYPES[c.material_type], isAccessibleForFree: !c.is_premium, typicalAgeRange: c.age_groups.length === 1 ? ({ "36-48": "3-4", "48-60": "4-5", "60-72": "5-6" }[c.age_groups[0]] ?? "3-6") : "3-6", ...(c.duration_min ? { timeRequired: `PT${c.duration_min}M` } : {}), dateModified: c.updated_at }} />
      {c.status !== "yayinda" && <p className="card mb-4 bg-gunes-l p-3 font-bold">Bu içerik yayında değil; yalnızca yönetim ekibi görüyor.</p>}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          {scene ? <div className="card flex snap-x gap-4 overflow-x-auto p-4" style={{ background: c.cover.color }} tabIndex={0} aria-label="Sayfa ön izlemeleri">{scene.pages.map((_, i) => <SceneView key={i} scene={scene} page={i} imageUrl={visualUrl} title={`${c.title}, sayfa ${i + 1}`} className="mx-auto max-h-[70dvh] w-auto max-w-full shrink-0 snap-center rounded-lg shadow-lift" />)}</div>
            : <div className="card group overflow-hidden"><Cover c={c} big /></div>}
          {scene && scene.pages.length > 1 && <p className="mt-2 text-center text-sm font-bold text-soft">{scene.pages.length} sayfa. Diğerlerini görmek için yana kaydırın.</p>}
        </div>
        <div>
          <div className="flex flex-wrap gap-1.5"><Badge tone="nar">{MATERIAL_TYPES[c.material_type] ?? c.material_type}</Badge>{c.skill_area && <Badge tone="deniz">{c.skill_area}</Badge>}{c.is_premium ? <Badge tone="gunes"><Lock size={12} />Premium</Badge> : <Badge tone="yaprak">Ücretsiz</Badge>}{c.special_day && <Badge tone="lila">{c.special_day}</Badge>}{c.is_demo && <Badge>Örnek içerik</Badge>}{c.ai_assisted && <Badge tone="lila">Yapay zekâ desteğiyle</Badge>}</div>
          <h1 className="mt-3 text-3xl sm:text-4xl">{c.title}</h1><p className="mt-2 text-lg text-soft">{c.summary}</p>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-bold"><span>{c.age_groups.map((a) => AGES[a] ?? a).join(", ")}</span>{c.duration_min && <span className="flex items-center gap-1.5"><Clock size={17} />Yaklaşık {c.duration_min} dakika</span>}{theme && <Link href={`/temalar/${theme.slug}`} className="text-nar hover:underline">{theme.name} teması</Link>}</p>
          {b ? (<>
            <div className="mt-5 flex flex-wrap gap-2"><AddToPlan id={c.id} title={c.title} signedIn={!!v} primary label="Planıma ekle" />{c.has_pdf && <><a href={`/api/icerik/${c.id}/pdf`} className="btn btn-2"><Download size={19} />PDF indir</a>{scene && <a href={`/api/icerik/${c.id}/pdf?sb`} className="btn btn-2"><Printer size={19} />Siyah-beyaz</a>}</>}{scene && c.has_pdf && c.material_type === "pano" && <a href={`/api/icerik/${c.id}/pdf?buyuk`} className="btn btn-2"><Maximize size={18} />Büyük boy (4 sayfa)</a>}{scene && (v ? <CreateButton action={createDesign.bind(null, { kind: "calisma-kagidi", contentId: c.id })} base="/panel/tasarla" className="btn btn-2"><Pencil size={18} />Kendi sınıfına göre düzenle</CreateButton> : <Link href="/giris" className="btn btn-2"><Pencil size={18} />Kendi sınıfına göre düzenle</Link>)}<FavButton id={c.id} fav={favs.has(c.id)} signedIn={!!v} label /></div>
            {v && <AiAdapt contentId={c.id} />}
            {printable && <UsageGuide c={c} b={b} approved={fw} state={state} />}
            {b.metin && <section className={prose ? "card mt-7 space-y-3 p-6 text-lg leading-relaxed" : "mt-7 space-y-3"}>{b.metin.split("\n").map((x, i) => <p key={i}>{x}</p>)}</section>}
            {!printable && <List t="Sohbet soruları" a={b.sorular} />}<List t="Hedefler" a={b.hedef} />{(b.grup || b.ortam) && <P t="Çalışma düzeni" x={[b.grup, b.ortam].filter(Boolean).join(", ")} />}<List t="Materyaller" a={b.materyal} />{!!b.guvenlik?.length && <div className="mt-7 rounded-2xl bg-gunes-l p-5 [&>section]:mt-0"><List t="Güvenlik" a={b.guvenlik} /></div>}<P t="Hazırlık" x={b.hazirlik} />{!printable && <List t="Uygulama" a={b.adimlar} num />}
            <P t="Öğretmen rehberi" x={b.rehber} /><List t="Gözlem önerileri" a={b.gozlem} />{(b.kolay || b.zor || b.bireysel) && <section className="mt-7 rounded-2xl bg-yaprak-l p-5"><h2 className="text-xl">Sınıfınıza göre uyarlayın</h2>{[["Kolaylaştırmak için", b.kolay], ["Zenginleştirmek için", b.zor], ["Bireysel destek", b.bireysel]].map(([t, x]) => x && <div key={t} className="mt-3"><h3 className="text-base">{t}</h3><p>{x}</p></div>)}</section>}
            {!!b.alanlar?.length && <section className="mt-7"><h2 className="text-xl">{c.material_type === "tema-paketi" ? "Paketteki etkinlikler" : "Akış"}</h2><dl className="mt-3 divide-y divide-line border-y border-line">{b.alanlar.map((a, i) => <div key={i} className="gap-4 py-3.5 sm:grid sm:grid-cols-[9rem_1fr]"><dt className="font-extrabold text-nar-d">{a.alan}</dt><dd><p className="font-extrabold">{a.baslik}</p><p className="text-soft">{a.metin}</p></dd></div>)}</dl></section>}
            {b.uyarlama && <section className="mt-7 rounded-2xl bg-yaprak-l p-5"><h2 className="text-xl">Uyarlama önerisi</h2><p className="mt-1.5">{b.uyarlama}</p></section>}
            <P t="Sergileme önerisi" x={b.sergi} />{b.aile && <section className="mt-7"><h2 className="text-xl">Aile katılımı</h2><p className="mt-1.5">{b.aile}</p></section>}
            <List t="Değerlendirme soruları" a={b.degerlendirme} />
          </>) : (
            <div className="mt-6 rounded-2xl bg-gunes-l p-6"><h2 className="text-xl">Bu içerik Premium üyelere açık</h2><p className="mt-1.5">Uygulama adımları, uyarlama önerileri ve yazdırılabilir PDF Premium üyelikle açılır.</p><div className="mt-4 flex flex-wrap gap-2"><Link href={v ? "/panel/uyelik" : "/fiyatlandirma"} className="btn btn-1">Premium&apos;u incele</Link><FavButton id={c.id} fav={favs.has(c.id)} signedIn={!!v} label /></div></div>)}
          {!b && printable && <UsageGuide c={c} approved={fw} state={state} />}
          <MaarifCard a={fw} ages={c.age_groups} signedIn={!!v} empty={!printable} />
          <section className="mt-7 border-t border-line pt-5 text-sm text-soft">
            <p>{c.reviewed_by ? `İnceleyen: ${c.reviewed_by}${c.reviewed_at ? `, ${fmtDate(c.reviewed_at)}` : ""}.` : "İçerik metni henüz uzman incelemesinden geçmedi."} Hazırlayan: {c.prepared_by || "belirtilmedi"}. Güncelleme: {fmtDate(c.updated_at)}.</p>{c.license_note && <p className="mt-1">{c.license_note}</p>}
          </section>
        </div>
      </div>
      {similar.length > 0 && <section className="mt-14"><h2 className="mb-5 text-2xl">Benzer materyaller</h2><Grid items={similar} favs={favs} signedIn={!!v} /></section>}
      {rel.items.length > 0 && <section className="mt-14"><h2 className="mb-5 text-2xl">{theme ? `${theme.name} temasından` : "Benzer içerikler"}</h2><Grid items={rel.items} favs={favs} signedIn={!!v} /></section>}
    </div>
  );
}
