"use server";
import { z } from "zod";
import { db, must, trError } from "../supabase";
import { activeViewer } from "../auth";
import { getContentById, getDetails, getThemes, listContents } from "../contents";
import { AREA_TO_FIELD, DAILY, emptyPlan, readPlan, type DailyKey, type PlanRow } from "@/lib/plans";
import { mondayOf, today, type Result } from "@/lib/utils";

const NO = { ok: false as const, error: "Devam etmek için giriş yapın." }, uuid = z.uuid();

export async function toggleFavorite(id: string, on: boolean): Promise<Result> {
  if (!(await activeViewer())) return NO;
  if (!uuid.safeParse(id).success) return { ok: false, error: "Geçersiz içerik." };
  const t = (await db()).from("favorites");
  const { error } = on ? await t.upsert({ content_id: id }, { onConflict: "user_id,content_id", ignoreDuplicates: true }) : await t.delete().eq("content_id", id);
  return error ? { ok: false, error: trError(error) } : { ok: true, data: undefined };
}
export async function planChoices(): Promise<Result<{ id: string; type: string; title: string; plan_date: string }[]>> {
  if (!(await activeViewer())) return NO;
  const { data, error } = await (await db()).from("plans").select("id,type,title,plan_date").in("type", ["gunluk", "haftalik"]).order("updated_at", { ascending: false }).limit(20);
  return error ? { ok: false, error: trError(error) } : { ok: true, data };
}
/** İçeriği yeni ya da var olan plana ekler. Tema paketi ve plan örnekleri bölüm bölüm aktarılır. */
export async function addToPlan(input: { contentId: string; planId: string | null; day?: number; date?: string }): Promise<Result<{ planId: string }>> {
  const v = await activeViewer(); if (!v) return NO;
  const p = z.object({ contentId: uuid, planId: uuid.nullable(), day: z.number().int().min(0).max(4).optional(), date: z.iso.date().optional() }).safeParse(input);
  if (!p.success) return { ok: false, error: "Geçersiz seçim." };
  try {
    const s = await db(), c = await getContentById(p.data.contentId); if (!c) return { ok: false, error: "İçerik bulunamadı." };
    const body = (await getDetails(c.id))?.body;
    if (!body) return { ok: false, error: "Bu içerik Premium üyelere açık." };
    let row: Pick<PlanRow, "id" | "type" | "data"> | null = p.data.planId ? (must(await s.from("plans").select("id,type,data").eq("id", p.data.planId).maybeSingle()) as PlanRow) : null;
    if (p.data.planId && !row) return { ok: false, error: "Plan bulunamadı." };
    const line = `${c.title}: ${c.summary}`, days = body.alanlar?.filter((a) => /^(Pazartesi|Salı|Çarşamba|Perşembe|Cuma)$/.test(a.alan)) ?? [];
    const weekly = row ? row.type === "haftalik" : days.length > 0;
    let data: unknown;
    if (weekly) {
      const d = row ? readPlan("haftalik", row.data) : emptyPlan("haftalik");
      if (days.length) { days.forEach((a, i) => d.gunler[i].push({ id: crypto.randomUUID(), text: `${a.baslik}: ${a.metin}`.slice(0, 600), slug: c.slug })); d.konu ||= c.title; }
      else d.gunler[p.data.day ?? 0].push({ id: crypto.randomUUID(), text: line.slice(0, 600), slug: c.slug });
      if (d.gunler.some((g) => g.length > 30)) return { ok: false, error: "Bir güne en fazla 30 etkinlik eklenebilir." };
      data = d;
    } else {
      const d = row ? readPlan("gunluk", row.data) : emptyPlan("gunluk");
      const add = (k: DailyKey, t: string) => { d[k] = (d[k] ? d[k] + "\n\n" : "") + t; };
      if (body.alanlar?.length) for (const a of body.alanlar) add(AREA_TO_FIELD[a.alan] ?? "akis", `${a.baslik}: ${a.metin}`);
      else add((c.material_type === "aile" ? "aile" : c.material_type === "drama" || c.material_type === "oyun" ? "oyun" : AREA_TO_FIELD[c.skill_area ?? ""]) ?? "akis", [line, ...(body.adimlar ?? []).map((x, i) => `${i + 1}. ${x}`)].join("\n"));
      if (!body.alanlar?.length) { if (body.materyal?.length) add("materyaller", body.materyal.join(", ")); if (body.aile) add("aile", body.aile); if (body.degerlendirme?.length) add("degerlendirme", body.degerlendirme.join("\n")); }
      if (!row) d.konu = (await getThemes()).find((t) => t.id === c.theme_id)?.name ?? c.title;
      if (DAILY.some(([k]) => d[k].length > 4000)) return { ok: false, error: "Planın bu bölümü doldu. Yeni bir plan oluşturmayı deneyin." };
      data = d;
    }
    if (row) { const { error } = await s.from("plans").update({ data }).eq("id", row.id); if (error) return { ok: false, error: trError(error) }; }
    else {
      const date = p.data.date ?? today();
      const { data: n, error } = await s.from("plans").insert({ type: weekly ? "haftalik" : "gunluk", title: c.title.slice(0, 160), plan_date: weekly ? mondayOf(date) : date, age_group: v.profile.default_age_group ?? c.age_groups[0] ?? null, data }).select("id").single();
      if (error) return { ok: false, error: trError(error) };
      row = { id: n.id, type: "gunluk", data };
    }
    return { ok: true, data: { planId: row.id } };
  } catch (e) { return { ok: false, error: trError(e) }; }
}
export async function searchLibrary(q: string, yas?: string): Promise<Result<{ id: string; slug: string; title: string; summary: string; art: string; color: string; is_premium: boolean }[]>> {
  if (!(await activeViewer())) return NO;
  const { items } = await listContents({ q: String(q).slice(0, 80), yas: yas && /^\d\d-\d\d$/.test(yas) ? yas : undefined, limit: 20 });
  return { ok: true, data: items.map((c) => ({ id: c.id, slug: c.slug, title: c.title, summary: c.summary, art: c.cover.art ?? "kitap", color: c.cover.color ?? "#FDE9C9", is_premium: c.is_premium })) };
}
