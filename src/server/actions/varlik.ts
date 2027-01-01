"use server";
import sharp from "sharp";
import { z } from "zod";
import type { Result } from "@/lib/utils";
import { EFEKT_HARF, harfSay, ingilizceMi, okunacak, type Okunuslar } from "@/games/varlik";
import { AiError } from "../ai/providers";
import { imageProvider, runImage } from "../ai/run";
import { duzelt, efektUret, elevenHesap, mp3, gunlukSinir, okumaSuresi, sessizliktenBol, sozlereBol, SESLENDIRME, type Ses } from "../ai/ses";
import { getViewer } from "../auth";
import { MINIK_ORNEK } from "../minik-ornek";
import { CIZIMLER, cizimYonergesi, eksikIsler, kenarSil, kes, type CizimIsi } from "../oyun-cizim";
import { EFEKTLER, ELLE, harcanan, KOVA, okunusAyari, SAYI_SESLERI, sesAnahtari, sesAyari, SOZLER, varliklar } from "../oyun-varlik";
import { db, service, trError } from "../supabase";
import { getSettings } from "../system";

const NO = { ok: false as const, error: "Bu işlem için yönetici yetkisi gerekir." }, err = (error: string) => ({ ok: false as const, error }), ok = { ok: true as const, data: undefined };
const admin = async () => { const v = await getViewer(); return v?.profile.role === "admin" && v.profile.status === "active" ? v : null; };
const ayarSema = z.object({ saglayici: z.enum(Object.keys(SESLENDIRME) as [string]), model: z.string().regex(/^[a-z0-9._-]{3,60}$/, "Model seçin."), ses: z.string().regex(/^[A-Za-z0-9_-]{2,60}$/, "Ses seçin."), tarz: z.string().trim().max(120), butce: z.number().min(1, "Bütçe en az 1 TL olmalı.").max(100_000) });
export async function sesAyariKaydet(x: z.input<typeof ayarSema>): Promise<Result> { if (!(await admin())) return NO; const p = ayarSema.safeParse(x); if (!p.success) return err(p.error.issues[0].message); const { error } = await (await db()).from("system_settings").upsert({ key: "oyun_ses", value: p.data, is_public: false }, { onConflict: "key" }); return error ? err(trError(error)) : ok; }
export async function sesleriListele(saglayici: string): Promise<Result<Ses[]>> { if (!(await admin()) || !Object.hasOwn(SESLENDIRME, saglayici)) return NO; const key = await sesAnahtari(saglayici); if (!key) return err("Önce API anahtarını kaydedin."); try { return { ok: true, data: await SESLENDIRME[saglayici].sesler(key) }; } catch (e) { return err(hata(e)); } }
const hata = (e: unknown) => { const m = e instanceof AiError ? e.message : ""; if (!m) console.error("[oyun sesi]", (e as Error).message); const g = gunlukSinir(m); if (g) return `Sağlayıcının bugünkü istek hakkı doldu. ${g} sonra kaldığı yerden sürdürebilirsiniz; hazır olan sesler kaydedildi.`; return /quota|billing|credit|insufficient|limit: 0/i.test(m) ? `Sağlayıcı isteği bakiye veya kota nedeniyle geri çevirdi. ${m}` : m ? `Sağlayıcı yanıt vermedi. ${m}` : "İşlem tamamlanamadı."; };

/** Tek kullanım kaydı altında bir grup ses isteği. */
async function sesKaydi(uid: string, saglayici: string, model: string) {
  const s = service(); if (!s) throw new Error("Sunucu anahtarı yok"); const l = (await getSettings()).ai_limitler, { data, error } = await s.rpc("reserve_ai_usage", { p_user: uid, p_feature: "oyun-ses", p_provider: saglayici, p_model: model, p_user_daily: 1_000_000, p_user_monthly: 1_000_000, p_global_daily: l.genel_gunluk, p_global_monthly: l.genel_aylik });
  if (error) throw new AiError(error.message.includes("AI_GENEL") ? "Sitenin günlük yapay zekâ sınırı doldu." : "Kullanım kaydı açılamadı."); return (usd: number, durum: "ok" | "error", not = "") => s.from("ai_usage_logs").update({ cost_usd: usd, status: durum, error: not.slice(0, 300) || null, prompt_version: "oyun-ses-1" }).eq("id", data);
}
export async function sesDene(x: { saglayici: string; model: string; ses: string; tarz: string }): Promise<Result<string>> {
  const v = await admin(); if (!v) return NO; const p = ayarSema.omit({ butce: true }).safeParse(x); if (!p.success) return err(p.error.issues[0].message); const key = await sesAnahtari(p.data.saglayici); if (!key) return err("Önce API anahtarını kaydedin.");
  try { const kapat = await sesKaydi(v.profile.id, p.data.saglayici, p.data.model); try { const r = await SESLENDIRME[p.data.saglayici].oku({ ...p.data, key, metin: "Merhaba çocuklar, ben Minik! Tavşanı havucuna götürelim." }); await kapat(r.usd, "ok"); return { ok: true, data: `data:audio/mpeg;base64,${mp3(duzelt(r.pcm)).bytes.toString("base64")}` }; } catch (e) { await kapat(0, "error", (e as Error).message); throw e; } } catch (e) { return err(hata(e)); }
}

type Kayit = { kind: "cizim" | "ses"; key: string; title: string; bytes: Buffer; ms?: number; provider: string; model: string; voice?: string };
/** Kaydı onay bekleyen olarak ekler; numarasını, olmadıysa null döndürür. */
async function kaydet(k: Kayit): Promise<string | null> {
  const s = await db(), path = `${k.kind}/${k.key}/${crypto.randomUUID()}.${k.kind === "ses" ? "mp3" : "webp"}`, u = await s.storage.from(KOVA).upload(path, k.bytes, { contentType: k.kind === "ses" ? "audio/mpeg" : "image/webp" }); if (u.error) { console.error("[oyun varlığı]", u.error.message); return null; }
  const { data, error } = await s.from("game_assets").insert({ kind: k.kind, key: k.key, title: k.title.slice(0, 400), path, duration_ms: k.ms ?? 0, provider: k.provider, model: k.model, voice: k.voice ?? "" }).select("id").single(); if (error) { console.error("[oyun varlığı]", error.message); await s.storage.from(KOVA).remove([path]); return null; } return (data as { id: string }).id;
}
export type Adim = { hazir: number; kalan: number; harcanan: number; kur: number; /** Bu adımda işlenen anahtarlar; aynı turda yeniden denenmez */ yapilan: string[]; olmadi: number; /** ElevenLabs hesabında kalan harf */ harf?: number; dur?: string };
const adimSema = z.object({ butce: z.number().min(1).max(100_000), atla: z.array(z.string().max(80)).max(1500), yalniz: z.array(z.string().max(80)).max(200).optional(), adet: z.number().int().min(1).max(3).default(3), /** Seçili sesle okunmamış bütün kayıtları yenile */ yeniden: z.boolean().default(false), /** Sözler yerine hayvan ve araç sesleri (yalnızca ElevenLabs) */ efekt: z.boolean().default(false), /** Yalnızca bu dildeki sözler; her dil ayrı sesle okutulabilsin diye */ dil: z.enum(["tr", "en"]).optional() });
/** Bir seferde en çok üç çizim üretir. Her çizim birkaç parçaya kesilip yayına alınmayı bekleyen kayıt olur. */
export async function cizimUret(x: z.input<typeof adimSema>): Promise<Result<Adim>> {
  if (!(await admin())) return NO; const p = adimSema.safeParse(x); if (!p.success) return err("Geçersiz istek."); const ip = await imageProvider(); if (!ip) return err("Çizim modeli seçilmemiş. Yapay zekâ sayfasından bir çizim modeli seçin.");
  const [var_, h] = await Promise.all([varliklar("cizim"), harcanan()]), varlar = new Set(var_.map((c) => c.key)), atla = new Set(p.data.atla), eksik = new Set((p.data.yalniz ?? CIZIMLER.map((c) => c.key).filter((k) => !varlar.has(k))).filter((k) => !atla.has(k))), isler = eksikIsler(eksik), cevap = (o: Partial<Adim>): Result<Adim> => ({ ok: true, data: { hazir: 0, kalan: eksik.size, harcanan: h.usd, kur: h.kur, yapilan: [], olmadi: 0, ...o } });
  if (!isler.length) return cevap({}); if (!(ip.price > 0)) return err("Çizim modelinin birim fiyatı yazılmamış; bütçe izlenemez."); const sigan = Math.floor((p.data.butce / h.kur - h.usd) / ip.price); if (sigan < 1) return cevap({ dur: "Bütçe sınırına gelindi." });
  const logo = isler.some((i) => i.logo) ? await sharp(Buffer.from(MINIK_ORNEK, "base64")).resize(704, 672, { kernel: "lanczos3" }).png().toBuffer() : undefined;
  const sonuc = await Promise.all(isler.slice(0, Math.min(p.data.adet, sigan)).map(async (is: CizimIsi) => {
    const r = await runImage(cizimYonergesi(is), null, undefined, { oran: is.oran, ornek: is.logo ? logo : undefined, ozellik: "oyun-cizim", surum: "oyun-cizim-1" }), keys = is.parcalar.map((q) => q.key); if (!r.ok) return { hazir: 0, olmadi: keys, hata: r.error };
    let l: (Buffer | null)[]; try { l = await kes(r.data.bytes, is); } catch (e) { console.error("[oyun çizimi]", (e as Error).message); l = []; }
    const d = await Promise.all(is.parcalar.map(async (q, i) => (l[i] ? await kaydet({ kind: "cizim", key: q.key, title: q.ad, bytes: l[i]!, provider: ip.provider, model: r.data.model }) : false))); return { hazir: d.filter(Boolean).length, olmadi: keys.filter((_, i) => !d[i]), hata: "" };
  }));
  const yapilan = isler.slice(0, sonuc.length).flatMap((i) => i.parcalar.map((q) => q.key)), hepsi = sonuc.every((s) => s.hata); return cevap({ hazir: sonuc.reduce((t, s) => t + s.hazir, 0), kalan: [...eksik].filter((k) => !yapilan.includes(k)).length, harcanan: (await harcanan()).usd, yapilan, olmadi: sonuc.reduce((t, s) => t + s.olmadi.length, 0), ...(hepsi ? { dur: sonuc[0].hata } : {}) });
}
type Dil = "tr" | "en";
/** Tek sözcüğün önünde ve arkasında okutulan, sonra atılan tanıdık sözler */
const TASIYAN: Record<Dil, [string, string]> = { tr: ["Top.", "Kuş."], en: ["Ball.", "Bird."] };
/** Düzeltmeler için ElevenLabs hesabında bırakılan harf */
const HARF_PAYI = 2000, HZ = 24_000;
/** Sözleri n'li gruplara böler; Türkçe ve İngilizce aynı kayıtta okutulmaz. */
const dilli = <T extends { dil: Dil }>(l: T[], n: number): T[][] => (["tr", "en"] as const).flatMap((d) => { const x = l.filter((s) => s.dil === d); return Array.from({ length: Math.ceil(x.length / n) }, (_, i) => x.slice(i * n, i * n + n)); });
/** Bir seferde bir grup sözü seslendirir. Sayılar tek kayıtta okunup sessizlikten bölünür. */
export async function sesUret(x: z.input<typeof adimSema>): Promise<Result<Adim>> {
  const v = await admin(); if (!v) return NO; const p = adimSema.safeParse(x); if (!p.success) return err("Geçersiz istek."); const ayar = await sesAyari(), P = SESLENDIRME[ayar.saglayici], key = await sesAnahtari(ayar.saglayici); if (!key) return err("Seslendirme için önce API anahtarını kaydedin.");
  const [var_, h, oku_] = await Promise.all([varliklar("ses"), harcanan(), okunusAyari()]), varlar = new Set(var_.filter((c) => !p.data.yeniden || c.voice === ELLE || c.key.startsWith("efekt-") || (c.voice === ayar.ses && c.model === ayar.model)).map((c) => c.key)), atla = new Set(p.data.atla), sec = p.data.yalniz && new Set(p.data.yalniz), gerek = (k: string) => !atla.has(k) && (sec ? sec.has(k) : !varlar.has(k)), soz = (p.data.efekt ? [] : SOZLER).filter((s) => gerek(s.key) && (!p.data.dil || s.dil === p.data.dil)).map((s) => ({ ...s, okunan: oku_.soz[s.key] ?? okunacak(s.metin, oku_.sozcuk) })), sayi = !p.data.efekt && p.data.dil !== "en" && SAYI_SESLERI.some((s) => gerek(s.key)), efektler = p.data.efekt && ayar.saglayici === "elevenlabs" ? EFEKTLER.filter((e) => gerek(e.key)) : [], toplam = soz.length + (sayi ? SAYI_SESLERI.length : 0) + efektler.length;
  const cevap = (o: Partial<Adim>): Result<Adim> => ({ ok: true, data: { hazir: 0, kalan: toplam, harcanan: h.usd, kur: h.kur, yapilan: [], olmadi: 0, ...o } }); if (!toplam) return cevap({});
  const gemini = ayar.saglayici === "gemini", grup = soz.slice(0, gemini ? 90 : 72), tahmin = grup.reduce((t, s) => t + P.fiyat(ayar.model, s.metin.length), 0) + 0.002; if (gemini && h.usd + tahmin > p.data.butce / h.kur) return cevap({ dur: "Bütçe sınırına gelindi." });
  // ElevenLabs üyelikteki harfle çalışır: TL bütçesi yerine hesapta kalan harfe bakılır, düzeltmeler için bir pay bırakılır.
  const kalanHarf = async () => { const x = gemini ? null : await elevenHesap(key); return x ? Math.max(0, x.sinir - x.kullanilan) : undefined; }, varHarf = await kalanHarf(), gerekHarf = grup.reduce((t, s) => t + harfSay(s.okunan), 0) + (sayi ? 120 : 0) + Math.min(8, efektler.length) * EFEKT_HARF; if (varHarf !== undefined && varHarf < gerekHarf + HARF_PAYI) return cevap({ harf: varHarf, dur: `ElevenLabs hesabınızda ${varHarf.toLocaleString("tr-TR")} harf kaldı; düzeltmeler için ayrılan paya dokunmadan sürdürülemiyor.` });
  const bas = Date.now(), olmadi: string[] = [], yapilan: string[] = []; let usd = 0, hazir = 0, son = "", ustuste = 0;
  const oku = async (metin: string, dil?: Dil) => { const o = await P.oku({ key, model: ayar.model, ses: ayar.ses, tarz: ayar.tarz, metin, dil }); usd += o.usd; return o.pcm; };
  type Soz = { key: string; metin: string; okunan: string; dil: Dil }; const yaz = async (s: { key: string; metin: string }, pcm: Int16Array) => { const m = mp3(duzelt(pcm)); if (m.ms < 150 || m.ms > 20_000 || !(await kaydet({ kind: "ses", key: s.key, title: s.metin, bytes: m.bytes, ms: m.ms, provider: ayar.saglayici, model: ayar.model, voice: ayar.ses }))) return; hazir++; bitti.add(s.key); }, bitti = new Set<string>(), artik: Soz[] = [];
  // Gemini günde yalnızca 100 istek kabul eder: sözler gruplar hâlinde tek kayıtta okunur, sonra bölünür. Güvenle ayrılamayanlar toplanıp bir kez daha, yine topluca okunur.
  // "Ev." gibi tek sözcük kendi başına okutulunca model fazladan ses ekler ya da yabancı aksana kayar; iki tanıdık sözün arasında okutulup ortası alınır.
  const kisa = async (s: Soz): Promise<void> => { const [a, z] = TASIYAN[s.dil], l = [a, s.okunan, z], x = sozlereBol(await oku(l.join(" <long pause> "), s.dil), l.map(okumaSuresi))[1]; await yaz(s, x ?? (await oku(s.okunan, s.dil))); };
  /** Bir gruptaki sözlerin dili aynıdır. */
  const paket = async (l: Soz[]): Promise<void> => { if (l.length === 1 && !/\s/.test(l[0].okunan)) return kisa(l[0]); const pcm = await oku(l.map((s) => (/[.!?…]$/.test(s.okunan) ? s.okunan : `${s.okunan}.`)).join(" <long pause> "), l[0].dil), b = l.length === 1 ? [pcm] : sozlereBol(pcm, l.map((s) => okumaSuresi(s.okunan))); await Promise.all(l.map((s, i) => { const x = b[i]; if (x) return yaz(s, x); artik.push(s); })); };
  /** ElevenLabs her sözü ayrı okur. Toplu okutup verdiği zaman bilgisiyle bölmek denendi: kısa sözlerde bilgi kayıyor, "A horse!" kaydına "A giraffe!" düşebiliyor. Süresi metne uymayan okuma bir kez yinelenir. */
  const tek = async (s: Soz): Promise<void> => { for (let i = 0; i < 2; i++) { const pcm = duzelt(await oku(s.okunan, s.dil)), oran = pcm.length / HZ / okumaSuresi(s.okunan); if (oran > 0.3 && oran < 2.6) return yaz(s, pcm); } };
  type Is = { keys: string[]; yap: () => Promise<unknown> }; const isler: Is[] = []; for (const l of dilli(grup, gemini && grup.length > 8 ? 15 : 1)) isler.push({ keys: l.map((s) => s.key), yap: () => (gemini ? paket(l) : tek(l[0])) });
  if (sayi) isler.unshift({ keys: SAYI_SESLERI.map((s) => s.key), yap: async () => { const l = sessizliktenBol(await oku(SAYI_SESLERI.map((s) => `${s.metin}.`).join(gemini ? " <long pause> " : " ... ")), SAYI_SESLERI.length); if (l) await Promise.all(SAYI_SESLERI.map((s, i) => yaz(s, l[i]))); } });
  isler.push(...efektler.slice(0, 8).map((e): Is => ({ keys: [e.key], yap: async () => { const o = await efektUret(key, e.tarif); usd += o.usd; await yaz(e, o.pcm); } })));
  try {
    const kapat = await sesKaydi(v.profile.id, ayar.saglayici, ayar.model), kuyruk = [...isler], isci = async () => { while (ustuste < 4 && Date.now() - bas < 170_000) { const i = kuyruk.shift(); if (!i) return; yapilan.push(...i.keys); try { await i.yap(); ustuste = 0; } catch (e) { son = hata(e); ustuste += gunlukSinir((e as Error).message) ? 9 : 1; if (ustuste >= 9) return; } } };
    await Promise.all(Array.from({ length: gemini ? 4 : 2 }, isci));
    if (artik.length && ustuste < 4 && Date.now() - bas < 200_000) { for (const l of dilli(artik.splice(0), 12)) kuyruk.push({ keys: [], yap: () => paket(l) }); await Promise.all([isci(), isci()]); }
    olmadi.push(...yapilan.filter((k) => !bitti.has(k))); await kapat(usd, hazir ? "ok" : "error", son);
  } catch (e) { return err(hata(e)); }
  return cevap({ hazir, kalan: Math.max(0, toplam - yapilan.length), harcanan: (await harcanan()).usd, yapilan, olmadi: olmadi.length, harf: await kalanHarf(), ...(ustuste >= 4 || (!hazir && son) ? { dur: son } : {}) });
}
// ───── Tek bir sesi düzenleme ─────
const SOZ = new Map([...SOZLER.map((s) => [s.key, s.metin] as const), ...SAYI_SESLERI.map((s) => [s.key, s.metin] as const), ...EFEKTLER.map((e) => [e.key, e.metin] as const)]), anahtarS = z.string().regex(/^[a-z0-9_-]{1,80}$/).refine((k) => SOZ.has(k), "Bu ses oyunlarda kullanılmıyor.");
const TARZ = { normal: "", yavas: "very slow, every syllable clear", neseli: "very cheerful and excited", sakin: "calm, soft and gentle", soru: "curious, asking a question" };
const b64 = (p: Int16Array) => Buffer.from(p.buffer, p.byteOffset, p.byteLength).toString("base64");
export type SesHali = { id: string; status: "bekliyor" | "yayinda" | "arsiv"; voice: string; created_at: string };
/** Bir sözün bütün kayıtları, yeniden eskiye. */
export async function sesGecmisi(key: string): Promise<Result<SesHali[]>> { if (!(await admin())) return NO; if (!anahtarS.safeParse(key).success) return err("Ses bulunamadı."); const { data, error } = await (await db()).from("game_assets").select("id,status,voice,created_at").eq("kind", "ses").eq("key", key).order("created_at", { ascending: false }).limit(40); return error ? err(trError(error)) : { ok: true, data: data as SesHali[] }; }
/** Bir sözü yazıldığı gibi okutur ve dinlenecek seçenekleri döndürür (24 kHz ham ses). Seçilen `sesYayinla` ile kaydedilir. */
export async function sesOkut(x: { key: string; metin: string; tarz: keyof typeof TARZ }): Promise<Result<string[]>> {
  const v = await admin(); if (!v) return NO; const p = z.object({ key: anahtarS, metin: z.string().trim().min(1, "Okunacak metni yazın.").max(300, "Metin en çok 300 harf olabilir."), tarz: z.enum(Object.keys(TARZ) as [keyof typeof TARZ]) }).safeParse(x); if (!p.success) return err(p.error.issues[0].message); if (p.data.key.startsWith("efekt-")) return err("Bu bir ses efekti. Kendi kaydınızı ya da dosyanızı ekleyin.");
  const [ayar, h] = await Promise.all([sesAyari(), harcanan()]), P = SESLENDIRME[ayar.saglayici], key = await sesAnahtari(ayar.saglayici); if (!key) return err("Seslendirme için önce API anahtarını kaydedin."); const m = p.data.metin.replace(/[<>]/g, ""), kac = m.length > 120 ? 1 : 3;
  if (ayar.saglayici === "gemini" && h.usd + P.fiyat(ayar.model, m.length) * (kac + 1) > ayar.butce / h.kur) return err("Oyunlar için ayırdığınız bütçe doldu. Sınırı seslendirme ayarlarından yükseltebilirsiniz.");
  const dil: Dil = ingilizceMi(SOZ.get(p.data.key)!) ? "en" : "tr"; let usd = 0; const oku = async (metin: string) => { const o = await P.oku({ key, model: ayar.model, ses: ayar.ses, tarz: [ayar.tarz, TARZ[p.data.tarz]].filter(Boolean).join(", "), metin, dil }); usd += o.usd; return o.pcm; };
  try {
    const kapat = await sesKaydi(v.profile.id, ayar.saglayici, ayar.model); let l: Int16Array[] = [], son = "";
    try {
      // Gemini'de üç okuma tek istekte alınır; baştaki cümle hem dili belli eder hem de atılır.
      if (ayar.saglayici === "gemini" && kac > 1) { const s = [dil === "en" ? "Let's say it together." : "Haydi söyleyelim.", ...Array<string>(kac).fill(/[.!?…]$/.test(m) ? m : `${m}.`)]; const hepsi = await oku(s.join(" <long pause> ")); l = (sessizliktenBol(hepsi, s.length) ?? sozlereBol(hepsi, s.map(okumaSuresi))).slice(1).filter((q) => q !== null); if (!l.length) l = [await oku(m)]; }
      else l = await Promise.all(Array.from({ length: ayar.saglayici === "gemini" ? 1 : kac }, () => oku(m)));
    } catch (e) { son = hata(e); }
    l = l.map(duzelt).filter((q) => q.length > HZ * 0.15); await kapat(usd, l.length ? "ok" : "error", son); return l.length ? { ok: true, data: l.map(b64) } : err(son || "Okuma anlaşılamadı. Yeniden deneyin.");
  } catch (e) { return err(hata(e)); }
}
/** Seçilen ya da kaydedilen sesi yayına alır; önceki hâli arşivde kalır. `kimden`: kırpılan kaydın numarası. */
export async function sesYayinla(x: { key: string; pcm: string; tur: "okuma" | "elle" | "kirpma"; kimden?: string; metin?: string }): Promise<Result> {
  if (!(await admin())) return NO; const p = z.object({ key: anahtarS, pcm: z.string().max(2_800_000, "Kayıt en çok 20 saniye olabilir.").regex(/^[A-Za-z0-9+/]+={0,2}$/), tur: z.enum(["okuma", "elle", "kirpma"]), kimden: z.uuid().optional(), metin: z.string().trim().max(300).optional() }).safeParse(x); if (!p.success) return err(p.error.issues[0].message);
  const d = p.data, b = Buffer.from(d.pcm, "base64"), ham = new Int16Array(b.length >> 1); for (let i = 0; i < ham.length; i++) ham[i] = b.readInt16LE(i * 2); if (ham.length > HZ * 20) return err("Kayıt en çok 20 saniye olabilir."); const pcm = duzelt(ham); if (pcm.length < HZ * 0.15) return err("Kayıtta ses duyulmuyor.");
  const s = await db(), ayar = await sesAyari(); let kim = { provider: ELLE, model: "", voice: ELLE };
  if (d.tur === "okuma") kim = { provider: ayar.saglayici, model: ayar.model, voice: ayar.ses }; else if (d.tur === "kirpma") { const { data } = await s.from("game_assets").select("provider,model,voice").eq("id", d.kimden ?? "").eq("key", d.key).maybeSingle(); if (!data) return err("Kırpılan kayıt bulunamadı."); kim = data; }
  const m = mp3(pcm), id = await kaydet({ kind: "ses", key: d.key, title: SOZ.get(d.key)!, bytes: m.bytes, ms: m.ms, ...kim }); if (!id) return err("Ses kaydedilemedi. Yeniden deneyin.");
  // Yazılan okunuş saklanır; ileride toplu seslendirmede de böyle okunur.
  if (d.tur === "okuma" && d.metin) { const o = await okunusAyari(), oz = okunacak(SOZ.get(d.key)!, o.sozcuk); if (d.metin !== (o.soz[d.key] ?? oz)) { const soz = { ...o.soz }; if (d.metin === oz) delete soz[d.key]; else soz[d.key] = d.metin; await okunusYaz({ ...o, soz }); } }
  const r = await varlikYayinla("ses", [id]); return r.ok ? ok : r;
}
const okunusYaz = async (value: Okunuslar): Promise<Result> => { const { error } = await (await db()).from("system_settings").upsert({ key: "oyun_okunus", value, is_public: false }, { onConflict: "key" }); return error ? err(trError(error)) : ok; };
/** Okunuş sözlüğüne sözcük ekler; okunuş boşsa sözcüğü çıkarır. */
export async function okunusKaydet(x: { sozcuk: string; okunus: string }): Promise<Result> {
  if (!(await admin())) return NO; const p = z.object({ sozcuk: z.string().trim().regex(/^\p{L}{2,40}$/u, "Tek bir sözcük yazın."), okunus: z.string().trim().max(60).regex(/^[\p{L}' -]*$/u, "Okunuşta yalnızca harf kullanın.") }).safeParse(x); if (!p.success) return err(p.error.issues[0].message);
  const o = await okunusAyari(), k = p.data.sozcuk.toLocaleLowerCase("tr"), sozcuk = { ...o.sozcuk }; if (p.data.okunus) sozcuk[k] = p.data.okunus.toLocaleLowerCase("tr"); else delete sozcuk[k]; if (Object.keys(sozcuk).length > 200) return err("Sözlükte en çok 200 sözcük olabilir."); return okunusYaz({ ...o, sozcuk });
}
export async function varlikYayinla(kind: "cizim" | "ses" | "sarki", ids: string[]): Promise<Result<number>> { if (!(await admin())) return NO; const p = z.object({ kind: z.enum(["cizim", "ses", "sarki"]), ids: z.array(z.uuid()).max(300) }).safeParse({ kind, ids }); if (!p.success) return err("Geçersiz seçim."); const { data, error } = await (await db()).rpc("game_assets_publish", { p_ids: p.data.ids, p_kind: p.data.kind }); return error ? err(trError(error)) : { ok: true, data: Number(data) }; }
/** Yayından kaldırılan çizimin yerini elle çizilmiş yedeği, sesin yerini cihazın sesi alır. Dosya silinmez. */
export async function varlikKaldir(ids: string[]): Promise<Result> { if (!(await admin())) return NO; const p = z.array(z.uuid()).min(1).max(300).safeParse(ids); if (!p.success) return err("Geçersiz seçim."); const { error } = await (await db()).from("game_assets").update({ status: "arsiv" }).in("id", p.data); return error ? err(trError(error)) : ok; }
/** Seçilen çizimlerin kenarındaki renk izini siler; sonuç onay bekleyen yeni kayıt olur. Yapay zekâ kullanmaz. */
export async function cizimTemizle(ids: string[]): Promise<Result<number>> {
  if (!(await admin())) return NO; const p = z.array(z.uuid()).min(1).max(60).safeParse(ids); if (!p.success) return err("En çok 60 çizim seçin."); const s = await db(), { data, error } = await s.from("game_assets").select("id,key,title,path,provider,model,status").eq("kind", "cizim").in("id", p.data); if (error) return err(trError(error)); let n = 0;
  for (let i = 0; i < data.length; i += 5) await Promise.all(data.slice(i, i + 5).map(async (v) => { const d = (await s.storage.from(KOVA).download(v.path)).data, b = d && (await kenarSil(new Uint8Array(await d.arrayBuffer()))); if (!b || !(await kaydet({ kind: "cizim", key: v.key, title: v.title, bytes: b, provider: v.provider, model: v.model }))) return; n++; if (v.status === "bekliyor") await s.from("game_assets").update({ status: "arsiv" }).eq("id", v.id); }));
  return n ? { ok: true, data: n } : err("Seçilenlerde temizlenecek kenar bulunamadı.");
}
export async function cizimTahmini(anahtarlar: string[] | null): Promise<Result<{ adet: number; tl: number }>> { if (!(await admin())) return NO; const [ip, set, v] = await Promise.all([imageProvider(), getSettings(), varliklar("cizim")]), varlar = new Set(v.map((c) => c.key)), n = eksikIsler(new Set(anahtarlar ?? CIZIMLER.map((c) => c.key).filter((k) => !varlar.has(k)))).length; return { ok: true, data: { adet: n, tl: n * (ip?.price ?? 0) * set.ai_limitler.kur } }; }
