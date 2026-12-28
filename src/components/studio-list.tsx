/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ACT_CATEGORIES, ACT_STATUS, imageKey, visualUrl } from "@/lib/activity";
import type { Quality } from "@/lib/activity-check";
import { AGES, fmtDate } from "@/lib/utils";
import { Badge } from "./ui";

export type Row = { id: string; title: string; age_group: string; skill_area: string; category: string; origin: string; quality: Quality; quality_score: number; has_printable: boolean; status: string; content_id: string | null; submitted_at: string | null; review_note: string; created_at: string; updated_at: string; images?: Record<string, string> | null; cover_subject?: string | null };
const thumb = (r: Row) => r.images?.[imageKey(r.cover_subject ?? "")] ?? Object.values(r.images ?? {})[0];
const TONE: Record<string, "gray" | "nar" | "deniz" | "yaprak" | "gunes" | "lila"> = { taslak: "gray", "kontrol-gecti": "lila", incelemede: "deniz", duzeltme: "gunes", onaylandi: "yaprak", yayinda: "yaprak", reddedildi: "nar", arsiv: "gray" };
export const StatusBadge = ({ s }: { s: string }) => <Badge tone={TONE[s] ?? "gray"}>{ACT_STATUS[s] ?? s}</Badge>;
export function ActivityList({ rows, base, score }: { rows: Row[]; base: string; score?: boolean }) {
  return <ul className="card divide-y divide-line">{rows.map((r) => <li key={r.id}><Link href={`${base}/${r.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 hover:bg-paper">{thumb(r) && <img src={visualUrl(thumb(r)!)} alt="" loading="lazy" className="h-16 w-20 shrink-0 rounded-lg border border-line bg-white object-contain" />}<span className="min-w-0 flex-1 basis-64"><span className="block text-lg font-extrabold">{r.title}</span><span className="block text-sm text-soft">{[AGES[r.age_group], r.skill_area, ACT_CATEGORIES.find((c) => c[0] === r.category)?.[1], r.origin === "ai" ? "yapay zekâ destekli" : null, r.has_printable ? "PDF materyalli" : null].filter(Boolean).join(" · ")}</span></span>{score && <span className="text-sm font-bold text-soft">{r.quality_score}/100{r.quality?.kritik ? ", kritik sorun" : ""}</span>}<StatusBadge s={r.status} /><span className="w-24 text-right text-sm text-soft">{fmtDate(r.updated_at, { day: "numeric", month: "short" })}</span></Link></li>)}</ul>;
}
