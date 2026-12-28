import { useId } from "react";
import { cizimUrl } from "@/games/varlik";
import type { CizimEl, El, ImageEl, Scene, TextEl } from "./types";
import { elementPaths, yaziParcalari, type Draw } from "./draw";
import { cerceveYollari, desenYollari, katmanlar, sekilYolu } from "./sekiller";
import { takvimParcalari } from "./takvim";
import { yaziAilesi } from "./yazilar";

export const cizimAdresi = (e: CizimEl) => cizimUrl(e.key, { golge: e.mode === "golge", cizgi: e.mode === "cizgi", renk: e.renk });
const ODAK = { sol: "xMinYMid", sag: "xMaxYMid", ust: "xMidYMin", alt: "xMidYMax" } as const;
function Resim({ e, u }: { e: ImageEl | CizimEl; u?: string }) {
  const id = useId(); if (!u) return <rect width={e.w} height={e.h} fill="#EEE8DF" rx={6} />;
  const im = <image href={u} width={e.w} height={e.h} preserveAspectRatio={`${e.odak ? ODAK[e.odak] : "xMidYMid"} ${(e.doldur || e.maske) && !e.sigsin ? "slice" : "meet"}`} transform={e.flip ? `translate(${e.w} 0) scale(-1 1)` : undefined} />;
  return e.maske ? <><clipPath id={id}><path d={sekilYolu(e.maske, e.w, e.h)} /></clipPath><g clipPath={`url(#${id})`}>{im}</g></> : im;
}
function Yazi({ e }: { e: TextEl }) {
  const l = yaziParcalari(e), renk = e.color ?? "#2F2E41", kat = (o: React.SVGProps<SVGTextElement>, k: string, dx = 0, dy = 0) => l.map((q, i) => <text key={k + i} x={q.r ? q.dx : q.x + dx} y={q.r ? 0 : q.y + dy} transform={q.r ? `translate(${q.x + dx} ${q.y + dy}) rotate(${q.r})` : undefined} {...o}>{q.s}</text>);
  return <g fontSize={e.size} fontFamily={yaziAilesi(e.font)} fontWeight={!e.font && e.bold ? 800 : 400} strokeLinejoin="round" style={{ whiteSpace: "pre" }}>
    {e.golge && kat({ fill: e.golge }, "g", e.size * 0.05, e.size * 0.055)}{e.kontur && kat({ fill: e.kontur, stroke: e.kontur, strokeWidth: e.size * 0.2 }, "k")}
    {e.nokta ? kat({ fill: "none", stroke: renk, strokeWidth: e.size * 0.028, strokeDasharray: `${e.size * 0.03} ${e.size * 0.06}` }, "n") : kat({ fill: renk }, "d")}</g>;
}
const Yollar = ({ l }: { l: Draw[] }) => l.map((p, i) => <path key={i} d={p.d} fill={p.fill ?? "none"} stroke={p.stroke} strokeWidth={p.stroke ? p.sw : undefined} strokeDasharray={p.dash ? `${p.dash} ${p.dash}` : undefined} strokeLinecap="round" strokeLinejoin="round" opacity={p.op} transform={p.sx === 1 && p.sy === 1 && !p.dx && !p.dy ? undefined : `translate(${p.dx ?? 0} ${p.dy ?? 0}) scale(${p.sx} ${p.sy})`} />);
export function ElView({ e, imageUrl }: { e: El; imageUrl?: (path: string) => string | undefined }) {
  return <g transform={`translate(${e.x} ${e.y})` + (e.rot ? ` rotate(${e.rot} ${e.w / 2} ${e.h / 2})` : "")} opacity={e.op}>
    {e.t === "text" ? <Yazi e={e} /> : e.t === "image" ? <Resim e={e} u={imageUrl?.(e.path)} /> : e.t === "cizim" ? <Resim e={e} u={cizimAdresi(e)} /> : e.t === "takvim" ? takvimParcalari(e).map((q) => <ElView key={q.id} e={q} />) : e.t === "art" && e.kes !== undefined ? <svg width={e.w} height={e.h} overflow="hidden"><Yollar l={elementPaths(e)} /></svg> : <Yollar l={elementPaths(e)} />}</g>;
}
/** Sayfanın zemini: renk, desen, arka plan resmi ve çerçeve. */
export function Zemin({ scene, page, imageUrl }: { scene: Scene; page: number; imageUrl?: (p: string) => string | undefined }) {
  const p = scene.pages[page], [alt] = katmanlar(p);
  return <><rect width={scene.w} height={scene.h} fill={p.bg ?? "#fff"} /><Yollar l={desenYollari(p, scene.w, scene.h)} />{alt.map((e) => <ElView key={e.id} e={e} imageUrl={imageUrl} />)}<Yollar l={cerceveYollari(p, scene.w, scene.h)} /></>;
}

/** Tek sayfanın ekran görüntüsü. PDF ile aynı veriyi çizer. */
export function SceneView({ scene, page = 0, className, title, imageUrl }: { scene: Scene; page?: number; className?: string; title?: string; imageUrl?: (p: string) => string | undefined }) {
  const p = scene.pages[page];
  if (!p) return null;
  return (
    <svg viewBox={`0 0 ${scene.w} ${scene.h}`} className={className} role="img" aria-label={title ?? "Sayfa ön izlemesi"} fontFamily="var(--font-nunito), Nunito, sans-serif">
      <Zemin scene={scene} page={page} imageUrl={imageUrl} />{katmanlar(p)[1].map((e) => <ElView key={e.id} e={e} imageUrl={imageUrl} />)}
    </svg>
  );
}
