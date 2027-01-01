export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");
const ALAN_ADI = "https://minikfikirler.com";
/** Yayındaki site hiçbir zaman localhost adresi üretmez: ayar eksik ya da yanlış kalmışsa alan adı kullanılır.
 *  Bu adres arama motoru bağlantılarında, e-postalarda ve ödeme dönüşünde kullanılır. */
export function siteAdresi(ayar: string | undefined, sunucuda: boolean, yayin: boolean) {
  const u = (ayar ?? "").trim().replace(/\/+$/, ""), yerel = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(u);
  return /^https?:\/\/[^\s/]+$/.test(u) && !(yerel && sunucuda) ? u : sunucuda || yayin ? ALAN_ADI : "http://localhost:3000";
}
export const siteUrl = () => siteAdresi(process.env.NEXT_PUBLIC_SITE_URL, !!(process.env.VERCEL || process.env.VERCEL_ENV || process.env.AWS_LAMBDA_FUNCTION_NAME), process.env.NODE_ENV === "production");
export const waHref = (no: string, metin = "Merhaba, minikfikirler.com hakkında bilgi almak istiyorum.") => (no ? `https://wa.me/${no}?text=${encodeURIComponent(metin)}` : "");
/** Premium isteği. Üye hesabını bulabilmemiz için e-postasını kendisi yazar; bağlantıya kişisel bilgi konmaz. */
export const waPremium = (no: string, paket?: string) => waHref(no, `Merhaba, minikfikirler.com'da Premium üye olmak istiyorum.${paket ? ` Paket: ${paket}.` : ""}\nSitedeki e-posta adresim: `);
export const fold = (s: string) => s.toLocaleLowerCase("tr").replace(/[ıçğöşüâîû]/g, (c) => "icgosuaiu"["ıçğöşüâîû".indexOf(c)]);
export const slugify = (s: string) => fold(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
export const fmtDate = (d: string | Date, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) => new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", ...o }).format(new Date(d));
export const fmtTL = (kurus: number) => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", minimumFractionDigits: kurus % 100 ? 2 : 0 }).format(kurus / 100);
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
export const addDays = (iso: string, n: number) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const mondayOf = (iso: string) => addDays(iso, -((new Date(iso + "T12:00:00Z").getUTCDay() + 6) % 7));
export const AGES: Record<string, string> = { "36-48": "36–48 ay", "48-60": "48–60 ay", "60-72": "60–72 ay" };
export type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
/** Açık yönlendirmeyi engeller: yalnızca site içi yollar. */
export const safeNext = (p: unknown, d = "/panel") => (typeof p === "string" && /^\/(?![/\\])[^\s\\]*$/.test(p) ? p : d);

/** Stüdyodan yayımlanan etkinlikler kendi adresinde, diğer içerikler /icerik altında açılır. */
export const contentHref = (c: { slug: string; origin?: string }) => `/${c.origin === "studyo" ? "okul-oncesi-etkinlikleri" : "icerik"}/${c.slug}`;
