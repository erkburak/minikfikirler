import type { El, Scene } from "./types";
import { elementPaths, textLines } from "./draw";

export function ElView({ e, imageUrl }: { e: El; imageUrl?: (path: string) => string | undefined }) {
  const tr = `translate(${e.x} ${e.y})` + (e.rot ? ` rotate(${e.rot} ${e.w / 2} ${e.h / 2})` : "");
  if (e.t === "text")
    return (
      <g transform={tr}>
        {textLines(e).map((l, i) => (
          <text key={i} x={l.x} y={l.y} fontSize={e.size} fontWeight={e.bold ? 800 : 400} fill={e.color ?? "#2F2E41"} style={{ whiteSpace: "pre" }}>{l.s}</text>
        ))}
      </g>
    );
  if (e.t === "image") {
    const u = imageUrl?.(e.path);
    return (
      <g transform={tr}>
        {u ? <image href={u} width={e.w} height={e.h} preserveAspectRatio="xMidYMid meet" /> : <rect width={e.w} height={e.h} fill="#EEE8DF" />}
      </g>
    );
  }
  const paths = elementPaths(e).map((p, i) => (
        <path key={i} d={p.d} fill={p.fill ?? "none"} stroke={p.stroke} strokeWidth={p.stroke ? p.sw : undefined} strokeDasharray={p.dash ? `${p.dash} ${p.dash}` : undefined}
          strokeLinecap="round" strokeLinejoin="round" transform={`translate(${p.dx ?? 0} ${p.dy ?? 0}) scale(${p.sx} ${p.sy})`} />
      ));
  return <g transform={tr}>{e.t === "art" && e.kes !== undefined ? <svg width={e.w} height={e.h} overflow="hidden">{paths}</svg> : paths}</g>;
}

/** Tek sayfanın ekran görüntüsü. PDF ile aynı veriyi çizer. */
export function SceneView({ scene, page = 0, className, title, imageUrl }: { scene: Scene; page?: number; className?: string; title?: string; imageUrl?: (p: string) => string | undefined }) {
  const p = scene.pages[page];
  if (!p) return null;
  return (
    <svg viewBox={`0 0 ${scene.w} ${scene.h}`} className={className} role="img" aria-label={title ?? "Sayfa ön izlemesi"} fontFamily="var(--font-nunito), Nunito, sans-serif">
      <rect width={scene.w} height={scene.h} fill={p.bg ?? "#fff"} />
      {p.els.map((e) => <ElView key={e.id} e={e} imageUrl={imageUrl} />)}
    </svg>
  );
}
