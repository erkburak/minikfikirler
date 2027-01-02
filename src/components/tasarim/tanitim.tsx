/* eslint-disable @next/next/no-img-element */
import Link from "@/components/link";
import { ArrowRight } from "lucide-react";
import { KILIF_TANITIM, tasarimOrnegi } from "@/content/tasarim-ornek";
import { cx } from "@/lib/utils";

/** Tasarla sayfalarının başındaki hediye kutusu daveti; örnekler ücretsiz kutulardır. */
export function KilifTanitim({ href = "/panel/tasarla?bicim=hediye-kutusu" }: { href?: string }) {
  return <Link href={href} className="card group mb-8 grid items-center gap-6 overflow-hidden bg-deniz-l p-5 transition hover:shadow-lift sm:p-7 md:grid-cols-[1fr_1.1fr]"><span><span className="block text-2xl font-extrabold leading-tight sm:text-3xl">Karne hediye kutusu</span><span className="mt-2 block max-w-md text-soft">Yarıyıl tatili için “Kısa Bir Mola” kutusunu seçin, sınıfınızın adlarını yazın; her çocuğa kendi kutusu hazırlansın. Yazdırın, kesin, içine küçük bir sürpriz koyun.</span><span className="btn btn-1 mt-4">Kutu hazırla<ArrowRight size={18} /></span></span><span aria-hidden className="flex justify-center gap-3 sm:gap-4">{KILIF_TANITIM.map((k, i) => <img key={k} src={tasarimOrnegi(`kilif-${k}`)} alt="" width={246} height={726} decoding="async" className={cx("h-auto w-1/5 min-w-0 max-w-20 rounded shadow-paper transition duration-300 group-hover:rotate-0", ["-rotate-3", "rotate-2", "-rotate-1", "rotate-3"][i])} />)}</span></Link>;
}
