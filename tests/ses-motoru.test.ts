import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** iPhone'un kuralları: motor yalnızca dokunuşta uyanır; kesilen motor dokunuşta bile uyanmayabilir. */
let jest = false, kurulan: Motor[] = []; const dinleyen = new Map<string, () => void>();
class Motor {
  state = "suspended"; saat = 0; olu = false; donuk = false; constructor() { kurulan.push(this); }
  get currentTime() { if (this.state === "running" && !this.donuk) this.saat += 0.01; return this.saat; }
  resume() { if (jest && !this.olu) { this.state = "running"; return Promise.resolve(); } return this.state === "interrupted" ? Promise.reject(new Error("InvalidStateError")) : new Promise(() => {}); }
  close() { this.state = "closed"; return Promise.resolve(); }
}
const yukle = () => import("@/games/ses-motoru"), dokun = (f: () => void) => { jest = true; f(); jest = false; };
beforeEach(() => { vi.resetModules(); vi.useFakeTimers(); kurulan = []; dinleyen.clear(); vi.stubGlobal("AudioContext", Motor); vi.stubGlobal("window", { addEventListener: (k: string, f: () => void) => dinleyen.set(k, f) }); vi.stubGlobal("document", { visibilityState: "visible", addEventListener: (k: string, f: () => void) => dinleyen.set(k, f) }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const sonuc = async <T,>(p: Promise<T>, ms = 5000) => { await vi.advanceTimersByTimeAsync(ms); return p; };

describe("ses motoru", () => {
  it("dokunuşta açılan motor çalışır, not görünmez", async () => { const m = await yukle(); dokun(() => m.sesUyandir()); expect(await sonuc(m.calisir())).toBe(true); expect(m.sesUykuda()).toBe(false); expect(kurulan).toHaveLength(1); });
  it("dokunuş görmeyen motor beklemede kalır; ilk dokunuşta aynı motor uyanır ve not kalkar", async () => {
    const m = await yukle(), haber = vi.fn(); m.motorDinle(haber); m.motor(); expect(await sonuc(m.calisir())).toBe(false); expect(m.sesUykuda()).toBe(true); expect(haber).toHaveBeenCalledTimes(1);
    dokun(() => dinleyen.get("click")!()); await vi.advanceTimersByTimeAsync(2000); expect(m.sesUykuda()).toBe(false); expect(await sonuc(m.calisir())).toBe(true);
  });
  it("kilit ekranından sonra kesilen motor ilk dokunuşta sürer, fazladan motor bırakmaz", async () => {
    const m = await yukle(); dokun(() => m.sesUyandir()); await sonuc(m.calisir()); kurulan[0].state = "interrupted"; dokun(() => dinleyen.get("click")!()); expect(await sonuc(m.calisir())).toBe(true);
    expect(m.motor()).toBe(kurulan[0]); expect(kurulan.filter((x) => x.state !== "closed")).toHaveLength(1);
  });
  it("hiç uyanmayan motorun yerine aynı dokunuşta yenisi geçer ve haber verilir", async () => {
    const m = await yukle(), haber = vi.fn(); dokun(() => m.sesUyandir()); await sonuc(m.calisir()); kurulan[0].state = "interrupted"; kurulan[0].olu = true; m.motorDinle(haber);
    dokun(() => dinleyen.get("click")!()); expect(await sonuc(m.calisir())).toBe(true); expect(m.motor()).toBe(kurulan[1]); expect(kurulan[0].state).toBe("closed"); expect(haber).toHaveBeenCalled(); expect(m.sesUykuda()).toBe(false);
  });
  it("çalışıyor görünüp saati donan motor ses veriyor sayılmaz; sonraki dokunuşta yenilenir", async () => {
    const m = await yukle(); dokun(() => m.sesUyandir()); await sonuc(m.calisir()); kurulan[0].donuk = true; expect(await sonuc(m.calisir())).toBe(false); expect(m.sesUykuda()).toBe(true);
    dokun(() => dinleyen.get("click")!()); expect(await sonuc(m.calisir())).toBe(true); expect(m.motor()).toBe(kurulan[1]);
  });
  it("dokununca çalışıyor görünüp donuk kalan kesik motorun yerine de aynı dokunuşta yenisi geçer", async () => {
    const m = await yukle(); dokun(() => m.sesUyandir()); await sonuc(m.calisir(), 200); kurulan[0].state = "interrupted"; kurulan[0].saat += 1; kurulan[0].donuk = true;
    dokun(() => dinleyen.get("click")!()); expect(await sonuc(m.calisir())).toBe(true); expect(m.motor()).toBe(kurulan[1]); expect(m.sesUykuda()).toBe(false);
  });
  it("sayfaya dönünce motor kendiliğinden yoklanır", async () => { const m = await yukle(); dokun(() => m.sesUyandir()); await sonuc(m.calisir()); kurulan[0].state = "interrupted"; dokun(() => dinleyen.get("visibilitychange")!()); expect(kurulan[0].state).toBe("running"); });
});

describe("kayıt indirme", () => {
  beforeEach(() => { vi.stubGlobal("OfflineAudioContext", class { decodeAudioData = (v: ArrayBuffer) => Promise.resolve({ boy: v.byteLength }); }); });
  it("kayıt, motor kurulmadan iner", async () => { vi.stubGlobal("fetch", vi.fn(async () => new Response(new Uint8Array(8)))); const s = await import("@/games/ses"); expect(await sonuc(s.hazirla("/a"))).toEqual({ boy: 8 }); expect(kurulan).toHaveLength(0); });
  it("takılan istek süre dolunca yenilenir", async () => { const f = vi.fn((_: string, o: RequestInit) => (f.mock.calls.length > 1 ? Promise.resolve(new Response(new Uint8Array(4))) : new Promise<Response>((_ok, red) => o.signal!.addEventListener("abort", () => red(new Error("süre")))))); vi.stubGlobal("fetch", f); const s = await import("@/games/ses"); expect(await sonuc(s.hazirla("/a", 9000), 10_000)).toEqual({ boy: 4 }); });
  it("yavaş ama süren indirme baştan başlatılmaz", async () => {
    const f = vi.fn(async () => new Response(new ReadableStream({ async start(c) { for (let i = 0; i < 5; i++) { await new Promise((ok) => setTimeout(ok, 6000)); c.enqueue(new Uint8Array(3)); } c.close(); } }))); vi.stubGlobal("fetch", f); const s = await import("@/games/ses"); expect(await sonuc(s.hazirla("/a", 9000), 31_000)).toEqual({ boy: 15 }); expect(f).toHaveBeenCalledTimes(1);
  });
  it("bağlantı kopunca sonuç saklanmaz, olmayan kayıt bir süre yeniden sorulmaz", async () => {
    const f = vi.fn().mockRejectedValue(new Error("ağ")); vi.stubGlobal("fetch", f); const s = await import("@/games/ses"); expect(await sonuc(s.hazirla("/a"))).toBeNull(); expect(f).toHaveBeenCalledTimes(2);
    f.mockResolvedValue(new Response(new Uint8Array(4))); expect(await sonuc(s.hazirla("/a"))).toEqual({ boy: 4 });
    f.mockClear(); f.mockResolvedValue(new Response(null, { status: 404 })); expect(await sonuc(s.hazirla("/yok"))).toBeNull(); expect(await sonuc(s.hazirla("/yok"))).toBeNull(); expect(f).toHaveBeenCalledTimes(1);
  });
});
