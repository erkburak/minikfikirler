import "server-only";
import { db } from "./supabase";

/** Öğretmenin açıp yazdırdığı PDF. `title` çalışmanın türüdür; öğretmenin yazdığı başlık verilmez, içinde çocuk adı geçebilir. */
export async function pdfIzi(title: string) {
  const { error } = await (await db()).rpc("record_usage", { p_kind: "pdf", p_title: title.slice(0, 160) }); if (error) console.error("[hareket]", error.message);
}
