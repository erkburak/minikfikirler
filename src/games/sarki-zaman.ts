/** Söylenmiş şarkı kaydının ekrandaki hecelerle eşlenmesi. Sunucuda üretimden sonra bir kez hesaplanır, oyunda yalnızca okunur. */
import type { Sarki } from "./sarkilar";

/** Kayıtta bir sözcüğün söylendiği aralık, ms */
export type SozAni = { soz: string; bas: number; son: number };
/** anlar: söylenen her hecenin başladığı an (ms), dizeler art arda · son: kaydın uzunluğu · uyum: sözlerin ne kadarı kayıtta bulundu (0-1)
 *  sira: şarkıcının dizeleri gerçekte söylediği sıra (yöneticinin düzelttiği kayıtlarda). Söyleten model bir dizeyi yineleyebiliyor ya da atlayabiliyor; kendi verdiği zaman bilgisi bunu göstermiyor. */
export type SarkiZamani = { anlar: number[]; son: number; uyum: number; sira?: number[] };
/** Şarkının kayıtta söylendiği hâli: yinelenen dize yeniden geçer, atlanan dize çıkar. */
export const soylenenSarki = (s: Sarki, sira?: number[]): Sarki => (sira ? { ...s, dizeler: sira.map((i) => s.dizeler[i]) } : s);
/** Sözlerin en az bu kadarı kayıtta bulunmalı; altında ekrandaki sözler sesi tutmaz. */
export const EN_AZ_UYUM = 0.85;

const harfler = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
export const heceler = (s: Sarki) => s.dizeler.flatMap((d, dize) => d.hece.map((h, hece) => ({ dize, hece, h, vurus: d.nota[hece][1] })));
/** Harfleri sırayla eşler: söylenişte sözcükler başka yerden bölünse, biri eksik ya da fazla olsa da öteki sözcükler yerini bulur. */
export function heceAnlari(s: Sarki, sozler: SozAni[], son: number): SarkiZamani {
  const H = heceler(s), A = H.flatMap((x, i) => [...harfler(x.h)].map((c) => ({ c, i }))), B = sozler.flatMap((w) => { const l = [...harfler(w.soz)]; return l.map((c, i) => ({ c, t: w.bas + ((w.son - w.bas) * i) / l.length })); }), n = A.length, m = B.length, W = m + 1, P = new Int32Array((n + 1) * W);
  for (let i = 1; i <= n; i++) P[i * W] = -i; for (let j = 1; j <= m; j++) P[j] = -j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) P[i * W + j] = Math.max(P[(i - 1) * W + j - 1] + (A[i - 1].c === B[j - 1].c ? 2 : -3), P[(i - 1) * W + j] - 1, P[i * W + j - 1] - 1);
  const t: (number | null)[] = H.map(() => null); let bulunan = 0;
  for (let i = n, j = m; i > 0 && j > 0;) { const ayni = A[i - 1].c === B[j - 1].c; if (P[i * W + j] === P[(i - 1) * W + j - 1] + (ayni ? 2 : -3)) { if (ayni) { t[A[i - 1].i] = B[j - 1].t; bulunan++; } i--; j--; } else if (P[i * W + j] === P[(i - 1) * W + j] - 1) i--; else j--; }
  // Kayıtta bulunamayan hece, iki yanındaki hecelerin arasına vuruşuna göre yerleşir.
  for (let i = 0; i < t.length; i++) if (t[i] === null) { let z = i; while (z < t.length && t[z] === null) z++; const a = i ? t[i - 1]! : 0, b = z < t.length ? t[z]! : son, v = H.slice(Math.max(0, i - 1), z).map((x) => x.vurus), top = v.reduce((x, y) => x + y, 0); let k = i ? v[0] : 0; for (let q = i; q < z; q++) { t[q] = a + ((b - a) * k) / top; k += H[q].vurus; } i = z; }
  let once = 0; return { anlar: t.map((x) => (once = Math.max(once, Math.round(x!)))), son: Math.round(son), uyum: n ? bulunan / n : 0 };
}
/** Verilen anda söylenen hecenin sırası; daha başlamadıysa -1 */
export const siradaki = (anlar: number[], ms: number) => { let a = 0, b = anlar.length; while (a < b) { const o = (a + b) >> 1; if (anlar[o] <= ms) a = o + 1; else b = o; } return a - 1; };

/** Kaydın çalınacak aralığı (ms). Söyleten model söze girmeden on saniyeden uzun çalabiliyor, sonuna da sözsüz müzik ekleyebiliyor; çocuklar beklemesin diye sözden dört vuruş önce girilir, son heceden sekiz vuruş sonra kısılarak bitirilir. */
export function calinanAralik({ anlar, son }: Pick<SarkiZamani, "anlar" | "son">, vurus: number): { bas: number; bit: number } {
  const bas = (anlar[0] ?? 0) - 4 * vurus, bit = (anlar.at(-1) ?? 0) + 8 * vurus; return { bas: bas > 1000 ? bas : 0, bit: son && bit > son - 1500 ? son : bit };
}

// ───── Düzeltme ─────
/** Kayıtta söylenen bir dize: şarkının kaçıncı dizesi ve hecelerinin anları */
export type SoylenenDize = { dize: number; anlar: number[] };
export function soylenenDizeler(s: Sarki, z: Pick<SarkiZamani, "anlar" | "sira">): SoylenenDize[] { let i = 0; return (z.sira ?? s.dizeler.map((_, d) => d)).map((dize) => ({ dize, anlar: z.anlar.slice(i, (i += s.dizeler[dize].hece.length)) })); }
/** Dizeyi verilen anda başlatır. Hecelerin arası, dizenin kayıttaki en yakın söylenişinden (yoksa vuruşundan) alınır. */
export function dizeKoy(s: Sarki, l: SoylenenDize[], dize: number, bas: number): SoylenenDize {
  const en = s.dizeler[dize].en, v = 60_000 / (s.tempo * 0.9), uzak = (x: SoylenenDize) => Math.abs(x.anlar[0] - bas), ornek = l.filter((x) => s.dizeler[x.dize].en === en && x.anlar.at(-1)! - x.anlar[0] > 150).sort((a, b) => uzak(a) - uzak(b))[0]; let t = 0;
  return { dize, anlar: (ornek ? ornek.anlar.map((a) => a - ornek.anlar[0]) : s.dizeler[dize].nota.map(([, n]) => { const x = t; t += n * v; return x; })).map((a) => Math.round(bas + a)) };
}
/** Düzeltilen dizeleri kaydın zamanına çevirir. Sonraki dize başladığında önceki biter; şarkıya ya da kayda sığmayan düzeltme null döner. */
export function dizelerdenZaman(s: Sarki, z: SarkiZamani, l: SoylenenDize[]): SarkiZamani | null {
  if (!l.length || l.length > 40 || l.some((x, i) => !s.dizeler[x.dize] || x.anlar.length !== s.dizeler[x.dize].hece.length || x.anlar.some((a, j) => !Number.isFinite(a) || a < (j ? x.anlar[j - 1] : 0)) || x.anlar[0] > z.son || (i > 0 && x.anlar[0] <= l[i - 1].anlar[0]))) return null;
  return { anlar: l.flatMap((x, i) => x.anlar.map((a) => Math.round(Math.min(a, l[i + 1]?.anlar[0] ?? z.son)))), son: z.son, uyum: z.uyum, sira: l.map((x) => x.dize) };
}
/** Kayıtta dinlenip bakılması gereken yerler: dizenin sözleri aynı ana yığılmışsa şarkıcı onu atlamış, ardından uzun ara varsa araya söz eklemiş olabilir. */
export type Supheli = { dize: number; ne: "atlanmis" | "ara" };
export function supheliDizeler(s: Sarki, z: SarkiZamani): Supheli[] {
  if (z.sira) return []; const l = soylenenDizeler(s, z), aralar = l.slice(1).map((x, i) => (x.anlar[0] - l[i].anlar.at(-1)!) / s.dizeler[l[i].dize].nota.at(-1)![1]), orta = [...aralar].sort((a, b) => a - b)[aralar.length >> 1];
  return l.flatMap(({ dize, anlar }, i): Supheli[] => (anlar.length > 1 && anlar.at(-1)! - anlar[0] < 150 ? [{ dize, ne: "atlanmis" }] : i < aralar.length && aralar[i] > orta * 1.8 && l[i + 1].anlar[0] - anlar.at(-1)! > 1500 ? [{ dize, ne: "ara" }] : []));
}

// ───── Söyletme ─────
export const SARKI_TARZ = {
  koro: { ad: "Kadın şarkıcı ve çocuk korosu", tarz: ["warm friendly female lead singer", "small happy children's choir joining in"] },
  solo: { ad: "Kadın şarkıcı", tarz: ["warm friendly female singer", "clear solo vocal up front"] },
  cocuk: { ad: "Çocuk korosu", tarz: ["cheerful young children's choir singing together", "clear unison vocals"] },
} as const;
export type SarkiTarz = keyof typeof SARKI_TARZ;
export const sarkiMetni = (s: Sarki) => s.dizeler.map((d) => d.en).join("\n");
const GIRIS = 3000;
/** ElevenLabs Müzik'e gönderilen plan. Kısa bir girişten sonra sözler, oyundaki sırayla ve çocukların yetişeceği hızda söylenir. */
export function sarkiPlani(s: Sarki, tarz: SarkiTarz) {
  const vurus = heceler(s).reduce((t, x) => t + x.vurus, 0), tempo = Math.round(s.tempo * 0.9), sure = Math.round((vurus * 60_000) / tempo / 500) * 500 + 2500;
  const ortak = { positive_styles: ["preschool sing-along nursery song", ...SARKI_TARZ[tarz].tarz, "very clear American English pronunciation", `steady ${tempo} BPM`, "simple major-key melody, ukulele, glockenspiel, soft hand claps"], negative_styles: ["spoken word", "rap", "ad-libs", "extra lyrics", "heavy drums", "distorted guitar", "autotune"], context_adherence: "high" };
  return { chunks: [{ text: "[Intro]", duration_ms: GIRIS, ...ortak }, { text: `[Verse]\n${sarkiMetni(s)}`, duration_ms: sure, ...ortak }] };
}
/** Üretilecek kaydın uzunluğu (ms) ve ElevenLabs hesabından gidecek yaklaşık kredi: dakikası 750 (ilk 11 şarkıda ölçüldü) */
export const sarkiSuresi = (s: Sarki) => sarkiPlani(s, "koro").chunks.reduce((t, c) => t + c.duration_ms, 0);
export const sarkiKredi = (s: Sarki) => Math.ceil((sarkiSuresi(s) / 60_000) * 750);
