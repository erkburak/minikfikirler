"use server";
import { okulGunu } from "@/lib/plans";
import { today, type Result } from "@/lib/utils";
import { activeViewer } from "../auth";
import { planOlustur } from "./plan";

/** Temayı öğretmenin kendi haftalık planına dönüştürür; plan sonradan serbestçe düzenlenir. */
export async function temaHaftasi(input: { slug: string; yas?: string }): Promise<Result<{ id: string }>> {
  const v = await activeViewer(); if (!v) return { ok: false, error: "Oturumunuz kapanmış. Tekrar giriş yapın." };
  return planOlustur({ tur: "haftalik", tema: input.slug, yas: input.yas ?? v.profile.default_age_group ?? undefined, tarih: okulGunu(today()) });
}
