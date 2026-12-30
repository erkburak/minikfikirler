import "server-only";
import { cache } from "react";
import { cumleler, MASAL_TURU, type Masal, type MasalKapak } from "@/content/masal";
import type { ContentBody } from "@/content/types";
import { ozet } from "@/games/varlik";
import { SESLENDIRME, type MasalTarz } from "./ai/ses";
import type { Card, Content } from "./contents";
import { db, must, service } from "./supabase";
import { getSecret } from "./system";

export const MASAL_KOVA = "masal-sesleri";
/** Seslendirmenin okuduğu metin ve onun özeti; metin değişince eski kayıt kullanılmaz. */
export const sayfaMetni = (metin: string) => cumleler(metin).map((c) => c.m);
export const sayfaOzeti = (metin: string) => ozet(sayfaMetni(metin).join(" "));
export const fonOzeti = (m: Pick<Masal, "fonTarif">) => ozet(m.fonTarif);

export type MasalSesi = { id: string; content_id: string; kind: "anlatim" | "fon"; page: number; text_key: string; duration_ms: number; marks: number[]; status: "bekliyor" | "yayinda" | "arsiv" };
/** Oyuncuya verilen kayıtlar: yalnızca yayındaki ve metni hâlâ aynı olan sayfalar. Yetki yoksa RLS boş döndürür. */
export type OynatSes = { sayfa: Record<number, { id: string; isaret: number[] }>; fon: string | null };
export async function masalSesleri(id: string, m: Masal): Promise<OynatSes> {
  const { data, error } = await (await db()).from("tale_audio").select("id,kind,page,text_key,marks").eq("content_id", id).eq("status", "yayinda"); if (error) { console.error("[masal sesi]", error.message); return { sayfa: {}, fon: null }; }
  const l = data as Pick<MasalSesi, "id" | "kind" | "page" | "text_key" | "marks">[]; return { sayfa: Object.fromEntries(l.filter((x) => x.kind === "anlatim" && m.sayfalar[x.page] && x.text_key === sayfaOzeti(m.sayfalar[x.page].metin)).map((x) => [x.page, { id: x.id, isaret: x.marks }])), fon: l.find((x) => x.kind === "fon")?.id ?? null };
}
/** Yayındaki masallar: küçük yaştan büyüğe, her yaşta önce ücretsiz olan. */
export const masallar = cache(async (): Promise<Card[]> => { const { data, error } = await (await db()).from("contents").select("id,slug,title,summary,category_id,theme_id,theme_section,skill_area,material_type,special_day,age_groups,tags,duration_min,is_premium,is_featured,is_demo,has_pdf,cover,cover_path,origin,published_at").eq("status", "yayinda").eq("material_type", MASAL_TURU).order("title").limit(200); if (error) throw new Error(error.message); return masalSirala(data as unknown as Card[]); });
export const masalSirala = <T extends Pick<Card, "age_groups" | "is_premium">>(l: T[]) => [...l].sort((a, b) => (a.age_groups[0] ?? "").localeCompare(b.age_groups[0] ?? "") || +a.is_premium - +b.is_premium);
export const masalKapakBilgisi = (c: Pick<Card, "cover">) => (c.cover as { masal?: MasalKapak }).masal ?? null;

// ───── Yönetim ─────
export type MasalAyar = { model: string; ses: string; tarz: MasalTarz; /** 30 günde okutulabilecek en çok harf */ sinir: number };
export const MASAL_AYAR: MasalAyar = { model: "eleven_multilingual_v2", ses: "", tarz: "sakin", sinir: 60_000 };
export const masalAyari = async (): Promise<MasalAyar> => ({ ...MASAL_AYAR, ...((must(await (service() ?? (await db())).from("system_settings").select("value").eq("key", "masal_ses").maybeSingle()) as { value: Partial<MasalAyar> } | null)?.value ?? {}) });
export const elevenAnahtari = () => getSecret(SESLENDIRME.elevenlabs.gizli);
export async function masalKullanimi(): Promise<{ harf: number; usd: number }> { const { data } = await (await db()).rpc("tale_audio_usage"), r = (Array.isArray(data) ? data[0] : data) as { chars_30?: number; usd?: number } | null; return { harf: Number(r?.chars_30 ?? 0), usd: Number(r?.usd ?? 0) }; }
export type YonetimMasali = { c: Content; m: Masal; b: ContentBody; sesler: MasalSesi[] };
/** Yönetim ekranı: bütün masallar, gövdeleri ve arşiv dışındaki sesleriyle. */
export async function tumMasallar(id?: string): Promise<YonetimMasali[]> {
  const s = await db(); let q = s.from("contents").select("*").eq("material_type", MASAL_TURU).order("title").limit(200); if (id) q = q.eq("id", id); const l = must(await q) as Content[]; if (!l.length) return []; const ids = l.map((c) => c.id);
  const [d, a] = await Promise.all([s.from("content_details").select("content_id,body").in("content_id", ids), sesleriOku(ids)]), body = new Map((must(d) as { content_id: string; body: ContentBody }[]).map((x) => [x.content_id, x.body]));
  return masalSirala(l.map((c) => ({ ...c, c }))).flatMap(({ c }) => { const b = body.get(c.id); return b?.masal ? [{ c, b, m: b.masal, sesler: a.filter((x) => x.content_id === c.id) }] : []; });
}
/** 1000'erli sayfalarla okunur; kayıt sayısı bunu aşabilir. */
async function sesleriOku(ids: string[]) { const s = await db(), l: MasalSesi[] = []; for (let i = 0; ; i += 1000) { const r = must(await s.from("tale_audio").select("id,content_id,kind,page,text_key,duration_ms,marks,status").in("content_id", ids).neq("status", "arsiv").order("created_at", { ascending: false }).order("id").range(i, i + 999)) as MasalSesi[]; l.push(...r); if (r.length < 1000) return l; } }
/** Sayfanın güncel metniyle uyuşan, yayında ya da bekleyen sesi var mı? */
export const eksikSayfalar = (x: Pick<YonetimMasali, "m" | "sesler">) => x.m.sayfalar.flatMap((p, i) => { const k = sayfaOzeti(p.metin); return x.sesler.some((a) => a.kind === "anlatim" && a.page === i && a.text_key === k) ? [] : [i]; });
