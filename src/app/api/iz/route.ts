import { createHash } from "node:crypto";
import { z } from "zod";
import { IZLER } from "@/lib/iz";
import { getViewer } from "@/server/auth";
import { db, service } from "@/server/supabase";
import { clientIp, rateLimit } from "@/server/system";

const sema = z.object({ t: z.enum(IZLER), r: z.string().regex(/^[a-z0-9-]{0,120}$/).catch(""), y: z.string().max(200).catch("") });
const ZIYARETCI = new Set<string>(["ziyaret", "devam", "oyun", "uyelik", "whatsapp"]), ROBOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit/i;
/** Öğretmenin hareketi kendi oturumuyla yazılır; ziyaretçide yalnızca günün sayısı artar. Yanıt her durumda boştur. */
export async function POST(req: Request) {
  const tamam = new Response(null, { status: 204 }), site = req.headers.get("sec-fetch-site"); if (site && site !== "same-origin") return tamam;
  const p = sema.safeParse(await req.json().catch(() => null)); if (!p.success) return tamam; const { t, r, y } = p.data, v = await getViewer();
  if (v) { if (v.profile.role !== "teacher" || t === "ziyaret" || t === "devam") return tamam; const { error } = await (await db()).rpc("record_usage", { p_kind: t, p_ref: r, p_path: y }); if (error) console.error("[hareket]", error.message); return tamam; }
  const s = service(); if (!s || !ZIYARETCI.has(t) || ROBOT.test(req.headers.get("user-agent") ?? "bot")) return tamam;
  const kim = createHash("sha256").update(`${await clientIp()}|${process.env.APP_ENCRYPTION_KEY ?? ""}`).digest("hex").slice(0, 20); if (!(await rateLimit(`iz:${kim}`, 60, 3600))) return tamam;
  const { error } = await s.rpc("count_visitor", { p_kind: t }); if (error) console.error("[ziyaret]", error.message); return tamam;
}
