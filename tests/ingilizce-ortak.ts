import { expect } from "vitest";
import { BOYANAN, HAYVAN, RENK_EN, YIYECEK, type IngRound } from "@/games/ingilizce";
import { HIS, sarkiBul } from "@/games/sarkilar";
import { ART } from "@/scene/art";

const cizim = (a: string) => expect(ART[a], a).toBeTruthy(), tek = (l: unknown[]) => expect(new Set(l).size).toBe(l.length);
/** İngilizce oyunların her turu sonuna kadar oynanabilir ve yalnızca var olan çizimleri kullanır. */
export function ingOynanir(r: IngRound) {
  switch (r.t) {
    case "sarki": expect(sarkiBul(r.sarki), r.sarki).toBeTruthy(); break;
    case "parmak": expect(r.n > 0 && r.n <= r.ust).toBe(true); if (r.is === "kac") { tek(r.opts); expect(r.opts).toContain(r.n); expect(r.opts.length).toBeGreaterThan(1); r.opts.forEach((o) => expect(o > 0 && o <= r.ust).toBe(true)); } break;
    case "yuz": tek(r.hisler); r.hisler.forEach((h) => { cizim(h); expect(HIS[h], h).toBeTruthy(); }); if (r.is === "bul") { expect(r.aranan.length).toBeGreaterThan(0); tek(r.aranan); r.aranan.forEach((a) => expect(r.hisler).toContain(a)); } break;
    case "emir": expect(r.dizi.length).toBeGreaterThan(2); tek(r.dizi.map((x) => x.k)); expect(r.dizi[0].dedi).toBe(true); if (r.kural) { const y = r.dizi.filter((x) => !x.dedi).length; expect(y).toBeGreaterThan(1); expect(y).toBeLessThanOrEqual(r.dizi.length / 2); } else expect(r.dizi.every((x) => x.dedi)).toBe(true); break;
    case "cali": tek(r.hayvanlar); r.hayvanlar.forEach((a) => { cizim(a); expect(HAYVAN[a]).toBeTruthy(); }); tek(r.aranan); expect(r.aranan.length).toBeGreaterThan(0); r.aranan.forEach((a) => expect(r.hayvanlar).toContain(a)); r.yerdegis.forEach(([a, b]) => { expect(a).not.toBe(b); expect(Math.max(a, b)).toBeLessThan(r.hayvanlar.length); }); break;
    case "acikan": cizim(r.kim); tek(r.tepsi); r.tepsi.forEach((a) => { cizim(a); expect(YIYECEK[a]).toBeTruthy(); }); expect(r.tepsi.length).toBeGreaterThan(r.istek.length); r.istek.forEach((x) => { expect(r.tepsi).toContain(x.art); expect(x.n > 0 && x.n < 6).toBe(true); }); break;
    case "boyaci": tek(r.renkler); tek(r.isler.map((x) => x.renk)); r.isler.forEach((x) => { cizim(x.art); expect(BOYANAN[x.art]).toBeTruthy(); expect(r.renkler).toContain(x.renk); }); expect(r.sor).toBeLessThanOrEqual(r.isler.length); break;
    case "renkavi": expect(r.renkler.length).toBeGreaterThan(1); tek(r.renkler); r.renkler.forEach((x) => expect(RENK_EN[x]).toBeTruthy()); break;
    case "bingo": { const [a, b] = r.kartlar; tek(a); tek(r.sira); expect([...a].sort()).toEqual([...b].sort()); expect(a.join()).not.toBe(b.join()); a.forEach((x) => expect(r.sira).toContain(x)); expect(a).toContain(r.sira[0]); expect(a).toContain(r.sira.at(-1)); expect(a.length % r.sutun).toBe(0); break; }
  }
}
