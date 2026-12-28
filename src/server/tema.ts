import "server-only";
import { cache } from "react";
import { HAFTA, gunEtkinlikleri } from "@/content/tema-haftasi";
import { temaSeti } from "@/content/tema-setleri";
import { planSchemas, type PlanData } from "@/lib/plans";
import { TEMA_SAYFALARI, temaSahnesi, temaSayfasi, type TemaSayfa } from "@/scene/tema-seti";
import { toBlackWhite } from "@/scene/sheets";
import { getDetails, listContents, type Card, type Theme } from "./contents";
import { everyGame, type GameRow } from "./games";
import { cizimKatalogu } from "./oyun-varlik";
import { Pdf } from "./pdf";
import { sceneImages } from "./pdf-images";

const adlar = cache(async () => { const m = new Map((await cizimKatalogu()).map((c) => [c.key, c.ad])); return (k: string) => m.get(k) ?? ""; });
export const temaSahnesiAdli = async (t: Theme, p: TemaSayfa) => temaSahnesi(t, p, await adlar());
/** Tek sayfa ya da (sayfa verilmezse) bütün set. Ortak çizimler belgeye bir kez konur. */
export async function temaPdf(t: Theme, sayfa: TemaSayfa | null, sb: boolean): Promise<Uint8Array> {
  const pdf = await Pdf.create(`${t.name} teması${sayfa ? `: ${sayfa.ad}` : ", bütün sayfalar"}`), ad = await adlar();
  const l = (sayfa ? [sayfa] : TEMA_SAYFALARI).map((p) => temaSahnesi(t, p, ad)).map((s) => (sb ? toBlackWhite(s) : s));
  const img = await sceneImages(pdf, { ...l[0], pages: l.flatMap((s) => s.pages) }); for (const s of l) pdf.scene(s, img); return pdf.save();
}
/** Temanın oyunları: önce tema metinlerinde seçilenler, sonra yönetimde bağlanan oyun. */
export async function temaOyunlari(t: Theme): Promise<GameRow[]> { const l = (await everyGame()).filter((g) => g.status === "yayinda"); return [...new Set([...temaSeti(t).oyunlar, t.game_slug ?? ""])].flatMap((s) => l.find((g) => g.slug === s) ?? []).slice(0, 4); }
export async function temaIcerikleri(t: Theme, yas?: string) {
  const { items } = await listContents({ themeId: t.id, yas, limit: 80 }), paket = items.find((c) => c.material_type === "tema-paketi" && c.theme_id === t.id), body = paket ? (await getDetails(paket.id))?.body ?? null : null;
  const kalan = items.filter((c) => c.material_type !== "tema-paketi"); return { paket, body, resimli: kalan.filter((c) => c.origin === "studyo" || !c.is_demo), diger: kalan.filter((c) => c.origin !== "studyo" && c.is_demo) };
}
/** Temayı haftalık plana döker: tema paketinin alan etkinlikleri, resimli etkinlikler, hazır sayfalar ve oyunlar. */
export function haftaPlani(t: Theme, alanlar: { alan: string; baslik: string; metin: string }[], resimli: Card[], oyunlar: GameRow[]): PlanData["haftalik"] {
  const s = temaSeti(t), et = gunEtkinlikleri(resimli); let no = 0; const id = () => `t${++no}`;
  return planSchemas.haftalik.parse({
    konu: `${t.name}: ${t.summary}`.slice(0, 300), notlar: `Sohbet soruları:\n${s.sorular.join("\n")}${alanlar.filter((a) => a.alan === "Aile").map((a) => `\n\nAile katılımı: ${a.baslik}. ${a.metin}`).join("")}`.slice(0, 4000),
    gunler: HAFTA.map((g, i) => [
      { id: id(), text: `${g.ad}: ${g.ne}. Güne şu soruyla başlayın: “${s.sorular[i] ?? s.sorular[0]}”` },
      ...alanlar.filter((a) => g.alan.includes(a.alan)).map((a) => ({ id: id(), text: `${a.alan}, ${a.baslik}: ${a.metin}`.slice(0, 600) })),
      ...et[i].map((c) => ({ id: id(), text: `${c.title}: ${c.summary}`.slice(0, 600), slug: c.slug })),
      { id: id(), text: `Hazır sayfalar: ${g.sayfa.map((k) => temaSayfasi(k)?.ad).join(", ")} (Temalar, ${t.name}).` },
      ...(g.oyun !== undefined && oyunlar[g.oyun] ? [{ id: id(), text: `Akıllı tahta: ${oyunlar[g.oyun].name}. ${oyunlar[g.oyun].summary}`.slice(0, 600), oyun: oyunlar[g.oyun].slug }] : []),
    ]),
  }) as PlanData["haftalik"];
}
