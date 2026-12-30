import "server-only";
import { Mp3Encoder } from "@breezystack/lamejs";
import { AiError, geminiKok as GEMINI } from "./providers";
/** Seslendirme sağlayıcıları. İkisi de 24 kHz, tek kanal, 16 bit ham ses döndürür; kırpma, ses düzeyi ve MP3 dönüşümü burada yapılır. */
export type SesAyar = { saglayici: string; model: string; ses: string; tarz: string; /** Oyun çizimi ve sesi için toplam üst sınır (TL) */ butce: number };
export type SesModel = { id: string; ad: string; not: string };
export type Ses = { id: string; ad: string; not: string; ornek?: string };
const HZ = 24_000;
/** Sağlayıcının günlük istek hakkı dolduysa ne zaman yenileneceği ("3 saat 32 dakika"); başka hatalarda null. */
export function gunlukSinir(m: string): string | null { if (!/per day/i.test(m)) return null; const [, s, d] = m.match(/retry in (?:(\d+)h)?(?:(\d+)m)?/i) ?? []; return [s && `${s} saat`, d && `${d} dakika`].filter(Boolean).join(" ") || "birkaç saat"; }
export type Okuma = { pcm: Int16Array; usd: number };
type Istek = { key: string; model: string; ses: string; tarz: string; metin: string };
type Saglayici = { ad: string; gizli: string; modeller: SesModel[]; /** Tahmini maliyet, dolar */ fiyat: (model: string, harf: number, now?: Date) => number; sesler: (key: string) => Promise<Ses[]>; oku: (i: Istek) => Promise<Okuma> };

async function istek(url: string, init: RequestInit, sure = 60_000): Promise<Response> {
  for (let i = 0; ; i++) {
    let r: Response; try { r = await fetch(url, { ...init, signal: AbortSignal.timeout(sure), cache: "no-store" }); } catch (e) { if (i < 2 && (e as Error).name !== "TimeoutError") { await new Promise((ok) => setTimeout(ok, 900 * 3 ** i)); continue; } throw new AiError((e as Error).name === "TimeoutError" ? "Yanıt süresi aşıldı" : "Sağlayıcıya ulaşılamadı"); }
    if (r.ok) return r; const j = await r.json().catch(() => ({})), d = j?.detail, m = String(j?.error?.message ?? (typeof d === "string" ? d : d?.message) ?? "bilinmeyen hata").slice(0, 220);
    // Dakikalık sınırda sağlayıcının söylediği süre kadar beklenir; günlük sınırda beklemenin yararı yok.
    if ((r.status === 429 || r.status >= 500) && i < (r.status === 429 ? 4 : 2) && !/quota|billing|credit|per day/i.test(m)) { const s = Number(m.match(/retry in ([\d.]+)\s*s/i)?.[1]); await new Promise((ok) => setTimeout(ok, r.status === 429 ? (s > 0 ? Math.min(s + 1 + i, 65) * 1000 : 9000 * (i + 1)) : 1200 * 3 ** i)); continue; }
    throw new AiError(`HTTP ${r.status}: ${m}`, r.status === 429 || r.status >= 500);
  }
}
const pcmOku = (b: Buffer): Int16Array => { let s = b; if (b.length > 44 && b.toString("latin1", 0, 4) === "RIFF") { let i = 12; while (i + 8 < b.length && b.toString("latin1", i, i + 4) !== "data") i += 8 + b.readUInt32LE(i + 4); s = b.subarray(i + 8); } const o = new Int16Array(s.length >> 1); for (let i = 0; i < o.length; i++) o[i] = s.readInt16LE(i * 2); return o; };
const ELEVEN = () => (process.env.ELEVENLABS_BASE_URL || "https://api.elevenlabs.io").replace(/\/$/, "");
/** Yanıtın neresinde olursa olsun ilk ses bloğunu bulur. */
function sesBlogu(j: unknown): string | null { if (!j || typeof j !== "object") return null; const o = j as Record<string, unknown>; if (typeof o.data === "string" && o.data.length > 400 && (o.type === "audio" || /audio/.test(String(o.mime_type ?? o.mimeType ?? "")))) return o.data; for (const v of Object.values(o)) { const x = sesBlogu(v); if (x) return x; } return null; }
/** [28.12.2026 fiyatı, 1.1.2027 sonrası], 1 milyon ses birimi için dolar; saniyede 25 birim */
const G_FIYAT: Record<string, [number, number]> = { "gemini-3.8-flash-tts": [9, 18], "gemini-3.8-flash-lite-tts": [6, 12] }, E_FIYAT: Record<string, number> = { eleven_v4: 0.08, eleven_v4_turbo: 0.04, eleven_v3: 0.08, eleven_multilingual_v2: 0.08, eleven_flash_v2_5: 0.04 };
/** Model kısa sözlerin dilini kendi tahmin edip yabancı aksanla okuyabiliyor; Türkçe olduğu açıkça söylenir. Belgede değerin yazımı verilmediğinden, geri çevrilirse sıradaki denenir. */
const DILLER = ["tr-TR", "tr", undefined]; let dil = 0;
const birim = (m: string, now: Date) => (G_FIYAT[m] ?? [9, 18])[now.toISOString() >= "2027" ? 1 : 0] / 1e6;
export const SESLENDIRME: Record<string, Saglayici> = {
  gemini: {
    ad: "Gemini (Google)", gizli: "ai:gemini", modeller: [{ id: "gemini-3.8-flash-tts", ad: "Gemini 3.8 Flash TTS", not: "Doğal ses, önerilen" }, { id: "gemini-3.8-flash-lite-tts", ad: "Gemini 3.8 Flash-Lite TTS", not: "Üçte bir daha ucuz" }],
    fiyat: (m, harf, now = new Date()) => (harf / 11 + 3.5) * 25 * birim(m, now), // sözler arasındaki durak ve yeniden okunanlar da ücrete girer (28 Aralık 2026 ölçümü)
    sesler: async () => ([["Sulafat", "sıcak"], ["Vindemiatrix", "yumuşak"], ["Leda", "genç"], ["Laomedeia", "neşeli"], ["Aoede", "ferah"], ["Achernar", "sakin"], ["Autonoe", "parlak"], ["Zephyr", "parlak"], ["Kore", "net"], ["Despina", "akıcı"], ["Achird", "arkadaşça"], ["Puck", "neşeli"], ["Sadachbia", "canlı"], ["Iapetus", "net"]] as const).map(([id, not]) => ({ id, ad: id, not })),
    oku: async ({ key, model, ses, tarz, metin }) => {
      const gonder = () => istek(`${GEMINI()}/interactions`, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body: JSON.stringify({ model, input: [{ type: "user_input", content: [{ type: "text", text: metin, ...(tarz ? { annotations: [{ type: "speech_metadata", style: tarz }] } : {}) }] }], response_format: { type: "audio", mime_type: "audio/l16", sample_rate: HZ }, generation_config: { speech_config: [{ voice: ses, language: DILLER[dil] }] } }) }); let r: Response;
      for (;;) { const d = dil; try { r = await gonder(); break; } catch (e) { if (d >= DILLER.length - 1 || !(e instanceof AiError) || !/^HTTP 400.*language/i.test(e.message)) throw e; if (dil === d) dil++; } }
      const d = sesBlogu(await r.json()); if (!d) throw new AiError("Ses yanıtı okunamadı"); const pcm = pcmOku(Buffer.from(d, "base64")); return { pcm, usd: (pcm.length / HZ) * 25 * birim(model, new Date()) + (metin.length / 3) * 0.5e-6 };
    },
  },
  elevenlabs: {
    ad: "ElevenLabs", gizli: "ses:elevenlabs", modeller: [{ id: "eleven_v3", ad: "Eleven v3", not: "En duygulu okuma" }, { id: "eleven_multilingual_v2", ad: "Multilingual v2", not: "Dengeli ve tutarlı" }, { id: "eleven_flash_v2_5", ad: "Flash v2.5", not: "Yarı fiyatına" }, { id: "eleven_v4", ad: "Eleven v4", not: "En yeni model" }],
    fiyat: (m, harf) => (harf / 1000) * (E_FIYAT[m] ?? 0.08),
    sesler: async (key) => {
      const l: Ses[] = []; let next = ""; for (let i = 0; i < 3; i++) { const j = await (await istek(`${ELEVEN()}/v2/voices?page_size=100${next && `&next_page_token=${encodeURIComponent(next)}`}`, { headers: { "xi-api-key": key } }, 20_000)).json(); for (const v of (j.voices ?? []) as { voice_id: string; name: string; category?: string; labels?: Record<string, string>; preview_url?: string }[]) l.push({ id: v.voice_id, ad: v.name, not: [v.labels?.gender === "female" ? "kadın" : v.labels?.gender === "male" ? "erkek" : "", v.labels?.accent, v.category === "premade" ? "hazır ses" : v.category].filter(Boolean).join(", ") }); if (!j.has_more || !j.next_page_token) break; next = j.next_page_token; } return l;
    },
    oku: async ({ key, model, ses, metin }) => {
      const r = await istek(`${ELEVEN()}/v1/text-to-speech/${encodeURIComponent(ses)}?output_format=pcm_24000`, { method: "POST", headers: { "content-type": "application/json", "xi-api-key": key }, body: JSON.stringify({ text: metin, model_id: model, ...(model === "eleven_multilingual_v2" ? {} : { language_code: "tr" }), voice_settings: { stability: 0.5, similarity_boost: 0.8, ...(/v3|v4/.test(model) ? {} : { style: 0.25, speed: 0.92 }) } }) });
      const pcm = pcmOku(Buffer.from(await r.arrayBuffer())); if (pcm.length < HZ / 5) throw new AiError("Ses yanıtı okunamadı"); return { pcm, usd: (metin.length / 1000) * (E_FIYAT[model] ?? 0.08) };
    },
  },
};
/** Hayvan ve araç sesleri; yalnızca ElevenLabs anahtarı varsa üretilir. */
export async function efektUret(key: string, tarif: string): Promise<Okuma> {
  const r = await istek(`${ELEVEN()}/v1/sound-generation?output_format=pcm_24000`, { method: "POST", headers: { "content-type": "application/json", "xi-api-key": key }, body: JSON.stringify({ text: tarif, duration_seconds: 2, prompt_influence: 0.6, model_id: "eleven_text_to_sound_v3" }) }); return { pcm: pcmOku(Buffer.from(await r.arrayBuffer())), usd: (2 / 60) * 0.12 };
}
const ENERJI = 480; // 20 ms
const guc = (p: Int16Array) => Array.from({ length: Math.floor(p.length / ENERJI) }, (_, i) => { let s = 0; for (let k = i * ENERJI; k < (i + 1) * ENERJI; k++) s += p[k] * p[k]; return Math.sqrt(s / ENERJI); });
/** Baştaki ve sondaki sessizliği atar, ses düzeyini bütün kayıtlarda eşitler. */
export function duzelt(p: Int16Array): Int16Array {
  const e = guc(p), top = Math.max(...e, 1), esik = Math.max(top * 0.035, 60), a = e.findIndex((x) => x > esik), z = e.findLastIndex((x) => x > esik); if (a < 0) return new Int16Array(0);
  const s = p.slice(Math.max(0, (a - 2) * ENERJI), Math.min(p.length, (z + 7) * ENERJI)), dolu = guc(s).filter((x) => x > esik), rms = Math.sqrt(dolu.reduce((t, x) => t + x * x, 0) / Math.max(1, dolu.length)); let tepe = 1; for (const x of s) tepe = Math.max(tepe, Math.abs(x)); const k = Math.min(4200 / rms, 30_500 / tepe);
  for (let i = 0; i < s.length; i++) s[i] = Math.round(s[i] * k * Math.min(1, i / 120, (s.length - i) / 900)); return s;
}
/** Bir sözün yaklaşık okunma süresi, saniye. */
export const okumaSuresi = (metin: string) => 0.35 + metin.length / 14;
/** Tek kayıtta sırayla okunan kısa sözleri (sayıları) aradaki sessizlikten böler. Sayı tutmazsa null: tahminle bölünmez. */
export function sessizliktenBol(p: Int16Array, n: number): Int16Array[] | null {
  for (const enAz of [30, 22, 16, 12, 9, 7]) { const l = konusmalar(p, enAz).map(([a, b]) => kes(p, a, b)), boy = l.map((x) => x.length).sort((a, b) => a - b); // iki sözcük tek parçada kaldıysa o parça ötekilerden çok uzundur
    if (l.length === n && boy[n - 1] <= boy[(n - 1) >> 1] * 2.2) return l; if (l.length > n) return null; }
  return null;
}
const kes = (p: Int16Array, a: number, b: number) => p.slice(Math.max(0, a - 2) * ENERJI, Math.min(p.length, (b + 5) * ENERJI));
/** Kayıttaki konuşma parçaları [baş, son), 20 ms'lik adımlarla; en az enAz adımlık sessizlikle ayrılır. */
function konusmalar(p: Int16Array, enAz: number): [number, number][] {
  const e = guc(p), top = Math.max(...e, 1), bos = e.map((x) => x < Math.max(top * 0.05, 70)), l: [number, number][] = []; let bas = -1, sus = 0;
  for (let i = 0; i <= e.length; i++) { const b = i === e.length || bos[i]; if (!b) { if (bas < 0) bas = i; sus = 0; } else if (bas >= 0 && (++sus >= enAz || i === e.length)) { if (i + 1 - sus - bas >= 3) l.push([bas, i + 1 - sus]); bas = -1; sus = 0; } } return l;
}
/** Konuşma parçalarını sözlere dağıtır: hem durakların uzunluğuna hem her sözün beklenen süresine en iyi uyan kesim aranır.
 *  Cümle içindeki duraklar da olabileceği için parça sayısı söz sayısından çok olabilir. Emin olunamayan sözler null kalır. */
export function sozlereDagit(l: [number, number][], sure: number[]): ([number, number] | null)[] {
  const n = sure.length, K = l.length, yok = sure.map(() => null); if (K < n || !n) return yok; if (n === 1) return [[l[0][0], l[K - 1][1]]];
  const sus = l.slice(1).map((x, i) => x[0] - l[i][1]), esik = [...sus].sort((a, b) => b - a)[n - 2], sapma = sure.map((x) => 0.2 + 0.1 / x), beklenen = sure.reduce((t, x) => t + x, 0) * 50;
  const durak = sus.map((x) => (Math.max(0, Math.log(esik / x)) / 0.35) ** 2 / 2), boy = (a: number, b: number) => l[b - 1][1] - l[a][0]; let hiz = (l[K - 1][1] - l[0][0] - [...sus].sort((a, b) => b - a).slice(0, n - 1).reduce((t, x) => t + x, 0)) / beklenen;
  const z = (j: number, a: number, b: number) => Math.log(boy(a, b) / (sure[j] * 50 * hiz)) / sapma[j];
  /** yasak: kesilmeyecek durak */
  const coz = (yasak = -1): { bedel: number; k: number[] } => {
    let onc = Array.from({ length: K + 1 }, (_, b) => (b ? z(0, 0, b) ** 2 / 2 : Infinity)); const iz: number[][] = [];
    for (let j = 1; j < n; j++) { const yeni = Array<number>(K + 1).fill(Infinity), y = Array<number>(K + 1).fill(-1); for (let b = j + 1; b <= K - (n - 1 - j); b++) for (let a = j; a < b; a++) { if (a - 1 === yasak || onc[a] === Infinity) continue; const c = onc[a] + durak[a - 1] + z(j, a, b) ** 2 / 2; if (c < yeni[b]) { yeni[b] = c; y[b] = a; } } onc = yeni; iz.push(y); }
    const k = [K]; for (let j = n - 2; j >= 0; j--) k.unshift(iz[j]?.[k[0]] ?? -1); return { bedel: onc[K], k: [0, ...k] };
  };
  let en = coz(); if (en.bedel === Infinity) return yok; const oran = sure.map((x, j) => boy(en.k[j], en.k[j + 1]) / (x * 50)).sort((a, b) => a - b); hiz = oran[n >> 1]; if (hiz < 0.4 || hiz > 2.6) return yok; en = coz(); if (en.bedel === Infinity) return yok;
  // Kesim başka yere de konabiliyorsa iki yanındaki söz, süresi tutmayan sözün komşuları da şüphelidir.
  const kesik = Math.max(1, [...sus].sort((a, b) => b - a)[(n - 1) >> 1]), iyi = sure.map((_, j) => Math.abs(z(j, en.k[j], en.k[j + 1])) < 2.1), sinir = Array.from({ length: n - 1 }, (_, j) => { const q = en.k[j + 1] - 1; return sus[q] > kesik * 0.3 && coz(q).bedel - en.bedel > 3; });
  const l2 = sure.map((_, j): [number, number] | null => (iyi[j] && iyi[j - 1] !== false && iyi[j + 1] !== false && sinir[j - 1] !== false && sinir[j] !== false ? [l[en.k[j]][0], l[en.k[j + 1] - 1][1]] : null)); return l2.filter(Boolean).length * 2 >= n ? l2 : yok;
}
/** Tek kayıtta okunan sözleri böler; güvenle ayrılamayan sözün yerinde null döner. */
export function sozlereBol(p: Int16Array, sure: number[]): (Int16Array | null)[] { return sozlereDagit(konusmalar(p, 7), sure).map((x) => x && kes(p, x[0], x[1])); }
export function mp3(p: Int16Array): { bytes: Buffer; ms: number } { const enc = new Mp3Encoder(1, HZ, 64), l: Buffer[] = []; for (let i = 0; i < p.length; i += 1152) l.push(Buffer.from(enc.encodeBuffer(p.subarray(i, i + 1152)))); l.push(Buffer.from(enc.flush())); return { bytes: Buffer.concat(l), ms: Math.round((p.length / HZ) * 1000) }; }
