"use server";
import { z } from "zod";
import type { Bilgi } from "@/content/evrak";
import type { Result } from "@/lib/utils";
import { activeViewer } from "../auth";
import { planAylari, yeniEvrak } from "../evrak";
import { db, trError } from "../supabase";

const NO = { ok: false as const, error: "Oturumunuz kapanmış. Tekrar giriş yapın." }, m = (n: number) => z.string().trim().max(n), ad = z.string().trim().min(1).max(60);
/** Veritabanı alan sırasını değiştirdiği için sıradan bağımsız karşılaştırma */
const duz = (d: object) => JSON.stringify(Object.entries(d).sort(([a], [b]) => (a < b ? -1 : 1)));
const bilgiSema = z.object({ okul: m(160), ilce: m(60), il: m(60), mudur: m(120), ogretmen: m(120), sinif: m(80), yas: z.enum(["", "36-48", "48-60", "60-72"]), yil: z.string().regex(/^(\d{4}-\d{4})?$/), saat: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Okul başlama saatini kontrol edin."), rehber: m(120), zumre: z.array(z.string().trim().min(1).max(120)).max(20, "En fazla 20 zümre öğretmeni yazılabilir."), cocuklar: z.array(ad).max(40, "En fazla 40 çocuk yazılabilir.") });
export async function saveClassInfo(input: Bilgi): Promise<Result<Bilgi>> {
  const v = await activeViewer(); if (!v) return NO;
  const p = bilgiSema.safeParse(input); if (!p.success) return { ok: false, error: /[ıışğçöü]/i.test(p.error.issues[0].message) && !/^(Too|Invalid)/.test(p.error.issues[0].message) ? p.error.issues[0].message : "Bazı bilgiler geçersiz. Kontrol edip tekrar deneyin." };
  const { error } = await (await db()).from("teacher_class_info").upsert({ user_id: v.profile.id, data: p.data }); return error ? { ok: false, error: trError(error) } : { ok: true, data: p.data };
}
export async function createDocument(slug: string, cocuk?: string): Promise<Result<{ id: string }>> {
  const v = await activeViewer(); if (!v) return NO; const c = ad.safeParse(cocuk ?? "").data ?? "", y = typeof slug === "string" ? await yeniEvrak(v, slug, c) : null; if (!y) return { ok: false, error: "Bu evrak bulunamadı." };
  // Daha önce açılıp hiç değiştirilmemiş aynı evrak varsa o kullanılır; merakla açılan her evrak ücretsiz hakkı azaltmaz.
  const s = await db(), row = { title: (c ? `${y.e.ad}: ${c}` : y.e.ad).slice(0, 160), data: y.veri }, { data: once } = await s.from("teacher_documents").select("id,data,created_at,updated_at").eq("template", slug).order("created_at", { ascending: false }).limit(20), bos = once?.find((x) => x.created_at === x.updated_at && (!x.data.cocuk || x.data.cocuk === c));
  if (bos) { if (duz(bos.data) === duz(y.veri)) return { ok: true, data: { id: bos.id } }; const { error } = await s.from("teacher_documents").update(row).eq("id", bos.id); if (!error) return { ok: true, data: { id: bos.id } }; }
  const { data, error } = await s.from("teacher_documents").insert({ template: slug, ...row }).select("id").single(); return error ? { ok: false, error: trError(error) } : { ok: true, data };
}
/** Aylık kontrol çizelgesi için: öğretmenin planlarındaki öğrenme çıktıları ve ayları */
export async function planMonths(yil: string, yas: string): Promise<Result<Record<string, number[]>>> {
  if (!(await activeViewer())) return NO; if (!/^\d{4}-\d{4}$/.test(yil) || !["", "36-48", "48-60", "60-72"].includes(yas)) return { ok: false, error: "Eğitim yılı ya da yaş grubu geçersiz." };
  return { ok: true, data: await planAylari(yil, yas) };
}
