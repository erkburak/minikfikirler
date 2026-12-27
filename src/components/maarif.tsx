import Link from "next/link";
import { ITEM_KINDS, KINDS, pdfPage } from "@/lib/maarif";
import type { Approved, Version } from "@/server/maarif";
import { AGES, fmtDate } from "@/lib/utils";

export const outcomeHref = (code: string, yas?: string) => `/panel/maarif/${encodeURIComponent(code.replace(".", "-"))}${yas ? `?yas=${yas}` : ""}`;
export const VersionNote = ({ v, page }: { v: Version; page?: number | null }) => <p className="text-sm text-soft">Kaynak: {v.document_url ? <a className="underline hover:text-nar" href={pdfPage(v.document_url, page)} target="_blank" rel="noopener noreferrer">{v.name}, {v.version}{page ? `, sayfa ${page}` : ""}</a> : `${v.name}, ${v.version}`}. minikfikirler bağımsız bir hizmettir; Bakanlık onayı taşımaz.</p>;
/** Yalnızca onaylı eşleştirme gelir; onaysız olan approvedFor'dan hiç dönmez. */
export function MaarifCard({ a, ages, signedIn, empty }: { a: Approved | null; ages: string[]; signedIn: boolean; empty?: boolean }) {
  if (!a) return empty ? <section className="mt-7 rounded-2xl border border-line p-5"><h2 className="text-xl">Maarif Modeli ile İlişkisi</h2><p className="mt-1.5 text-soft">Bu içerik için uzman onayından geçmiş bir eşleştirme henüz yok. Planınıza uygun öğrenme çıktısını siz seçebilirsiniz.</p></section> : null;
  const domains = [...new Set(a.outcomes.map((o) => `${o.area}: ${o.domain}`))], Row = (t: string, c: React.ReactNode) => <div className="gap-4 py-3 sm:grid sm:grid-cols-[10rem_1fr]" key={t}><dt className="font-extrabold">{t}</dt><dd>{c}</dd></div>;
  return <section className="mt-7 rounded-2xl bg-deniz-l/50 p-5"><h2 className="text-xl">Maarif Modeli ile İlişkisi</h2><dl className="mt-2 divide-y divide-line">
    {ages.length > 0 && Row("Yaş grubu", ages.map((x) => AGES[x] ?? x).join(", "))}{domains.length > 0 && Row("Alan becerisi", domains.join(", "))}
    {a.outcomes.length > 0 && Row("Öğrenme çıktısı", <ul className="space-y-3">{a.outcomes.map((o) => <li key={o.id}>{signedIn ? <Link href={outcomeHref(o.code)} className="font-bold hover:text-nar hover:underline">{o.title}</Link> : <span className="font-bold">{o.title}</span>} <span className="whitespace-nowrap text-sm text-soft">{o.code}</span>{o.components.length > 0 && <><p className="mt-1.5 text-sm font-extrabold text-soft">Süreç bileşenleri</p><ul className="mt-0.5 space-y-0.5 text-sm">{o.components.map((c) => <li key={c.age + c.code}>{c.code}) {c.title}{ages.length !== 1 && <span className="text-soft"> ({AGES[c.age] ?? c.age})</span>}</li>)}</ul></>}</li>)}</ul>)}
    {ITEM_KINDS.map((k) => { const l = a.items.filter((x) => x.kind === k); return l.length ? Row(KINDS[k], l.map((x) => x.name).join(", ")) : null; })}</dl>
    <div className="mt-2 border-t border-line pt-3">{a.reviewedAt && <p className="text-sm">Eşleştirme {fmtDate(a.reviewedAt)} tarihinde uzman tarafından onaylandı.</p>}<VersionNote v={a.version} /></div></section>;
}
