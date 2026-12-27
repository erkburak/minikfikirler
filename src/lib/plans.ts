import { z } from "zod";
const s = (n = 4000) => z.string().max(n).default("");
export const DAILY = [
  ["konu", "Günün konusu", 1], ["kavramlar", "Kavramlar", 1], ["ciktilar", "Öğrenme çıktısı notları", 2], ["akis", "Günlük eğitim akışı", 4],
  ["turkce", "Türkçe etkinliği", 3], ["matematik", "Matematik etkinliği", 3], ["fen", "Fen etkinliği", 3], ["sanat", "Sanat etkinliği", 3], ["muzik", "Müzik etkinliği", 3],
  ["hareket", "Hareket etkinliği", 3], ["oyun", "Oyun ve drama", 3], ["merkezler", "Öğrenme merkezleri", 3], ["aile", "Aile katılımı", 2], ["degerlendirme", "Değerlendirme", 3], ["materyaller", "Kullanılacak materyaller", 2],
] as const;
export type DailyKey = (typeof DAILY)[number][0];
export const DAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma"];
export const CENTERS = [["blok", "Blok merkezi", "kutu"], ["kitap", "Kitap merkezi", "kitap"], ["sanat", "Sanat merkezi", "kalem"], ["fen", "Fen ve doğa merkezi", "yaprak"], ["muzik", "Müzik merkezi", "davul"], ["dramatik", "Dramatik oyun merkezi", "asci"], ["matematik", "Matematik merkezi", "top"], ["duyu", "Duyu merkezi", "sabun"]] as const;
const item = z.object({ id: z.string().max(40), text: z.string().max(600), slug: z.string().max(100).optional(), oyun: z.string().max(100).optional() });
export type WeekItem = z.infer<typeof item>;
/** Resmî programdan seçilenler. Yalnızca kayıt kimlikleri tutulur; metin ekranda ve PDF'te veritabanından okunur. */
const maarif = z.object({ surum: z.union([z.uuid(), z.literal("")]), ciktilar: z.array(z.uuid()).max(30), bilesenler: z.array(z.uuid()).max(300) }).default({ surum: "", ciktilar: [], bilesenler: [] });
export const planSchemas = {
  gunluk: z.object({ ...(Object.fromEntries(DAILY.map(([k]) => [k, s()])) as Record<DailyKey, z.ZodDefault<z.ZodString>>), maarif }),
  haftalik: z.object({ maarif, konu: s(300), gunler: z.array(z.array(item).max(30)).length(5).default([[], [], [], [], []]), notlar: s() }),
  aylik: z.object({ temalar: s(600), hedefler: s(), ozelGunler: s(), haftalar: z.array(z.object({ konu: s(300), notlar: s(1500) })).max(6).default(Array.from({ length: 5 }, () => ({ konu: "", notlar: "" }))), gunler: z.record(z.string().regex(/^\d{1,2}$/), z.string().max(300)).default({}) }),
  merkez: z.object({ amac: s(1000), merkezler: z.record(z.enum(CENTERS.map((c) => c[0])), z.object({ etkinlik: s(1500), materyal: s(1000) })).default(() => Object.fromEntries(CENTERS.map(([k]) => [k, { etkinlik: "", materyal: "" }])) as never) }),
};
export type PlanType = keyof typeof planSchemas;
export type PlanData = { [K in PlanType]: z.infer<(typeof planSchemas)[K]> };
export const PLAN_NAMES: Record<PlanType, string> = { gunluk: "Günlük plan", haftalik: "Haftalık plan", aylik: "Aylık plan", merkez: "Öğrenme merkezi planı" };
export type PlanRow = { id: string; type: PlanType; title: string; plan_date: string; age_group: string | null; data: unknown; is_favorite: boolean; updated_at: string };
export const emptyPlan = <T extends PlanType>(t: T) => planSchemas[t].parse({}) as PlanData[T];
export const readPlan = <T extends PlanType>(t: T, d: unknown) => { const r = planSchemas[t].safeParse(d ?? {}); return (r.success ? r.data : planSchemas[t].parse({})) as PlanData[T]; };
/** İçerikteki alan adını günlük plan bölümüne çevirir. */
export const AREA_TO_FIELD: Record<string, DailyKey> = { Türkçe: "turkce", Matematik: "matematik", Fen: "fen", Sosyal: "oyun", "Hareket ve Sağlık": "hareket", Hareket: "hareket", Sanat: "sanat", Müzik: "muzik", Drama: "oyun", Aile: "aile", Değerlendirme: "degerlendirme", "Öğrenme merkezleri": "merkezler" };
/** Belirli günler (ay-gün). Tarihi yıldan yıla değişmeyenler. */
export const SPECIAL_DAYS: Record<string, string> = { "10-04": "Hayvanları Koruma Günü", "10-29": "Cumhuriyet Bayramı", "11-10": "Atatürk'ü Anma", "11-20": "Dünya Çocuk Hakları Günü", "11-24": "Öğretmenler Günü", "12-12": "Yerli Malı Haftası", "03-21": "Orman Haftası", "03-22": "Dünya Su Günü", "04-23": "Ulusal Egemenlik ve Çocuk Bayramı", "05-19": "Atatürk'ü Anma, Gençlik ve Spor Bayramı", "06-05": "Dünya Çevre Günü" };
