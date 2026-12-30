"use server";
import { z } from "zod";
import { KIT_TURU } from "@/content/minik-atolye";
import type { Result } from "@/lib/utils";
import { getViewer } from "../auth";
import { db, trError } from "../supabase";

/** Minik Atölye setlerini yayına alır ya da yayından kaldırır. Rol denetimi veritabanında (RLS) tekrarlanır; her değişiklik işlem kaydına düşer. */
export async function kitYayini(ids: string[], ac: boolean): Promise<Result<{ n: number }>> {
  const v = await getViewer(); if (v?.profile.role !== "admin") return { ok: false, error: "Bu işlem için yetkiniz yok." };
  const p = z.object({ ids: z.array(z.uuid()).min(1).max(60), ac: z.boolean() }).safeParse({ ids, ac }); if (!p.success) return { ok: false, error: "Geçersiz istek." };
  const { data, error } = await (await db()).from("contents").update({ status: p.data.ac ? "yayinda" : "yayina-hazir" }).in("id", p.data.ids).eq("material_type", KIT_TURU).neq("status", p.data.ac ? "yayinda" : "yayina-hazir").select("id");
  if (error) return { ok: false, error: trError(error) }; return { ok: true, data: { n: data.length } };
}
