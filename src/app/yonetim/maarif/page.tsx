import Link from "@/components/link";
import { VersionActions, VersionForm } from "@/components/maarif-admin";
import { OfficialCheck } from "@/components/official-check";
import { Badge, Empty, PageHead } from "@/components/ui";
import { KINDS, VERSION_STATUS } from "@/lib/maarif";
import { fmtDate } from "@/lib/utils";
import { requireStaff } from "@/server/auth";
import { getDump, getVersions, versionLabel } from "@/server/maarif";
export const maxDuration = 300;
export default async function Page() {
  const me = await requireStaff(), admin = me.profile.role === "admin", list = await getVersions(), dumps = await Promise.all(list.map((v) => getDump(v.id)));
  return <><PageHead title="Program sürümleri" desc="Millî Eğitim Bakanlığının yayımladığı program, sürüm sürüm saklanır. Aynı anda tek sürüm etkindir.">{list.length > 1 && <Link href="/yonetim/maarif/karsilastir" className="btn btn-2">Sürümleri karşılaştır</Link>}{admin && <VersionForm />}</PageHead>
    {!list.length && <Empty title="Henüz program sürümü yok" desc="Resmî belgenin bilgilerini girerek ilk sürümü ekleyin, sonra verileri CSV veya JSON olarak aktarın." />}
    <div className="space-y-5">{list.map((v, i) => { const d = dumps[i].filter((r) => r.tur !== "yas-grubu"), done = d.filter((r) => r.durum === "dogrulandi").length, label = versionLabel(v); return <article key={v.id} className="card p-5"><div className="flex flex-wrap items-center gap-2"><h2 className="text-xl">{label}</h2><Badge tone={v.status === "aktif" ? "yaprak" : v.status === "taslak" ? "gunes" : "gray"}>{VERSION_STATUS[v.status]}</Badge></div>
      <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2"><div><dt className="font-extrabold">Belge</dt><dd>{v.document_url ? <a className="text-deniz underline" href={v.document_url} target="_blank" rel="noopener noreferrer">{v.document_name}</a> : v.document_name}</dd></div><div><dt className="font-extrabold">Resmî kaynak</dt><dd className="break-all"><a className="text-deniz underline" href={v.source_url} target="_blank" rel="noopener noreferrer">{v.source_url}</a></dd></div><div><dt className="font-extrabold">Yayın / güncelleme</dt><dd>{v.publication_date ? fmtDate(v.publication_date) : "Belirtilmedi"}</dd></div><div><dt className="font-extrabold">Erişim</dt><dd>{fmtDate(v.accessed_at)}</dd></div></dl>
      {v.notes && <p className="mt-3 text-sm text-soft">{v.notes}</p>}
      <p className="mt-4 font-bold">{d.length ? `${d.length} kaydın ${done} tanesi doğrulandı` : "Bu sürümde kayıt yok"}{d.length > done && <> · <Link href={`/yonetim/maarif/dogrulama?surum=${v.id}`} className="text-nar underline">{done ? "Doğrulamaya devam et" : "Doğrulamaya başla"}</Link></>}</p>
      {d.length > 0 && <><div className="mt-2 h-2 overflow-hidden rounded-full bg-line" aria-hidden><div className="h-full bg-yaprak" style={{ width: `${(done / d.length) * 100}%` }} /></div><p className="mt-2 text-sm text-soft">{Object.entries(KINDS).filter(([k]) => k !== "yas-grubu").map(([k, n]) => `${n}: ${d.filter((r) => r.tur === k && !(k === "ogrenme-ciktisi" && r.yas)).length}`).join(", ")}</p></>}
      {admin && v.status !== "arsiv" && d.some((r) => r.durum === "bekliyor") && (v.document_url || v.document_path) && <OfficialCheck id={v.id} url={v.document_url} active={v.status === "aktif"} />}
      <div className="mt-4 flex flex-wrap gap-2"><VersionActions id={v.id} status={v.status} label={label} hasDoc={!!v.document_path} admin={admin} />{admin && <VersionForm id={v.id} init={{ name: v.name, version: v.version, source_url: v.source_url, document_url: v.document_url, document_name: v.document_name, publication_date: v.publication_date ?? "", accessed_at: v.accessed_at, notes: v.notes }} />}</div></article>; })}</div></>;
}
