import "server-only";
import { cache } from "react";
import { evrakBul, BOS_BILGI, type Bilgi, type Evrak, type EvrakVeri } from "@/content/evrak";
import { kurEvrak, type Mufredat } from "@/content/evrak/kur";
import { egitimYili } from "@/lib/egitim-yili";
import { today } from "@/lib/utils";
import type { Viewer } from "./auth";
import { activeVersion, getOutcomes, getTopItems, versionLabel } from "./maarif";
import { db, must } from "./supabase";

/** Öğretmenin bir kez yazdığı sınıf bilgisi. Henüz yazmadıysa profilinden bilinenlerle başlar. */
export const sinifBilgisi = cache(async (v: Viewer): Promise<{ bilgi: Bilgi; kayitli: boolean }> => {
  const r = must(await (await db()).from("teacher_class_info").select("data").eq("user_id", v.profile.id).maybeSingle()) as { data: Partial<Bilgi> } | null, yil = egitimYili(today());
  // Geçen yıldan kalan "2025-2026" yeni evraklara taşınmaz.
  if (r) { const b = { ...BOS_BILGI, ...r.data }; return { bilgi: { ...b, yil: b.yil >= yil ? b.yil : yil }, kayitli: true }; }
  return { bilgi: { ...BOS_BILGI, yil, okul: v.profile.school_name, ogretmen: v.profile.full_name, yas: v.profile.default_age_group ?? "" }, kayitli: false };
});
const satir = (x: { code: string; title: string }) => `${x.code}. ${x.title}`;
/** Etkin programın doğrulanmış kayıtları, evrak satırı olarak. Program yüklü değilse null; hiçbir satır uydurulmaz. */
export const mufredatGetir = cache(async (yas: string): Promise<Mufredat | null> => {
  const s = await activeVersion(); if (!s) return null;
  const [{ domains, outcomes }, items] = await Promise.all([getOutcomes(s.id, yas || undefined), getTopItems(s.id)]), grup = (k: string) => items.filter((i) => i.kind === k).map((i) => [i.code, i.name].filter(Boolean).join(". "));
  const kavram = items.filter((i) => i.kind === "kavram"), l: Mufredat["bilesenler"] = [["Eğilimler", grup("egilim")], ["Sosyal-duygusal öğrenme becerileri", grup("sosyal-duygusal")], ["Değerler", grup("deger")], ["Okuryazarlık becerileri", grup("okuryazarlik")], ...[...new Set(kavram.map((i) => i.category))].map((c): [string, string[]] => [`Kavramlar: ${c}`, kavram.filter((i) => i.category === c).map((i) => i.name)])];
  return { surum: versionLabel(s), alanlar: [...new Set(domains.map((d) => d.area))].map((a) => [`${a} Alanı`, outcomes.filter((o) => domains.some((d) => d.id === o.domain_id && d.area === a)).map(satir)] as [string, string[]]), bilesenler: l.filter(([, o]) => o.length), degerler: items.filter((i) => i.kind === "deger").map((i) => i.name) };
});
const MUFREDATLI = ["beceri-gozlem", "aylik-plan-kontrol"];
export const mufredatIster = (e: Evrak) => MUFREDATLI.includes(e.slug) || e.alanlar.some((a) => a.tip === "uzun" && typeof a.oneri === "string");
/** Seçilen evrakın bu öğretmene göre hazırlanmış ilk hâli */
export async function yeniEvrak(v: Viewer, slug: string, cocuk = ""): Promise<{ e: Evrak; veri: EvrakVeri } | null> {
  const e = evrakBul(slug); if (!e || e.eski) return null;
  const { bilgi } = await sinifBilgisi(v), veri = kurEvrak(e, { bilgi, mufredat: MUFREDATLI.includes(slug) ? await mufredatGetir(bilgi.yas) : null, bugun: today() });
  if (cocuk && e.alanlar.some((a) => "k" in a && a.k === "cocuk")) veri.cocuk = cocuk;
  return { e, veri };
}
/** Kontrol çizelgesi: öğretmenin bu yılki planlarında hangi öğrenme çıktısı hangi ayda geçiyor? */
export async function planAylari(yil: string, yas: string): Promise<Record<string, number[]>> {
  const s = await activeVersion(); if (!s) return {}; const [y1, y2] = yil.split("-");
  const plan = must(await (await db()).from("plans").select("plan_date,maarif:data->maarif").gte("plan_date", `${y1}-08-01`).lte("plan_date", `${y2}-07-31`).limit(1000)) as { plan_date: string; maarif: { ciktilar?: string[] } | null }[];
  const { outcomes } = await getOutcomes(s.id, yas || undefined), ad = new Map(outcomes.map((o) => [o.id, satir(o)])), r: Record<string, Set<number>> = {};
  for (const p of plan) for (const id of p.maarif?.ciktilar ?? []) { const k = ad.get(id); if (k) (r[k] ??= new Set()).add(Number(p.plan_date.slice(5, 7))); }
  return Object.fromEntries(Object.entries(r).map(([k, a]) => [k, [...a]]));
}
