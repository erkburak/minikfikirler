import type { Metadata } from "next";
import Link from "@/components/link";
import { CreateButton, RowActions } from "@/components/work";
import { Empty, PageHead } from "@/components/ui";
import { ProposeButton } from "@/components/studio";
import { BicimSecici, BosSayfalar, Kurucu } from "@/components/tasarim/baslangic";
import { KilifKurucu } from "@/components/tasarim/kilif-kurucu";
import { KilifTanitim } from "@/components/tasarim/tanitim";
import { BOARD_TEMPLATES, CARD_SETS, LABEL_TEMPLATES, SHEET_TEMPLATES } from "@/content/design-templates";
import { createDesign } from "@/server/actions/work";
import { requireUser } from "@/server/auth";
import { sinifBilgisi } from "@/server/evrak";
import { cizimKatalogu } from "@/server/oyun-varlik";
import { db, must } from "@/server/supabase";
import { BICIMLER } from "@/scene/duzen";
import { resimli } from "@/scene/cizimler";
import { DESIGN_NAMES, designScene, type DesignKind } from "@/scene/schema";
import { SceneView } from "@/scene/SceneView";
import { buildSheet, type SheetSpec } from "@/scene/sheets";
import type { Scene } from "@/scene/types";
import { visualUrl } from "@/lib/activity";
import { yariyilMetni } from "@/lib/egitim-yili";
import { fmtDate } from "@/lib/utils";
export const metadata: Metadata = { title: "Tasarla" };
/** Başka sayfalardan gelen eski bağlantılar */
const ESKI: Record<string, string> = { pano: "pano", kart: "kart", etiket: "isimlik" };
const HAZIR: { ad: string; kind: DesignKind; l: { id: string; ad: string; scene: () => Scene }[] }[] = [
  { ad: "Çalışma kâğıtları", kind: "calisma-kagidi", l: SHEET_TEMPLATES.map((t) => ({ id: t.id, ad: t.ad, scene: () => buildSheet(t.spec, t.ad, t.note) })) }, { ad: "Sınıf panoları", kind: "pano", l: BOARD_TEMPLATES.map((t) => ({ id: t.id, ad: t.ad, scene: () => buildSheet(t.spec, t.ad) })) },
  { ad: "Kart setleri", kind: "kart", l: CARD_SETS.map((t) => ({ id: t.id, ad: t.ad, scene: () => buildSheet({ g: "kart", per: 4, mode: "renkli", cards: t.cards } as SheetSpec, t.ad) })) }, { ad: "Etiketler", kind: "etiket", l: LABEL_TEMPLATES.map((t) => ({ id: t.id, ad: t.ad, scene: () => designScene("etiket", t.data, t.ad) })) },
];
export default async function Page({ searchParams }: { searchParams: Promise<{ tur?: string; bicim?: string; bolum?: string }> }) {
  const q = await searchParams, v = await requireUser(`/panel/tasarla${q.bicim ? `?bicim=${encodeURIComponent(q.bicim)}` : ""}`), bicim = BICIMLER.find((b) => b.k === (q.bicim ?? ESKI[q.tur ?? ""])), liste = await cizimKatalogu();
  if (q.bicim === "hediye-kutusu" || q.bicim === "kilif") { const { ogretmen, cocuklar } = (await sinifBilgisi(v)).bilgi, adi = ogretmen.trim().split(/\s+/)[0]; return <div className="wrap py-8"><KilifKurucu liste={liste} premium={v.premium} imza={`${adi ? adi + " " : ""}Öğretmenin`} cocuklar={cocuklar} tatil={yariyilMetni()} /></div>; }
  if (bicim) return <div className="wrap py-8"><Kurucu key={bicim.k} bicim={bicim.k} liste={liste} premium={v.premium} /></div>;
  if (q.bolum === "hazir") return <div className="wrap py-8"><PageHead title="Hazır sayfalar" desc="Bir sayfayla başlayın, stüdyoda dilediğiniz gibi değiştirin."><Link href="/panel/tasarla" className="btn btn-2">Tasarla’ya dön</Link></PageHead>{HAZIR.map((h) => <section key={h.ad} className="mb-10"><h2 className="mb-3 text-xl">{h.ad}</h2><div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{h.l.map((t) => <CreateButton key={t.id} action={createDesign.bind(null, { kind: h.kind, template: t.id })} base="/panel/tasarla" className="card flex w-full flex-col overflow-hidden text-left transition hover:shadow-lift disabled:opacity-60"><SceneView scene={resimli(t.scene())} title={t.ad} className="w-full" /><span className="mt-auto w-full border-t border-line px-3 py-2.5 font-extrabold">{t.ad}</span></CreateButton>)}</div></section>)}</div>;
  const rows = must(await (await db()).from("user_designs").select("id,kind,title,data,updated_at").order("updated_at", { ascending: false }).limit(60)) as { id: string; kind: DesignKind; title: string; data: unknown; updated_at: string }[];
  return <div className="wrap py-8"><PageHead minik="boya" title="Bugün ne tasarlıyoruz?" desc="Birini seçin, temasını ve yazısını söyleyin; hazır gelen düzeni dilediğiniz gibi değiştirin." />
    <KilifTanitim />
    <BicimSecici adlar={Object.fromEntries(liste.map((c) => [c.key, c.ad]))} />
    <section className="mt-10"><h2 className="mb-1 text-xl">Boş sayfadan başla</h2><p className="mb-3 text-soft">Çizimleri, yazıları ve şekilleri kendiniz yerleştirin.</p><BosSayfalar /><p className="mt-4"><Link href="?bolum=hazir" className="font-extrabold text-nar hover:underline">Hazır çalışma sayfası, pano ve kart setlerinden seçin</Link></p></section>
    <section className="mt-10" id="tasarimlarim"><h2 className="mb-3 text-xl">Tasarımlarım</h2>{rows.length ? <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{rows.map((r) => { const s = designScene(r.kind, r.data, r.title); return <li key={r.id} className="card overflow-hidden"><Link href={`/panel/tasarla/${r.id}`} className="grid h-56 place-items-center overflow-hidden bg-gunes-l p-4" tabIndex={-1} aria-hidden><SceneView scene={s} imageUrl={(p) => visualUrl(p) ?? `/api/dosya/${p}`} title="" className="max-h-48 max-w-full rounded shadow-paper" /></Link><div className="p-3"><Link href={`/panel/tasarla/${r.id}`} className="block truncate font-extrabold hover:text-nar">{r.title}</Link><p className="mb-1 mt-1 text-sm text-soft">{s.bicim ?? DESIGN_NAMES[r.kind]}, {s.pages.length} sayfa, {fmtDate(r.updated_at, { day: "numeric", month: "long" })}</p><RowActions table="user_designs" id={r.id} title={r.title} href={`/panel/tasarla/${r.id}`} /><ProposeButton kind="tasarim" id={r.id} className="btn btn-2 btn-s mt-2 w-full">Yayına öner</ProposeButton></div></li>; })}</ul> : <Empty minik="boya" title="Henüz tasarımınız yok" desc="Yukarıdan birini seçin; ilk tasarımınız birkaç dakikada hazır olur." />}</section></div>;
}
