"use server";
import { z } from "zod";
import { BOYAMA_TURU } from "@/content/boyama";
import { KIT_TURU } from "@/content/minik-atolye";
import type { Result } from "@/lib/utils";
import { getViewer } from "../auth";
import { db, trError } from "../supabase";

/** Hazır setleri yayına alır ya da yayından kaldırır. Rol denetimi veritabanında (RLS) tekrarlanır; her değişiklik işlem kaydına düşer. */
async function yayin(tur: string, enCok: number, ids: string[], ac: boolean): Promise<Result<{ n: number }>> {
  const v = await getViewer(); if (v?.profile.role !== "admin") return { ok: false, error: "Bu işlem için yetkiniz yok." };
  const p = z.object({ ids: z.array(z.uuid()).min(1).max(enCok), ac: z.boolean() }).safeParse({ ids, ac }); if (!p.success) return { ok: false, error: "Geçersiz istek." };
  const { data, error } = await (await db()).from("contents").update({ status: p.data.ac ? "yayinda" : "yayina-hazir" }).in("id", p.data.ids).eq("material_type", tur).neq("status", p.data.ac ? "yayinda" : "yayina-hazir").select("id");
  if (error) return { ok: false, error: trError(error) }; return { ok: true, data: { n: data.length } };
}
export async function kitYayini(ids: string[], ac: boolean) { return yayin(KIT_TURU, 60, ids, ac); }
/** Boyama sayfaları çoktur; adres uzunluğu sınırına takılmamak için ekran bunları parça parça yollar. */
export async function boyamaYayini(ids: string[], ac: boolean) { return yayin(BOYAMA_TURU, 50, ids, ac); }
