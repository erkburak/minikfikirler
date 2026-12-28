import type { Scene } from "@/scene/types";
/** Ekrandaki sayfayı PNG yapar: çizimler ve yazı tipleri SVG'nin içine gömülür, sonuç tarayıcıda hazırlanır; sunucuya bir şey gitmez. */
const veri = async (u: string) => { const r = await fetch(u); if (!r.ok) throw new Error(String(r.status)); const b = await r.blob(); return new Promise<string>((a, x) => { const f = new FileReader(); f.onload = () => a(f.result as string); f.onerror = () => x(f.error); f.readAsDataURL(b); }); };
function yuzler(adlar: Set<string>): { css: string; url: string }[] {
  const o: { css: string; url: string }[] = [];
  for (const s of document.styleSheets) { let k: CSSRuleList; try { k = s.cssRules; } catch { continue; } for (const r of k) if (r instanceof CSSFontFaceRule) { const ad = r.style.getPropertyValue("font-family").replace(/["']/g, "").trim(), u = /url\(["']?([^"')]+)/.exec(r.style.getPropertyValue("src"))?.[1]; if (u && adlar.has(ad)) o.push({ css: r.cssText, url: new URL(u, s.href ?? location.href).href }); } }
  return o;
}
export async function resimIndir(svg: SVGSVGElement, scene: Scene, ad: string) {
  const c = svg.cloneNode(true) as SVGSVGElement, k = Math.min(3, 2400 / Math.max(scene.w, scene.h)), W = Math.round(scene.w * k), H = Math.round(scene.h * k), ana = getComputedStyle(svg).fontFamily; c.removeAttribute("class"); c.setAttribute("xmlns", "http://www.w3.org/2000/svg"); c.setAttribute("width", String(W)); c.setAttribute("height", String(H)); c.setAttribute("font-family", ana);
  const adlar = new Set([...ana.split(","), ...[...c.querySelectorAll("[font-family]")].map((e) => e.getAttribute("font-family")!)].map((x) => x.replace(/["']/g, "").trim())), resim = [...c.querySelectorAll("image")], tek = new Map<string, Promise<string>>();
  const al = (u: string) => { if (!tek.has(u)) tek.set(u, veri(u)); return tek.get(u)!; };
  await Promise.all(resim.map(async (i) => i.setAttribute("href", await al(i.getAttribute("href")!))));
  const st = document.createElementNS("http://www.w3.org/2000/svg", "style"); st.textContent = (await Promise.all(yuzler(adlar).map(async (y) => y.css.replace(/url\([^)]+\)/, `url(${await al(y.url)})`)))).join("\n"); c.prepend(st);
  const im = new Image(); im.src = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(c)], { type: "image/svg+xml" })); await im.decode();
  const t = document.createElement("canvas"); t.width = W; t.height = H; const x = t.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.drawImage(im, 0, 0, W, H); URL.revokeObjectURL(im.src);
  const b = await new Promise<Blob | null>((a) => t.toBlob(a, "image/png")); if (!b) throw new Error("png"); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `${ad}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
