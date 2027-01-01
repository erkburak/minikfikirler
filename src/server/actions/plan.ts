"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PLAN_NAMES, type AlanKey, type PlanRow } from "@/lib/plans";
import { emptyPlan, readPlan, type PlanData, type PlanItem, type PlanType } from "@/lib/plan-sema";
import { kapakCizimi, kapakSrc } from "@/lib/kapak";
import { addDays, fmtDate, fold, mondayOf, type Result } from "@/lib/utils";
import { hazirOnizleme, kapakResmi, TEMA_SAYFALARI } from "@/scene/tema-seti";
import { activeViewer } from "../auth";
import { getDetails, getContentById, getThemes, listContents, type Card } from "../contents";
import { listGames } from "../games";
import { planBaglari, type PlanRef } from "../maarif";
import { alanKey, aylikKur, ETKINLIK_TURLERI, gunlukKur, haftalikKur, icerikParcasi, kartSatiri, konuKaynagi, malzemeListesi, malzemeMetni, merkezAdi, merkezKur, merkezSatiri, oyunSatiri, paketSatiri, satirMalzemesi, sayfaSatiri, temaKaynagi, type Kaynak } from "../plan-uret";
import { db, must, trError } from "../supabase";
import { rateLimit } from "../system";
import { temaOyunlari } from "../tema";
import { temaPlani } from "@/content/tema-plan";

const NO = { ok: false as const, error: "Oturumunuz kapanmış. Tekrar giriş yapın." }, BAD = { ok: false as const, error: "Bazı bilgiler geçersiz. Kontrol edip tekrar deneyin." }, COK = { ok: false as const, error: "Kısa sürede çok sayıda plan oluşturdunuz. Biraz sonra tekrar deneyin." };
const yasSema = z.enum(["36-48", "48-60", "60-72"]), slugSema = z.string().max(100), konuSema = z.string().trim().max(80).transform((s) => s.replace(/[<>\s]+/g, " ").trim()).transform((s) => s.charAt(0).toLocaleUpperCase("tr") + s.slice(1));
const kaynak = async (tema: string, konu: string, yas: string | undefined, premium: boolean): Promise<Kaynak | null> => { const t = (await getThemes()).find((x) => x.is_published && (tema ? x.slug === tema : fold(x.name) === fold(konu))); return t ? temaKaynagi(t, yas, premium) : konu.length > 1 ? konuKaynagi(konu, yas, premium) : null; };
/** Plandaki etkinliklerin uzman onaylı eşleştirmeleri plana kendiliğinden yazılır. Onaylı eşleştirme yoksa boş kalır. */
async function ciktilar(items: PlanItem[], yas?: string): Promise<PlanRef> { const r = await planBaglari(items.flatMap((x) => x.slug ?? []), items.flatMap((x) => x.oyun ?? []), yas), l = r ? Object.values(r.bag) : [], u = (k: "ciktilar" | "bilesenler", n: number) => [...new Set(l.flatMap((b) => b[k]))].slice(0, n); return r && l.length ? { surum: r.surum, ciktilar: u("ciktilar", 30), bilesenler: u("bilesenler", 300) } : { surum: "", ciktilar: [], bilesenler: [] }; }
async function kaydet(type: PlanType, title: string, plan_date: string, yas: string | null | undefined, data: PlanData[PlanType]): Promise<Result<{ id: string }>> { const { data: r, error } = await (await db()).from("plans").insert({ type, title: title.slice(0, 160), plan_date, age_group: yas ?? null, data }).select("id").single(); if (error) return { ok: false, error: trError(error) }; revalidatePath("/panel/planla", "layout"); return { ok: true, data: r }; }
const haftaninGunu = (d: string) => Math.min(4, Math.round((Date.parse(d) - Date.parse(mondayOf(d))) / 864e5));

/** Konu, yaş ve tarihten dolu plan kurar. Yapay zekâ kullanılmaz: metinler temalardan ve kütüphaneden gelir. */
export async function planOlustur(input: { tur: PlanType; tema?: string; konu?: string; yas?: string; tarih: string }): Promise<Result<{ id: string }>> {
  const v = await activeViewer(); if (!v) return NO;
  const p = z.object({ tur: z.enum(["gunluk", "haftalik", "aylik", "merkez"]), tema: slugSema.default(""), konu: konuSema.default(""), yas: yasSema.optional(), tarih: z.iso.date() }).safeParse(input); if (!p.success) return BAD;
  if (!(await rateLimit(`plan:${v.profile.id}`, 60, 3600))) return COK; const { tur, tema, konu, yas, tarih } = p.data;
  try {
    if (tur === "aylik") { const ay = tarih.slice(0, 8) + "01"; return kaydet(tur, `${fmtDate(ay, { month: "long", year: "numeric" })} planı`, ay, yas, aylikKur(ay, (await getThemes()).filter((t) => t.is_published))); }
    const k = await kaynak(tema, konu, yas, v.premium); if (!k) return { ok: false, error: tema ? "Tema bulunamadı." : "Bir tema seçin ya da konunuzu yazın." };
    if (tur === "merkez") return kaydet(tur, `${k.ad}: öğrenme merkezleri`, tarih, yas, merkezKur(k));
    if (tur === "haftalik") { const d = haftalikKur(k); return kaydet(tur, `${k.ad} haftası`, mondayOf(tarih), yas, { ...d, maarif: await ciktilar(d.gunler.flat(), yas) }); }
    const d = await gunlukKur(k, haftaninGunu(tarih)); return kaydet(tur, `${k.ad}: günlük plan`, tarih, yas, { ...d, maarif: await ciktilar(d.etkinlikler, yas) });
  } catch (e) { return { ok: false, error: trError(e) }; }
}
/** Haftalık planın bir gününü, etkinlikleriyle birlikte ayrıntılı günlük plana dönüştürür. */
export async function gunuPlanla(input: { planId: string; gun: number }): Promise<Result<{ id: string }>> {
  const v = await activeViewer(); if (!v) return NO; const p = z.object({ planId: z.uuid(), gun: z.number().int().min(0).max(4) }).safeParse(input); if (!p.success) return BAD;
  if (!(await rateLimit(`plan:${v.profile.id}`, 60, 3600))) return COK;
  try {
    const row = must(await (await db()).from("plans").select("id,type,title,plan_date,age_group,data").eq("id", p.data.planId).maybeSingle()) as PlanRow | null; if (row?.type !== "haftalik") return { ok: false, error: "Haftalık plan bulunamadı." };
    const h = readPlan("haftalik", row.data), yas = row.age_group ?? undefined, ad = row.title.replace(/\s*haftası$/i, "").trim() || "Plan", k = (await kaynak(h.tema, ad, yas, v.premium)) ?? (await konuKaynagi("Günün konusu", yas, v.premium)), satir = h.gunler[p.data.gun], eksik = satir.flatMap((x) => (x.slug && !k.kartlar.some((c) => c.slug === x.slug) ? [x.slug] : []));
    if (eksik.length) k.kartlar.push(...(must(await (await db()).from("contents").select("id,slug,title,summary,skill_area,origin,material_type").eq("status", "yayinda").in("slug", eksik)) as unknown as Card[]));
    const d = await gunlukKur(k, p.data.gun, satir), tarih = addDays(row.plan_date, p.data.gun); if (!h.tema && h.konu) d.konu = h.konu;
    return kaydet("gunluk", `${ad}: ${fmtDate(tarih, { weekday: "long" })}`, tarih, yas, { ...d, maarif: await ciktilar(d.etkinlikler, yas) });
  } catch (e) { return { ok: false, error: trError(e) }; }
}
export async function bosPlan(input: { tur: PlanType; yas?: string; tarih: string }): Promise<Result<{ id: string }>> {
  if (!(await activeViewer())) return NO; const p = z.object({ tur: z.enum(["gunluk", "haftalik", "aylik", "merkez"]), yas: yasSema.optional(), tarih: z.iso.date() }).safeParse(input); if (!p.success) return BAD; const { tur, yas, tarih } = p.data;
  return kaydet(tur, PLAN_NAMES[tur], tur === "haftalik" ? mondayOf(tarih) : tur === "aylik" ? tarih.slice(0, 8) + "01" : tarih, yas, emptyPlan(tur));
}

export type Secenek = { anahtar: string; item: Omit<PlanItem, "id">; baslik: string; ozet: string; etiket: string; gorsel?: string; art?: string; renk: string; kilit: boolean; /** Ayrıntısı eklenirken okunacak içerik ya da tema etkinliği */ icerik?: string; paket?: string };
/** Plana eklenebilecekler: önce seçili temanınkiler, ardından kütüphanenin kalanı. */
export async function planSecenekleri(input: { tur: "etkinlik" | "sayfa" | "oyun"; tema?: string; alan?: string; q?: string; yas?: string }): Promise<Result<Secenek[]>> {
  const v = await activeViewer(); if (!v) return NO; const p = z.object({ tur: z.enum(["etkinlik", "sayfa", "oyun"]), tema: slugSema.default(""), alan: z.string().max(20).default(""), q: z.string().max(80).default(""), yas: yasSema.optional() }).safeParse(input); if (!p.success) return BAD;
  const { tur, alan, q, yas } = p.data, w = fold(q).split(/[^a-z0-9]+/).filter((x) => x.length > 1), uyar = (...s: string[]) => w.every((x) => fold(s.join(" ")).includes(x));
  try {
    const t = (await getThemes()).find((x) => x.slug === p.data.tema && x.is_published) ?? null;
    if (tur === "sayfa") return { ok: true, data: t ? TEMA_SAYFALARI.filter((s) => uyar(s.ad, s.ne)).map((s) => ({ anahtar: s.k, item: sayfaSatiri(t.slug, s.k), baslik: s.ad, ozet: s.ne, etiket: t.name, renk: t.color, art: t.art, gorsel: hazirOnizleme(t) ? `/temalar/sayfalar/${t.slug}-${s.k}.webp` : undefined, kilit: !v.premium && !s.acik })) : [] };
    if (tur === "oyun") {
      const [once, tahta, lab] = await Promise.all([t ? temaOyunlari(t) : [], listGames({ q, yas }), listGames({ q, yas }, "laboratuvar")]), l = [...once.filter((g) => uyar(g.name, g.summary) && (!yas || g.age_groups.includes(yas))), ...tahta, ...lab];
      return { ok: true, data: [...new Map(l.map((g) => [g.slug, g])).values()].slice(0, 48).map((g) => ({ anahtar: g.slug, item: oyunSatiri(g), baslik: g.name, ozet: g.summary, etiket: g.skill_area ?? "Oyun", art: g.art, renk: g.color, kilit: g.is_premium && !v.premium })) };
    }
    const [k, genel] = await Promise.all([t ? temaKaynagi(t, yas, true) : null, listContents({ q, yas, turler: ETKINLIK_TURLERI, limit: 80 })]), uygun = (a: AlanKey) => !alan || a === alan;
    const paket: Secenek[] = (k?.alanlar ?? []).filter((a) => !["Aile", "Değerlendirme", "Öğrenme merkezleri"].includes(a.alan) && uygun(alanKey(a.alan)) && uyar(a.baslik, a.metin, a.alan)).map((a) => ({ anahtar: `p-${a.alan}`, item: paketSatiri(a), baslik: a.baslik, ozet: a.metin, etiket: a.alan === "Drama" ? "Oyun ve drama" : a.alan, gorsel: kapakResmi(t!) ?? undefined, art: t!.art, renk: t!.color, kilit: false, paket: a.alan }));
    if (k) for (const [m, [e]] of Object.entries(k.plan.merkez)) { const item = merkezSatiri(k.plan, m); if (uygun(item.alan as AlanKey) && uyar(e, merkezAdi(m))) paket.push({ anahtar: `m-${m}`, item, baslik: merkezAdi(m), ozet: e, etiket: "Merkez etkinliği", gorsel: kapakResmi(t!) ?? undefined, art: t!.art, renk: t!.color, kilit: false, paket: `m-${m}` }); }
    const kart = [...new Map([...(k?.kartlar ?? []).filter((c) => uyar(c.title, c.summary, ...c.tags)), ...genel.items].map((c) => [c.id, c])).values()].filter((c) => uygun(alanKey(c.skill_area)));
    return { ok: true, data: [...paket, ...kart.slice(0, 60).map((c) => ({ anahtar: c.id, item: kartSatiri(c), baslik: c.title, ozet: c.summary, etiket: c.skill_area ?? "Etkinlik", gorsel: c.cover_path ? kapakSrc(c.cover_path, 480) : undefined, art: c.origin === "studyo" ? kapakCizimi(c) : (c.cover.art ?? "kitap"), renk: c.cover.color ?? "#FDE9C9", kilit: c.is_premium && !v.premium, icerik: c.id }))] };
  } catch (e) { return { ok: false, error: trError(e) }; }
}
/** Seçilen etkinliğin günlük plana yazılacak ayrıntısı: adımlar, malzemeler, aile katılımı ve değerlendirme */
export async function planParcasi(input: { icerik?: string; paket?: string; tema?: string }): Promise<Result<{ item: Omit<PlanItem, "id">; materyaller: string; aile: string; degerlendirme: string }>> {
  const v = await activeViewer(); if (!v) return NO; const p = z.object({ icerik: z.uuid().optional(), paket: z.string().max(40).optional(), tema: slugSema.optional() }).safeParse(input); if (!p.success) return BAD;
  try {
    if (p.data.icerik) {
      const c = await getContentById(p.data.icerik); if (!c || c.status !== "yayinda") return { ok: false, error: "İçerik bulunamadı." }; const body = (await getDetails(c.id))?.body; if (!body) return { ok: false, error: "Bu etkinlik Premium üyelere açık." };
      const x = icerikParcasi(c, body); return { ok: true, data: { item: x.item, materyaller: malzemeMetni(x.materyaller), aile: x.aile, degerlendirme: x.degerlendirme.join("\n") } };
    }
    const t = (await getThemes()).find((x) => x.slug === p.data.tema && x.is_published), k = t && (await temaKaynagi(t, undefined, v.premium)), m = p.data.paket?.replace(/^m-/, "") ?? "", a = k?.alanlar.find((x) => x.alan === p.data.paket), item = !k ? null : a ? paketSatiri(a) : p.data.paket?.startsWith("m-") && Object.hasOwn(k.plan.merkez, m) ? merkezSatiri(k.plan, m) : null; if (!k || !item) return { ok: false, error: "Etkinlik bulunamadı." };
    return { ok: true, data: { item, materyaller: malzemeMetni([satirMalzemesi(k.alanlar, k.plan, item.text)]), aile: "", degerlendirme: "" } };
  } catch (e) { return { ok: false, error: trError(e) }; }
}
const farkSatir = z.array(z.object({ slug: slugSema.optional(), oyun: slugSema.optional(), text: z.string().max(200) })).max(160);
type Kume = { ciktilar: string[]; bilesenler: string[] };
export type PlanFarki = { malzeme: { ekle: string[]; cikar: string[] }; cikti: { surum: string; ekle: Kume; cikar: Kume } | null };
/** Plana etkinlik girip çıkınca malzeme listesinin ve uzman onaylı öğrenme çıktılarının ne kadar değişeceği. Öğretmenin elle yazdıklarına dokunulmaz. */
export async function planFarki(input: { tema?: string; yas?: string; once: { slug?: string; oyun?: string; text: string }[]; sonra: { slug?: string; oyun?: string; text: string }[] }): Promise<Result<PlanFarki>> {
  const v = await activeViewer(); if (!v) return NO; const p = z.object({ tema: slugSema.default(""), yas: yasSema.optional(), once: farkSatir, sonra: farkSatir }).safeParse(input); if (!p.success) return BAD; const { tema, yas, once, sonra } = p.data;
  try {
    const hepsi = [...once, ...sonra], slugs = [...new Set(hepsi.flatMap((x) => x.slug ?? []))], oyunlar = [...new Set(hepsi.flatMap((x) => x.oyun ?? []))], s = await db(), t = tema ? (await getThemes()).find((x) => x.slug === tema && x.is_published) : null;
    const [r, icerik, alanlar] = await Promise.all([planBaglari(slugs, oyunlar, yas), slugs.length ? s.from("contents").select("id,slug").eq("status", "yayinda").in("slug", slugs).then((x) => must(x) as { id: string; slug: string }[]) : [], t ? temaKaynagi(t, undefined, v.premium).then((k) => k.alanlar) : []]);
    const mal = new Map(await Promise.all(icerik.map(async (c) => [c.slug, (await getDetails(c.id))?.body?.materyal ?? []] as const))), topla = (l: typeof once) => malzemeListesi(l.flatMap((x) => (x.slug ? mal.get(x.slug) ?? [] : t ? [satirMalzemesi(alanlar, temaPlani(t), x.text)] : [])));
    const kume = (l: typeof once, k: keyof Kume) => new Set(l.flatMap((x) => (r?.bag[x.slug ?? x.oyun ?? ""]?.[k] ?? []))), fark = (k: keyof Kume) => { const a = kume(once, k), b = kume(sonra, k); return { ekle: [...b].filter((x) => !a.has(x)), cikar: [...a].filter((x) => !b.has(x)) }; }, c = fark("ciktilar"), b = fark("bilesenler"), m1 = topla(once), m2 = topla(sonra);
    return { ok: true, data: { malzeme: { ekle: m2.filter((x) => !m1.includes(x)), cikar: m1.filter((x) => !m2.includes(x)) }, cikti: r ? { surum: r.surum, ekle: { ciktilar: c.ekle, bilesenler: b.ekle }, cikar: { ciktilar: c.cikar, bilesenler: b.cikar } } : null } };
  } catch (e) { return { ok: false, error: trError(e) }; }
}
