/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Clock, Download, Lock, Printer, Quote } from "lucide-react";
import { TUR_ADI, masalKapagi } from "@/content/masal";
import type { ContentBody } from "@/content/types";
import { AGES, contentHref, cx, fmtDate, siteUrl } from "@/lib/utils";
import type { Viewer } from "@/server/auth";
import type { Card, Content, Theme } from "@/server/contents";
import type { Approved } from "@/server/maarif";
import { masallar, masalSesleri } from "@/server/masal";
import { AddToPlan, FavButton } from "./content-client";
import { MaarifCard } from "./maarif";
import { MasalBaslat } from "./masal-oku";
import { Minik } from "./minik";
import { KopyaButonu } from "./minik-atolye-client";
import { Badge, Crumbs, JsonLd } from "./ui";

const yasYaz = (a: string[]) => (a.length === 3 ? "36–72 ay" : a.map((x) => AGES[x] ?? x).join(", "));
const kapakSrc = (slug: string) => ({ src: masalKapagi(slug, "-k"), srcSet: `${masalKapagi(slug, "-k")} 640w, ${masalKapagi(slug)} 1200w` });
export function MasalKarti({ c, H = "h3", buyuk }: { c: Card; H?: "h2" | "h3"; buyuk?: boolean }) {
  return <Link href={contentHref(c)} className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-card shadow-paper transition hover:shadow-lift">
    <span className="relative block overflow-hidden"><img {...kapakSrc(c.slug)} sizes={buyuk ? "(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 92vw" : "(min-width: 1024px) 23vw, 46vw"} alt={`${c.title} masalının kapağı`} width={640} height={360} loading="lazy" decoding="async" className="aspect-video w-full object-cover transition duration-300 group-hover:scale-[1.03]" /><span className="absolute top-2.5 left-2.5">{c.is_premium ? <Badge tone="gunes"><Lock size={12} />Premium</Badge> : <Badge tone="yaprak">Üyelere ücretsiz</Badge>}</span></span>
    <span className={cx("flex flex-1 flex-col", buyuk ? "p-4 sm:p-5" : "p-3 sm:p-4")}><H className={cx("leading-snug group-hover:text-nar-d", buyuk ? "text-xl" : "text-base sm:text-lg")}>{c.title}</H>{buyuk && <span className="mt-1 text-soft">{c.summary}</span>}<span className="mt-auto flex flex-wrap gap-x-3 pt-2.5 text-xs font-bold text-soft sm:text-sm"><span>{yasYaz(c.age_groups)}</span>{c.duration_min && <span className="flex items-center gap-1"><Clock size={14} />{c.duration_min} dk</span>}</span></span></Link>;
}
/** Masalın adı, kapağı ve özeti herkese açıktır; okumak ve dinlemek için en az ücretsiz üyelik gerekir (kural veritabanında: can_open_content). */
const girisYolu = (c: { slug: string }, y: "kayit" | "giris") => `/${y}?sonraki=${encodeURIComponent(contentHref(c))}`;
/** Ana sayfa ve paneldeki tanıtım. Yayında masal yoksa hiç görünmez. */
export async function MasalSeridi({ adet = 4, className }: { adet?: number; className?: string }) {
  const l = await masallar(); if (!l.length) return null;
  // Her yaştan bir masal görünsün diye sırayla seçilir.
  const g = ["36-48", "48-60", "60-72"].map((y) => l.filter((c) => c.age_groups[0] === y)), sec: Card[] = []; for (let i = 0; sec.length < Math.min(adet, l.length); i++) for (const x of g) if (x[i] && sec.length < adet) sec.push(x[i]);
  return <section className={className}><div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3"><div className="flex items-end gap-4"><Minik d="kitap" className="h-20 sm:h-28" /><div><h2 className="text-2xl sm:text-3xl">Minik&apos;ten masallar</h2><p className="mt-1 max-w-xl text-soft">Akıllı tahtada resimli ve sesli dinleyin, durup konuşun, sonra çocuklar anlatsın.</p></div></div><Link href="/masallar" className="font-extrabold text-nar hover:underline">{l.length > adet ? `${l.length} masalın tümü` : "Masalları açın"}</Link></div>
    <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{sec.map((c) => <MasalKarti key={c.id} c={c} />)}</div></section>;
}

const Kutu = ({ t, a, x, className, children }: { t: string; a?: string[]; x?: string; className?: string; children?: React.ReactNode }) => (!a?.length && !x && !children ? null : <section className={cx("rounded-3xl p-5 sm:p-6", className ?? "border border-line bg-card")}><h2 className="text-xl">{t}</h2>{a && <ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-nar">{a.map((y) => <li key={y}>{y}</li>)}</ul>}{x && <p className="mt-1.5">{x}</p>}{children}</section>);
export async function MasalSayfasi({ c, b, v, fav, maarif, theme }: { c: Content; b?: ContentBody; v: Viewer | null; fav: boolean; maarif: Approved | null; theme?: Theme }) {
  const m = b?.masal, uyeOl = !m && !v && !c.is_premium, [sesler, hepsi] = await Promise.all([m ? masalSesleri(c.id, m) : null, masallar()]), ayni = hepsi.filter((x) => x.id !== c.id && x.age_groups.some((y) => c.age_groups.includes(y))), diger = [...ayni, ...hepsi.filter((x) => x.id !== c.id && !ayni.includes(x))].slice(0, 4);
  return <div className="wrap py-8">
    <Crumbs items={[["Ana sayfa", "/"], ["Masallar", "/masallar"], [c.title]]} />
    <JsonLd data={{ "@context": "https://schema.org", "@type": ["LearningResource", "ShortStory"], name: c.title, description: c.summary, image: `${siteUrl()}/masal/${c.slug}.jpg`, inLanguage: "tr", url: siteUrl() + contentHref(c), learningResourceType: "Masal", genre: "Masal", ...(c.is_premium ? { isAccessibleForFree: false } : {}), typicalAgeRange: `${{ "36-48": 3, "48-60": 4, "60-72": 5 }[c.age_groups[0]] ?? 3}-${{ "36-48": 4, "48-60": 5, "60-72": 6 }[c.age_groups[c.age_groups.length - 1]] ?? 6}`, ...(c.duration_min ? { timeRequired: `PT${c.duration_min}M` } : {}), dateModified: c.updated_at }} />
    {c.status !== "yayinda" && <p className="card mb-4 bg-gunes-l p-3 font-bold">Bu masal yayında değil; yalnızca yönetim ekibi görüyor. {v?.profile.role === "admin" && <Link href={`/yonetim/masallar/${c.id}`} className="text-nar underline">İncele, düzelt ve yayına al</Link>}</p>}
    <div className="grid items-center gap-8 lg:grid-cols-[1.25fr_1fr]"><img src={masalKapagi(c.slug)} srcSet={kapakSrc(c.slug).srcSet} sizes="(min-width: 1024px) 54vw, 94vw" alt={`${c.title} masalının kapağı`} width={1200} height={675} fetchPriority="high" className="aspect-video w-full rounded-3xl object-cover shadow-lift" />
      <div><div className="flex flex-wrap gap-1.5"><Badge tone="nar">Masal</Badge>{m && <Badge tone="deniz">{TUR_ADI[m.tur]}</Badge>}{c.is_premium ? <Badge tone="gunes"><Lock size={12} />Premium</Badge> : <Badge tone="yaprak">Üyelere ücretsiz</Badge>}</div>
        <h1 className="mt-3 text-3xl sm:text-4xl">{c.title}</h1><p className="mt-2 text-lg">{c.summary}</p>
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 font-bold"><span>{yasYaz(c.age_groups)}</span>{c.duration_min && <span className="flex items-center gap-1.5"><Clock size={18} />Yaklaşık {c.duration_min} dakika</span>}{theme && <Link href={`/temalar/${theme.slug}`} className="text-nar hover:underline">{theme.name} teması</Link>}</p>
        {m && sesler && <div className="mt-5"><MasalBaslat tek baslik={c.title} slug={c.slug} masal={m} sesler={sesler} fiziksel={b?.fiziksel} /></div>}
        {uyeOl && <div className="mt-5 flex flex-wrap items-center gap-2"><Link href={girisYolu(c, "kayit")} className="btn btn-1 text-lg">Ücretsiz üye ol, masalı aç</Link><Link href={girisYolu(c, "giris")} className="btn btn-2 text-lg">Giriş yap</Link></div>}
        <div className="mt-4 flex flex-wrap gap-2"><AddToPlan id={c.id} title={c.title} signedIn={!!v} primary={!m && !uyeOl} label="Planıma ekle" />{b && c.has_pdf && <a href={`/api/icerik/${c.id}/pdf`} className="btn btn-2"><Download size={19} />Resimli kitap PDF</a>}{b && c.has_pdf && <a href={`/api/icerik/${c.id}/pdf?sb`} className="btn btn-2"><Printer size={19} />Siyah-beyaz</a>}<FavButton id={c.id} fav={fav} signedIn={!!v} label /></div></div></div>
    {m && sesler ? <section className="mt-10"><h2 className="mb-1 text-2xl sm:text-3xl">Aynı masal, üç ayrı okuma</h2><p className="mb-4 max-w-3xl text-soft">Masalı üç ayrı günde açın; her okumada çocukların işi değişir. Kartlardan birine dokununca masal tam ekran başlar.</p><MasalBaslat baslik={c.title} slug={c.slug} masal={m} sesler={sesler} fiziksel={b?.fiziksel} /></section>
      : <div className="mt-10 flex flex-col items-center gap-4 rounded-3xl bg-gunes-l p-7 text-center sm:flex-row sm:text-left"><Minik d="kitap" className="h-36" /><div><h2 className="text-2xl">{uyeOl ? "Bu masal üyelerimize ücretsiz" : "Bu masal Premium üyelere açık"}</h2><p className="mt-1.5 max-w-2xl">{uyeOl ? "Ücretsiz üye olun; tam ekran sesli okuma, durup düşündüren sorular, yazdırılabilir masal kitabı ve öğretmen rehberi hemen açılsın. Kart bilgisi istenmez." : "Tam ekran resimli okuma, durup düşündüren sorular, yazdırılabilir masal kitabı ve öğretmen rehberi Premium üyelikle açılır."}</p><div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">{uyeOl ? <Link href={girisYolu(c, "kayit")} className="btn btn-1">Ücretsiz üye ol</Link> : <Link href={v ? "/panel/uyelik" : "/fiyatlandirma"} className="btn btn-1">Premium&apos;u incele</Link>}{!uyeOl && hepsi.some((x) => !x.is_premium) && <Link href="/masallar" className="btn btn-2">Ücretsiz masallara bak</Link>}</div></div></div>}
    {b && m && <div className="mt-12 grid items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
      <div className="space-y-5"><Kutu t="Öğretmen rehberi" x={b.rehber} /><Kutu t="Masaldan önce" a={m.once} className="bg-gunes-l" />
        <Kutu t="İkinci okumada durulan yerler" className="bg-deniz-l"><ul className="mt-2 space-y-2">{m.sayfalar.map((s, i) => s.soru && <li key={i} className="flex gap-3"><span className="shrink-0 font-extrabold text-deniz">{i + 1}. sayfa</span><span>{s.soru}</span></li>)}</ul></Kutu>
        <Kutu t="Masaldan sonra" a={m.sonra} /><Kutu t="Ekrandan uzakta" x={b.fiziksel} className="bg-yaprak-l" /><Kutu t="Sınıfınıza göre uyarlayın" x={b.uyarlama} /><Kutu t="Neye bakabilirim?" a={b.gozlem} /><Kutu t="Hedefler" a={b.hedef} /></div>
      <div className="space-y-5"><Kutu t="Masalın yeni sözcükleri" className="bg-lila-l"><dl className="mt-2 space-y-2.5">{m.sozcukler.map((s) => <div key={s.s}><dt className="font-extrabold first-letter:uppercase">{s.s}</dt><dd>{s.a}</dd></div>)}</dl></Kutu><Kutu t="Malzemeler" a={b.materyal} className="bg-gunes-l" /><Kutu t="Güvenlik" a={b.guvenlik} className="border-2 border-gunes bg-card" /><Kutu t="Nasıl sergileyelim?" x={b.sergi} />{b.aile && <Kutu t="Veliye kısa mesaj" x={b.aile}><KopyaButonu metin={b.aile} /></Kutu>}
        {m.kaynak && <section className="flex gap-3 rounded-3xl border border-line bg-card p-5"><Quote className="shrink-0 text-nar" /><p className="text-sm"><b>Masalın kaynağı.</b> {m.kaynak}</p></section>}</div></div>}
    <MaarifCard a={maarif} ages={c.age_groups} signedIn={!!v} empty />
    <p className="mt-6 border-t border-line pt-5 text-sm text-soft">{c.reviewed_by ? `İnceleyen: ${c.reviewed_by}${c.reviewed_at ? `, ${fmtDate(c.reviewed_at)}` : ""}.` : "Masal metni henüz uzman incelemesinden geçmedi."} Hazırlayan: {c.prepared_by || "belirtilmedi"}. Güncelleme: {fmtDate(c.updated_at)}. {c.license_note}</p>
    {diger.length > 0 && <section className="mt-12"><h2 className="mb-5 text-2xl">Başka masallar</h2><div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{diger.map((x) => <MasalKarti key={x.id} c={x} />)}</div></section>}
  </div>;
}
