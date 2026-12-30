import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import EKRAN from "@/games/ekran.json";
import { kapakCizimi, kapakSrc, kapakSrcSet } from "@/lib/kapak";
import { ART } from "@/scene/art";
import { GET } from "@/app/api/kapak/[...yol]/route";

describe("kapaklar", () => {
  it("çizimi olmayan etkinlikte konuya uygun bir çizim seçer", () => {
    expect(kapakCizimi({ title: "Rüzgârın Peşinde: Kıpırdayan Nesneler ve Minik Yelkenliler" })).toBe("ruzgar");
    expect(kapakCizimi({ title: "Ayıcığın Şifa Çantası" })).toMatch(/^(ayi|canta)$/);
    expect(kapakCizimi({ title: "Çiçeğin Uykusu" })).toBe("cicek"); expect(kapakCizimi({ title: "Kitabımı Seçiyorum" })).toBe("kitap");
    expect(kapakCizimi({ title: "Neşeli Çiftler Sepeti", tags: [], summary: "", skill_area: "Matematik" })).toBe("blok");
    expect(kapakCizimi({ title: "Aynı mı?", tags: ["elma"], skill_area: "Fen" })).toBe("elma"); expect(kapakCizimi({ title: "?" })).toBe("kitap");
    expect(kapakCizimi({ title: "Neşeli Çiftler Sepeti", summary: "Çocuklar sepetteki çiftleri bulur.", skill_area: "Matematik" })).toBe("blok"); expect(kapakCizimi({ title: "Masal Saati", skill_area: "Türkçe" })).toBe("kitap"); expect(kapakCizimi({ title: "Masaları Kuralım" })).toBe("masa"); expect(kapakCizimi({ title: "Bulutlar Nereye Gider?" })).toBe("bulut");
    for (const alan of ["Türkçe", "Matematik", "Fen", "Sosyal", "Hareket ve Sağlık", "Sanat", "Müzik"]) expect(ART[kapakCizimi({ title: "?", skill_area: alan })]).toBeTruthy();
  });
  it("küçültülmüş adresleri verir, yabancı adresi açmaz", async () => {
    expect(kapakSrc("etkinlik/a.png", 480)).toBe("/api/kapak/etkinlik/a.png?g=480"); expect(kapakSrcSet("etkinlik/a.png").split(", ")).toHaveLength(3);
    for (const yol of [["..", "gizli.png"], ["a", "..", "b.png"], ["https:", "x.com", "a.png"], ["etkinlik", "a.svg"], ["a.png"]]) expect((await GET(new Request("http://x/api/kapak?g=480"), { params: Promise.resolve({ yol }) })).status).toBe(404);
  });
  it("listelenen her oyunun ekran görüntüsü vardır", () => { for (const s of EKRAN as string[]) expect(existsSync(`public/oyun-ekran/${s}.webp`), s).toBe(true); if (existsSync("public/oyun-ekran")) expect(readdirSync("public/oyun-ekran")).toHaveLength((EKRAN as string[]).length); });
});
