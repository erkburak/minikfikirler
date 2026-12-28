import { z } from "zod";
import { addDays, fmtDate, mondayOf } from "./utils";
const s = (n = 4000) => z.string().max(n).default("");
export const DAILY = [
  ["konu", "Günün konusu", 1], ["kavramlar", "Kavramlar", 1], ["ciktilar", "Öğrenme çıktısı notları", 2], ["akis", "Günlük eğitim akışı", 4],
  ["turkce", "Türkçe etkinliği", 3], ["matematik", "Matematik etkinliği", 3], ["fen", "Fen etkinliği", 3], ["sanat", "Sanat etkinliği", 3], ["muzik", "Müzik etkinliği", 3],
  ["hareket", "Hareket etkinliği", 3], ["oyun", "Oyun ve drama", 3], ["merkezler", "Öğrenme merkezleri", 3], ["aile", "Aile katılımı", 2], ["degerlendirme", "Değerlendirme", 3], ["materyaller", "Kullanılacak materyaller", 2],
] as const;
export type DailyKey = (typeof DAILY)[number][0];
export const DAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma"];
export const CENTERS = [["blok", "Blok merkezi", "kutu"], ["kitap", "Kitap merkezi", "kitap"], ["sanat", "Sanat merkezi", "kalem"], ["fen", "Fen ve doğa merkezi", "yaprak"], ["muzik", "Müzik merkezi", "davul"], ["dramatik", "Dramatik oyun merkezi", "asci"], ["matematik", "Matematik merkezi", "top"], ["duyu", "Duyu merkezi", "sabun"]] as const;
/** Plandaki tek satır: etkinlik, sohbet sorusu, yazdırılacak hazır sayfa (tema/sayfa) ya da akıllı tahta oyunu. */
const item = z.object({ id: z.string().max(40), text: z.string().max(2000), slug: z.string().max(100).optional(), oyun: z.string().max(100).optional(), sayfa: z.string().regex(/^[a-z0-9-]{1,100}\/[a-z-]{1,20}$/).optional(), alan: z.string().max(20).optional(), tur: z.literal("soru").optional() });
export type PlanItem = z.infer<typeof item>;
export type ItemKind = "soru" | "sayfa" | "oyun" | "etkinlik";
export const itemKind = (x: PlanItem): ItemKind => x.tur ?? (x.sayfa ? "sayfa" : x.oyun ? "oyun" : "etkinlik");
/** Günlük planda etkinlik olarak tutulan alanlar: ad ve renk */
export const ALANLAR = { turkce: ["Türkçe", "#E1F0F7"], matematik: ["Matematik", "#FDF0CF"], fen: ["Fen", "#E3F1E3"], sanat: ["Sanat", "#FDEAE0"], muzik: ["Müzik", "#ECE7F7"], hareket: ["Hareket", "#FBE3EC"], oyun: ["Oyun ve drama", "#E0F3EF"] } as const satisfies Partial<Record<DailyKey, readonly [string, string]>>;
export type AlanKey = keyof typeof ALANLAR;
export const isAlan = (k?: string): k is AlanKey => !!k && Object.hasOwn(ALANLAR, k);
/** "Başlık: açıklama" biçimindeki satırı ikiye ayırır. */
export const itemParts = (text: string): [baslik: string, govde: string] => { const m = text.match(/^([^:\n]{2,90}):\s+([\s\S]+)$/); return m ? [m[1].trim(), m[2].trim()] : [text.trim(), ""]; };
/** Resmî programdan seçilenler. Yalnızca kayıt kimlikleri tutulur; metin ekranda ve PDF'te veritabanından okunur. */
const maarif = z.object({ surum: z.union([z.uuid(), z.literal("")]), ciktilar: z.array(z.uuid()).max(30), bilesenler: z.array(z.uuid()).max(300) }).default({ surum: "", ciktilar: [], bilesenler: [] });
/** Planın hazırlandığı temanın adresi; kapak, sayfa ve öneriler buradan gelir. */
const tema = s(100);
export const planSchemas = {
  gunluk: z.object({ ...(Object.fromEntries(DAILY.map(([k]) => [k, s()])) as Record<DailyKey, z.ZodDefault<z.ZodString>>), maarif, tema, etkinlikler: z.array(item).max(40).default([]) }),
  haftalik: z.object({ maarif, tema, konu: s(300), gunler: z.array(z.array(item).max(30)).length(5).default([[], [], [], [], []]), notlar: s() }),
  aylik: z.object({ temalar: s(600), hedefler: s(), ozelGunler: s(), haftalar: z.array(z.object({ konu: s(300), notlar: s(1500), tema })).max(6).default(Array.from({ length: 5 }, () => ({ konu: "", notlar: "", tema: "" }))), gunler: z.record(z.string().regex(/^\d{1,2}$/), z.string().max(300)).default({}) }),
  merkez: z.object({ tema, amac: s(1000), merkezler: z.record(z.enum(CENTERS.map((c) => c[0])), z.object({ etkinlik: s(1500), materyal: s(1000) })).default(() => Object.fromEntries(CENTERS.map(([k]) => [k, { etkinlik: "", materyal: "" }])) as never) }),
};
export type PlanType = keyof typeof planSchemas;
export type PlanData = { [K in PlanType]: z.infer<(typeof planSchemas)[K]> };
export const PLAN_NAMES: Record<PlanType, string> = { gunluk: "Günlük plan", haftalik: "Haftalık plan", aylik: "Aylık plan", merkez: "Öğrenme merkezi planı" };
export type PlanRow = { id: string; type: PlanType; title: string; plan_date: string; age_group: string | null; data: unknown; is_favorite: boolean; updated_at: string };
export const emptyPlan = <T extends PlanType>(t: T) => planSchemas[t].parse({}) as PlanData[T];
export const readPlan = <T extends PlanType>(t: T, d: unknown) => { const r = planSchemas[t].safeParse(d ?? {}), v = (r.success ? r.data : planSchemas[t].parse({})) as PlanData[T]; return t === "gunluk" ? (etkinligeAyir(v as PlanData["gunluk"]) as PlanData[T]) : v; };
/** Alan kutularına düz metin olarak yazılmış etkinlikler (eski planlar, yapay zekâ taslağı) tek tek düzenlenebilen satırlara ayrılır; metin kaybolmaz. */
export function etkinligeAyir(d: PlanData["gunluk"]): PlanData["gunluk"] {
  const l: PlanItem[] = [], o = { ...d }; let no = 0, dolu = d.etkinlikler.length;
  for (const alan of Object.keys(ALANLAR) as AlanKey[]) { const p = parcala(d[alan]); if (!p.length || dolu + p.length > 40) continue; dolu += p.length; o[alan] = ""; for (const text of p) l.push({ id: `m${++no}`, alan, text }); }
  return l.length ? { ...o, etkinlikler: [...d.etkinlikler, ...l.map((x) => (d.etkinlikler.some((y) => y.id === x.id) ? { ...x, id: `${x.id}-e` } : x))] } : d;
}
const parcala = (s: string) => s.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).flatMap((x) => (x.length <= 2000 ? [x] : x.match(/[\s\S]{1,2000}/g)!));
/** İçerikteki alan adını günlük plan bölümüne çevirir. */
export const AREA_TO_FIELD: Record<string, DailyKey> = { Türkçe: "turkce", Matematik: "matematik", Fen: "fen", Sosyal: "oyun", "Hareket ve Sağlık": "hareket", Hareket: "hareket", Sanat: "sanat", Müzik: "muzik", Drama: "oyun", Aile: "aile", Değerlendirme: "degerlendirme", "Öğrenme merkezleri": "merkezler" };
/** Belirli günler (ay-gün). Tarihi yıldan yıla değişmeyenler. */
export const SPECIAL_DAYS: Record<string, string> = { "10-04": "Hayvanları Koruma Günü", "10-29": "Cumhuriyet Bayramı", "11-10": "Atatürk'ü Anma", "11-20": "Dünya Çocuk Hakları Günü", "11-24": "Öğretmenler Günü", "12-12": "Yerli Malı Haftası", "03-21": "Orman Haftası", "03-22": "Dünya Su Günü", "04-23": "Ulusal Egemenlik ve Çocuk Bayramı", "05-19": "Atatürk'ü Anma, Gençlik ve Spor Bayramı", "06-05": "Dünya Çevre Günü" };

/** Tarihi değişmeyen resmî tatiller. Dinî bayramlar ve ara tatiller her yıl değiştiği için yazılmaz. */
export const RESMI_TATIL: Record<string, string> = { "01-01": "Yılbaşı", "04-23": "Çocuk Bayramı", "05-01": "Emek ve Dayanışma Günü", "05-19": "Gençlik ve Spor Bayramı", "07-15": "Demokrasi ve Millî Birlik Günü", "08-30": "Zafer Bayramı", "10-29": "Cumhuriyet Bayramı" };
/** Ayın haftaları (pazartesi tarihleri). Ayın başında yarım kalan hafta, ayda en az üç okul günü varsa sayılır. */
export function ayHaftalari(gun: string): string[] {
  const ay = gun.slice(0, 7), l: string[] = []; for (let d = mondayOf(ay + "-01"); d.slice(0, 7) <= ay; d = addDays(d, 7)) if ([0, 1, 2, 3, 4].filter((i) => addDays(d, i).slice(0, 7) === ay).length >= 3) l.push(d); return l;
}
/** Hafta içindeki belirli günler */
export const haftaninGunleri = (pzt: string): [gun: string, ad: string][] => [0, 1, 2, 3, 4, 5, 6].flatMap((i) => { const d = addDays(pzt, i), n = SPECIAL_DAYS[d.slice(5)]; return n ? [[d, n] as [string, string]] : []; });
/** Hafta sonunda sıradaki pazartesi, hafta içinde bugün */
export const okulGunu = (gun: string) => { const p = mondayOf(gun); return gun > addDays(p, 4) ? addDays(p, 7) : gun; };
/** 4–8 Ocak ya da 28 Aralık – 1 Ocak */
export const haftaAraligi = (pzt: string, ay: "long" | "short" = "long") => { const s = addDays(pzt, 4), f = fmtDate; return pzt.slice(0, 7) === s.slice(0, 7) ? `${f(pzt, { day: "numeric" })}–${f(s, { day: "numeric", month: ay })}` : `${f(pzt, { day: "numeric", month: ay })} – ${f(s, { day: "numeric", month: ay })}`; };
