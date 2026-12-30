import type { ReactNode } from "react";
import { cx } from "@/lib/utils";

/** Minik'in hâlleri ve ölçüleri: public/minik (scripts/minik-resim.mjs yazar) */
export const MINIK = { selam: [365, 420], anlat: [349, 420], sevin: [420, 413], dusun: [274, 420], kitap: [327, 420], boya: [420, 380], makas: [337, 420], buyutec: [315, 420], goster: [366, 420], alkis: [268, 420], kis: [308, 420], uyku: [359, 420], evrak: [310, 420], plan: [349, 420], kutla: [289, 420], uzgun: [420, 417] } as const;
export type MinikHali = keyof typeof MINIK;
/** Kışın selam veren Minik bere ve atkı takar. ay: 1–12 */
export const mevsimlik = (ay: number): MinikHali => (ay === 12 || ay < 3 ? "kis" : "selam");
/** Maskotumuz. Süs olduğu yerde alt yazısı boş kalır; söylediği söz her zaman metin olarak ayrıca yazılır. */
export function Minik({ d, className, hemen, alt = "" }: { d: MinikHali; className?: string; hemen?: boolean; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/minik/${d}.webp`} alt={alt} width={MINIK[d][0]} height={MINIK[d][1]} loading={hemen ? "eager" : "lazy"} decoding="async" draggable={false} className={cx("w-auto shrink-0 object-contain select-none", className)} />;
}
/** Minik'in konuşma balonu. Ucu soldaki Minik'i gösterir; `asagi` verilirse alttakini. */
export const Balon = ({ children, className, asagi }: { children: ReactNode; className?: string; asagi?: boolean }) => <div className={cx("relative rounded-3xl border border-line bg-card px-5 py-4 shadow-paper before:absolute before:h-4 before:w-4 before:rotate-45 before:border-line before:bg-card", asagi ? "before:-bottom-2 before:left-1/2 before:-translate-x-1/2 before:border-r before:border-b" : "before:top-1/2 before:-left-2 before:-translate-y-1/2 before:border-b before:border-l", className)}>{children}</div>;
