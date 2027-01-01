import "server-only";
import { cache } from "react";
import { ART } from "@/scene/art";
import kayit from "@/games/sozler.json";
import { SOZLUK } from "@/games/ingilizce";
import type { SarkiZamani } from "@/games/sarki-zaman";
import { ANLATALIM, BASKA, BIR_DAHA, BITIS, DINLEYIN, en, evet, harfSay, ingilizceMi, okunus, OVGU, OVGU_HAREKET, ozet, SAYALIM, SAYILAR, SELAM, SIRA_SIZDE, TEKRAR, type Okunuslar } from "@/games/varlik";
import { providerKey } from "./ai/run";
import { elevenHesap, SESLENDIRME, type SesAyar } from "./ai/ses";
import { CIZIMLER } from "./oyun-cizim";
import { cizimListesi } from "@/scene/cizimler";
import { anon, db, must, service } from "./supabase";
import { getSecret, getSettings } from "./system";

export const KOVA = "oyun-varliklari";
export type Varlik = { id: string; kind: "cizim" | "ses"; key: string; title: string; path: string; status: "bekliyor" | "yayinda" | "arsiv"; model: string; voice: string; created_at: string };
/** Adı tek başına söylendiğinde doğal duran nesneler */
const ADLAR = Object.values(ART).filter((a) => !["duygu", "ozel", "vucut", "oyun"].includes(a.group)).map((a) => evet(a.name));
/** Seslendirilecek bütün sözler. Oyun yönergeleri `npm run soz:liste` ile çıkarılır; sınama eksik söz bırakmaz. */
export const SOZLER = [...new Set([...[SELAM, BIR_DAHA, BASKA, SAYALIM, ANLATALIM, SIRA_SIZDE, DINLEYIN], ...OVGU, ...OVGU_HAREKET, ...TEKRAR, ...BITIS, ...(kayit as string[]).filter((m) => !SAYILAR.includes(m)), ...SOZLUK.flatMap((k) => k.l.map((x) => en(x.ing))), ...ADLAR])].map((metin) => ({ key: ozet(metin), metin, okunan: okunus(metin), dil: ingilizceMi(metin) ? "en" as const : "tr" as const }));
export const SAYI_SESLERI = SAYILAR.map((metin) => ({ key: ozet(metin), metin }));
export const EFEKTLER = Object.entries({ kedi: "one short cute cat meow", kopek: "a small friendly dog barking twice", inek: "one cow mooing", koyun: "one sheep bleating", tavuk: "a hen clucking softly", kus: "a small songbird chirping happily", ari: "a bee buzzing past", aslan: "a gentle cartoon lion roar, not scary", fil: "one elephant trumpeting", tren: "an old steam train whistle and chuffing", araba: "a friendly small car horn, two short beeps", davul: "a children's drum, three beats", zil: "one hand bell ringing clearly", otobus: "a school bus horn, one short beep" }).map(([art, tarif]) => ({ key: `efekt-${art}`, metin: `${ART[art].name} sesi`, tarif }));
export const SES_VARSAYILAN: SesAyar = { saglayici: "gemini", model: "gemini-3.8-flash-tts", ses: "Sulafat", tarz: "warm and playful, speaking slowly and clearly", butce: 200 };
export const sesAyari = async (): Promise<SesAyar> => ({ ...SES_VARSAYILAN, ...((must(await (service() ?? (await db())).from("system_settings").select("value").eq("key", "oyun_ses").maybeSingle()) as { value: Partial<SesAyar> } | null)?.value ?? {}) });
export const okunusAyari = async (): Promise<Okunuslar> => ({ sozcuk: {}, soz: {}, ...((must(await (service() ?? (await db())).from("system_settings").select("value").eq("key", "oyun_okunus").maybeSingle()) as { value: Partial<Okunuslar> } | null)?.value ?? {}) });
/** Yönetimin kendi sesiyle eklediği kayıtlar bu adla tutulur; toplu seslendirme onlara dokunmaz. */
export const ELLE = "elle";
export const sesAnahtari = async (saglayici: string) => (saglayici === "gemini" ? providerKey("gemini") : getSecret(SESLENDIRME[saglayici]?.gizli ?? "-"));
/** Kayıtlar 1000'erli sayfalarla okunur; ses kaydı sayısı bunu aşabilir. */
export const varliklar = cache(async (kind: Varlik["kind"]): Promise<Varlik[]> => { const s = await db(), l: Varlik[] = []; for (let i = 0; ; i += 1000) { const r = must(await s.from("game_assets").select("id,kind,key,title,path,status,model,voice,created_at").eq("kind", kind).neq("status", "arsiv").order("created_at", { ascending: false }).order("id").range(i, i + 999)) as Varlik[]; l.push(...r); if (r.length < 1000) return l; } });
export type SarkiKaydiSatiri = { id: string; key: string; status: "bekliyor" | "yayinda"; duration_ms: number; provider: string; created_at: string; zaman: SarkiZamani };
/** Şarkıların bekleyen ve yayındaki kayıtları, yeniden eskiye */
export const sarkiKayitlari = async () => must(await (await db()).from("game_assets").select("id,key,status,duration_ms,provider,created_at,zaman").eq("kind", "sarki").neq("status", "arsiv").order("created_at", { ascending: false }).limit(200)) as SarkiKaydiSatiri[];
/** Tasarla'daki çizimler: yayındakiler ile elle çizilmiş yedekler, grupları ve ücretsiz olup olmadıklarıyla. */
export const cizimKatalogu = cache(async () => { const { data, error } = await anon().from("game_assets").select("key,title").eq("kind", "cizim").eq("status", "yayinda").order("key").limit(1000); if (error) console.error("[çizim kataloğu]", error.message); return cizimListesi((data ?? []) as { key: string; title: string }[]); });
export async function harcanan() { const [{ data }, set] = await Promise.all([(await db()).rpc("game_assets_spent"), getSettings()]); return { usd: Number(data ?? 0), kur: set.ai_limitler.kur }; }
export async function durum() {
  const [c, s, h, ayar, okunuslar] = await Promise.all([varliklar("cizim"), varliklar("ses"), harcanan(), sesAyari(), okunusAyari()]), ck = new Set(c.map((x) => x.key)), sk = new Set(s.map((x) => x.key)), eksikSoz = [...SOZLER, ...SAYI_SESLERI].filter((x) => !sk.has(x.key)), P = SESLENDIRME[ayar.saglayici], eleven = ayar.saglayici === "elevenlabs" ? await sesAnahtari("elevenlabs") : null, hesap = eleven ? await elevenHesap(eleven) : null;
  return { cizimler: c, sesler: s, eksikCizim: CIZIMLER.filter((x) => !ck.has(x.key)).map((x) => x.key), eksikSoz: eksikSoz.length, /** ElevenLabs üyelikteki harfle çalışır, oyunların TL bütçesine yazılmaz */ harf: ayar.saglayici === "elevenlabs" ? { kalan: hesap && Math.max(0, hesap.sinir - hesap.kullanilan), yenilenme: hesap?.yenilenme ?? null, efekt: EFEKTLER.filter((e) => !sk.has(e.key)).length } : null, /** Eksik sözlerin dile göre sayısı, harfi ve tahmini tutarı (TL) */ eksikDil: (["tr", "en"] as const).map((dil) => { const l = eksikSoz.filter((x) => ingilizceMi(x.metin) === (dil === "en")); return { dil, adet: l.length, harf: l.reduce((t, x) => t + harfSay(x.metin), 0), tl: l.reduce((t, x) => t + P.fiyat(ayar.model, x.metin.length), 0) * h.kur }; }), ...h, ayar, okunuslar, /** Bir sözü okutmanın tahmini tutarı (TL): sabit ve harf başına */ okumaTl: [P.fiyat(ayar.model, 0) * h.kur, ((P.fiyat(ayar.model, 100) - P.fiyat(ayar.model, 0)) / 100) * h.kur] as [number, number] };
}
