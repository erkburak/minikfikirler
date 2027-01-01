import Link from "./link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cx, siteUrl } from "@/lib/utils";
import { Minik, type MinikHali } from "./minik";

export function PageHead({ title, desc, minik, children }: { title: string; desc?: string; minik?: MinikHali; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-center gap-4 sm:gap-5">{minik && <Minik d={minik} hemen className="h-20 sm:h-28" />}<div className="max-w-2xl"><h1 className="text-3xl">{title}</h1>{desc && <p className="mt-1.5 text-soft">{desc}</p>}</div></div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}
export function Empty({ minik = "dusun", title, desc, children }: { minik?: MinikHali; title: string; desc: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center">
      <Minik d={minik} className="mb-3 h-32" />
      <h2 className="text-xl">{title}</h2><p className="mt-1 max-w-md text-soft">{desc}</p>
      {children && <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}
export function Badge({ tone = "gray", children }: { tone?: "gray" | "nar" | "deniz" | "yaprak" | "gunes" | "lila"; children: ReactNode }) {
  return <span className={cx("badge", { gray: "bg-paper text-soft border border-line", nar: "bg-nar-l text-nar-d", deniz: "bg-deniz-l text-deniz", yaprak: "bg-yaprak-l text-yaprak", gunes: "bg-gunes-l text-[#7a5200]", lila: "bg-lila-l text-lila" }[tone])}>{children}</span>;
}
export const JsonLd = ({ data }: { data: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
export function Crumbs({ items }: { items: [string, string?][] }) {
  return (
    <nav aria-label="Sayfa yolu" className="mb-4 text-sm text-soft">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map(([n, h], i) => <li key={i} className="flex items-center gap-1">{i > 0 && <ChevronRight size={14} aria-hidden />}{h ? <Link href={h} className="hover:text-nar">{n}</Link> : <span aria-current="page" className="text-ink">{n}</span>}</li>)}
      </ol>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([name, h], i) => ({ "@type": "ListItem", position: i + 1, name, ...(h ? { item: siteUrl() + h } : {}) })) }} />
    </nav>
  );
}
