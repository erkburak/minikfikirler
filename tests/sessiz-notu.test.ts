import { describe, expect, it } from "vitest";
import { appleCihazi } from "@/components/sessiz-notu";

describe("sessiz telefon hatırlatması", () => {
  const ios = "AppleWebKit/605.1.15 (KHTML, like Gecko)";
  it("iPhone'da hangi tarayıcı olursa olsun görünür", () => { expect(appleCihazi(`Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${ios} Version/26.0 Mobile/15E148 Safari/604.1`, 5)).toBe("telefon"); expect(appleCihazi(`Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${ios} CriOS/140.0.0.0 Mobile/15E148 Safari/604.1`, 5)).toBe("telefon"); });
  it("kendini Mac olarak tanıtan iPad'i ayırır, Mac'te görünmez", () => { const mac = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${ios} Version/26.0 Safari/605.1.15`; expect(appleCihazi(mac, 5)).toBe("tablet"); expect(appleCihazi(mac, 0)).toBeNull(); expect(appleCihazi(`Mozilla/5.0 (iPad; CPU OS 12_5 like Mac OS X) ${ios}`, 5)).toBe("tablet"); });
  it("Android, Windows ve akıllı tahtada görünmez", () => { expect(appleCihazi("Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/150.0.0.0 Mobile Safari/537.36", 5)).toBeNull(); expect(appleCihazi("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/150.0.0.0 Safari/537.36", 10)).toBeNull(); });
});
