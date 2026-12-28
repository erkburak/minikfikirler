"use server";
import { z } from "zod";
import type { Result } from "@/lib/utils";
import { activeViewer } from "../auth";
import { getThemes } from "../contents";
import { rateLimit } from "../system";
import { haftaPlani, temaIcerikleri, temaOyunlari } from "../tema";
import { createPlanFrom } from "./work";

/** Temayı öğretmenin kendi haftalık planına dönüştürür; plan sonradan serbestçe düzenlenir. */
export async function temaHaftasi(input: { slug: string; yas?: string }): Promise<Result<{ id: string }>> {
  const v = await activeViewer(); if (!v) return { ok: false, error: "Oturumunuz kapanmış. Tekrar giriş yapın." };
  const p = z.object({ slug: z.string().max(100), yas: z.enum(["36-48", "48-60", "60-72"]).optional() }).safeParse(input), t = p.success ? (await getThemes()).find((x) => x.slug === p.data.slug && x.is_published) : null; if (!p.success || !t) return { ok: false, error: "Tema bulunamadı." };
  if (!(await rateLimit(`temaplan:${v.profile.id}`, 20, 3600))) return { ok: false, error: "Kısa sürede çok sayıda plan oluşturdunuz. Biraz sonra tekrar deneyin." };
  const yas = p.data.yas ?? v.profile.default_age_group ?? undefined, [{ body, resimli }, oyunlar] = await Promise.all([temaIcerikleri(t, yas), temaOyunlari(t)]);
  return createPlanFrom({ type: "haftalik", title: `${t.name} haftası`, age: yas, data: haftaPlani(t, body?.alanlar ?? [], resimli, oyunlar) });
}
