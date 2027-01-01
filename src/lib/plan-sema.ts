import { z } from "zod";
import { CENTERS, DAILY, etkinligeAyir, type DailyKey } from "./plans";
/** Planların yapısı ve denetimi. Zod yalnızca burada yüklenir; ekranların kullandığı sabitler plans.ts içindedir. */
const s = (n = 4000) => z.string().max(n).default("");
/** Plandaki tek satır: etkinlik, sohbet sorusu, yazdırılacak hazır sayfa (tema/sayfa) ya da akıllı tahta oyunu. */
const item = z.object({ id: z.string().max(40), text: z.string().max(2000), slug: z.string().max(100).optional(), oyun: z.string().max(100).optional(), sayfa: z.string().regex(/^[a-z0-9-]{1,100}\/[a-z-]{1,20}$/).optional(), alan: z.string().max(20).optional(), tur: z.literal("soru").optional() });
export type PlanItem = z.infer<typeof item>;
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
export const emptyPlan = <T extends PlanType>(t: T) => planSchemas[t].parse({}) as PlanData[T];
export const readPlan = <T extends PlanType>(t: T, d: unknown) => { const r = planSchemas[t].safeParse(d ?? {}), v = (r.success ? r.data : planSchemas[t].parse({})) as PlanData[T]; return t === "gunluk" ? (etkinligeAyir(v as PlanData["gunluk"]) as PlanData[T]) : v; };
