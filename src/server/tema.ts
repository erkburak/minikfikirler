import "server-only";
import { cache } from "react";
import type { TemaOzet } from "@/components/planla/ortak";
import { BOYAMA_TURU } from "@/content/boyama";
import { ayinTemalari, temaSeti } from "@/content/tema-setleri";
import { hazirOnizleme, kapakResmi, TEMA_SAYFALARI, temaSahnesi, type TemaSayfa } from "@/scene/tema-seti";
import { toBlackWhite } from "@/scene/sheets";
import { getDetails, getThemes, listContents, type Theme } from "./contents";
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
/** Seçim ekranları için temalar; verilen günün ayına uyanlar önce gelir. */
export async function temaOzetleri(gun: string): Promise<TemaOzet[]> { const l = (await getThemes()).filter((t) => t.is_published); return ayinTemalari(l, gun, l.length).map((t) => ({ slug: t.slug, ad: t.name, ozet: t.summary, kapak: kapakResmi(t), renk: t.color, art: t.art, onizleme: hazirOnizleme(t) })); }
/** Temanın oyunları: önce tema metinlerinde seçilenler, sonra yönetimde bağlanan oyun. */
export async function temaOyunlari(t: Theme): Promise<GameRow[]> { const l = (await everyGame()).filter((g) => g.status === "yayinda"); return [...new Set([...temaSeti(t).oyunlar, t.game_slug ?? ""])].flatMap((s) => l.find((g) => g.slug === s) ?? []).slice(0, 4); }
export async function temaIcerikleri(t: Theme, yas?: string) {
  const { items } = await listContents({ themeId: t.id, yas, limit: 140 }), paket = items.find((c) => c.material_type === "tema-paketi" && c.theme_id === t.id), body = paket ? (await getDetails(paket.id))?.body ?? null : null;
  /* Boyama sayfaları ayrı döner: çok oldukları için günlük akışı ve hazır planı doldurmasınlar. */ const kalan = items.filter((c) => c.material_type !== "tema-paketi" && c.material_type !== BOYAMA_TURU); return { paket, body, boyama: items.filter((c) => c.material_type === BOYAMA_TURU), resimli: kalan.filter((c) => c.origin === "studyo" || !c.is_demo), diger: kalan.filter((c) => c.origin !== "studyo" && c.is_demo) };
}
