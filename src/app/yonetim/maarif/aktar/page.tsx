import Link from "@/components/link";
import { ImportWizard, TemplateButton } from "@/components/maarif-admin";
import { Badge, Empty, PageHead } from "@/components/ui";
import { fmtDate } from "@/lib/utils";
import { requireAdmin } from "@/server/auth";
import { getVersions, peopleNames, versionLabel } from "@/server/maarif";
import { db, must } from "@/server/supabase";
export const maxDuration = 60;
type I = { id: string; curriculum_version_id: string; file_name: string; report: { yeni?: number; degisen?: unknown[]; hatalar?: unknown[] }; status: string; created_by: string | null; created_at: string };
const S: Record<string, string> = { onizleme: "Uygulanmadı", uygulandi: "Aktarıldı", iptal: "İptal edildi" };
export default async function Page({ searchParams }: { searchParams: Promise<{ surum?: string }> }) {
  await requireAdmin(); const [{ surum }, vs, r] = await Promise.all([searchParams, getVersions(), (await db()).from("curriculum_imports").select("id,curriculum_version_id,file_name,report,status,created_by,created_at").order("created_at", { ascending: false }).limit(20)]), hist = must(r) as I[], names = await peopleNames(hist.map((h) => h.created_by)), open = vs.filter((v) => v.status !== "arsiv");
  return <><PageHead title="Veri içe aktarma" desc="Dosya önce denetlenir ve ön izlemesi gösterilir. Siz onaylamadan hiçbir kayıt değişmez."><TemplateButton /></PageHead>
    {open.length ? <ImportWizard first={open.some((v) => v.id === surum) ? surum : undefined} versions={open.map((v) => ({ id: v.id, label: versionLabel(v), status: v.status, pdf: !!v.document_path }))} /> : <Empty title="Önce program sürümü ekleyin" desc="Aktarılan kayıtlar bir sürüme bağlanır."><Link href="/yonetim/maarif" className="btn btn-1">Program sürümleri</Link></Empty>}
    <details className="card mt-6 p-5"><summary className="text-lg font-extrabold">Dosya biçimi</summary><div className="mt-3 space-y-2 text-sm"><p>CSV dosyasının ilk satırı sütun adlarıdır: <code>tur;kod;ad;ust;yas;alan;kategori;aciklama;sayfa</code>. JSON, aynı alanlara sahip kayıtların dizisidir.</p><ul className="list-disc space-y-1 pl-5"><li><b>tur:</b> yas-grubu, alan-becerisi, ogrenme-ciktisi, surec-bileseni, kavram, deger, sosyal-duygusal, egilim, okuryazarlik</li><li><b>ust:</b> çıktıda alan becerisinin kodu, bileşende çıktının kodu, diğerlerinde üst başlığın kodu</li><li><b>yas:</b> 36-48, 48-60 veya 60-72. Bir çıktının yaşa göre ifadesi için aynı kodla, yaş yazılmış ayrı satır ekleyin.</li><li><b>sayfa:</b> bilginin resmî belgedeki sayfası. Doğrulama bu numarayla yapılır.</li></ul></div></details>
    {hist.length > 0 && <section className="mt-8"><h2 className="mb-3 text-xl">Son aktarımlar</h2><ul className="card divide-y divide-line">{hist.map((h) => <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"><span><b>{h.file_name || "Adsız dosya"}</b><span className="block text-sm text-soft">{h.report.yeni ?? 0} yeni, {h.report.degisen?.length ?? 0} değişen, {h.report.hatalar?.length ?? 0} hatalı. {names[h.created_by ?? ""] ?? "Sistem"}, {fmtDate(h.created_at)}</span></span><Badge tone={h.status === "uygulandi" ? "yaprak" : "gray"}>{S[h.status]}</Badge></li>)}</ul></section>}</>;
}
