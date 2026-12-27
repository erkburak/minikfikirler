export const LAB_BASE = "/kavram-ve-dikkat";
export const gameHref = (g: { module: string; cat_slug: string; slug: string }) => (g.module === "laboratuvar" ? `${LAB_BASE}/${g.cat_slug}/${g.slug}` : `/oyunlar/${g.slug}`);
export const gameAdmin = (g: { module: string; id: string }) => `/yonetim/${g.module === "laboratuvar" ? "laboratuvar" : "oyunlar"}/${g.id}`;
