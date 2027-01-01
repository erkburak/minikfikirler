import sharp from "sharp";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createDb, as } from "../scripts/local-db.mjs";
import { drawGroups, emptyData, imageKey } from "@/lib/activity";
import type { Printable } from "@/lib/activity-sema";
import { diffRows, type Row } from "@/lib/maarif";
import { PROVIDERS } from "@/server/ai/providers";
import { drawName, gridPrompt, splitGrid, toLine } from "@/server/drawing";
import { ACT_CATEGORIES, AGE_KEYS } from "@/lib/activity";
import { AREAS } from "@/lib/maarif";
import { checkNotes } from "@/lib/ai-check";
import { textKey } from "@/server/second-check";
import { PLAN_TOPICS, planKey } from "@/lib/plan-topics";

const png = (body: string) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="100%" height="100%" fill="#fff"/><g fill="none" stroke="#111" stroke-width="12">${body}</g></svg>`)).png().toBuffer().then((b) => new Uint8Array(b));
const circles = (n = 4, r = 150) => [[256, 256], [768, 256], [256, 768], [768, 768]].slice(0, n).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("");
const dark = async (b: Buffer) => { const { data, info } = await sharp(b).greyscale().raw().toBuffer({ resolveWithObject: true }); let l = info.width, r = 0; for (let i = 0; i < data.length; i += info.channels) if (data[i] < 100) { const x = (i / info.channels) % info.width; l = Math.min(l, x); r = Math.max(r, x); } return { l, r, w: info.width, h: info.height }; };
describe("dörtlü çizimin kesilmesi", () => {
  it("dört çizimi ayırır, ortalar ve aynı boya getirir", async () => { const p = await splitGrid(await png(circles()), 4); expect(p.every(Boolean)).toBe(true); for (const x of p) { const d = await dark(x!); expect([d.w, d.h]).toEqual([1000, 1000]); expect(Math.abs(d.l - (1000 - d.r))).toBeLessThan(6); } });
  it("model bölme çizgisi çizdiyse çizgi parçaya girmez", async () => { const p = await splitGrid(await png(circles() + '<path stroke-width="4" d="M500 0V1024M0 505H1024"/>'), 4); expect(p.every(Boolean)).toBe(true); for (const x of p) { const d = await dark(x!); expect(Math.abs(d.l - (1000 - d.r))).toBeLessThan(12); expect(d.l).toBeGreaterThan(30); } });
  it("komşusuna taşan, kenarda kesilen veya boş kalan çizim kullanılmaz", async () => {
    expect(await splitGrid(await png('<circle cx="512" cy="512" r="300"/>'), 4)).toEqual([null, null, null, null]);
    const kesik = await splitGrid(await png('<circle cx="60" cy="256" r="150"/><circle cx="768" cy="256" r="150"/><circle cx="256" cy="768" r="150"/>'), 4); expect(kesik.map(Boolean)).toEqual([false, true, true, false]);
  });
  it("üç konu istenince yalnızca üç parça döner", async () => { expect(await splitGrid(await png(circles(3)), 3)).toHaveLength(3); expect(gridPrompt(["kedi", "top", "elma"])).toContain("Sağ alt: boş bırak"); });
});
describe("boyalı gelen çizim", () => {
  const cake = '<g fill="#e84a5f" stroke="#111" stroke-width="14"><rect x="200" y="400" width="620" height="380"/><circle cx="512" cy="260" r="90" fill="#ffd34d"/></g>';
  const px = async (b: Uint8Array | Buffer, x: number, y: number) => { const { data, info } = await sharp(b).toColourspace("srgb").raw().toBuffer({ resolveWithObject: true }), i = (y * info.width + x) * info.channels; return [...data.subarray(i, i + 3)]; };
  it("siyah kontura indirgenir, içi beyaz kalır", async () => { const b = await toLine(await png(cake)); expect(await px(b, 500, 600)).toEqual([255, 255, 255]); expect(await px(b, 512, 260)).toEqual([255, 255, 255]); expect((await px(b, 200, 600))[0]).toBeLessThan(40); });
  it("soluk çizgi bütünüyle silinmez", async () => { const { data } = await sharp(await toLine(await png('<g stroke="#b5b5b5">' + circles() + "</g>"))).greyscale().raw().toBuffer({ resolveWithObject: true }); expect(data.some((v) => v < 230)).toBe(true); });
  it("bitişik çizilen kapaklar atılmaz, ortadan bölünür", async () => {
    const kare = (x: number, y: number, c: string) => `<rect x="${x}" y="${y}" width="512" height="512" fill="${c}" stroke="none"/>`, p = await splitGrid(await png(kare(0, 0, "#e88") + kare(512, 0, "#8e8") + kare(0, 512, "#88e") + kare(512, 512, "#ee8")), 4, "renkli"); expect(p.every(Boolean)).toBe(true);
    const m = await sharp(p[0]!).metadata(); expect([m.width, m.height]).toEqual([1200, 900]); const a = await px(p[0]!, 600, 450), b = await px(p[1]!, 600, 450); expect(a[0]).toBeGreaterThan(a[1] + 50); expect(b[1]).toBeGreaterThan(b[0] + 50);
  });
  it("dörtlü kapak renkli kalır ve 4:3 kesilir", async () => { const p = await splitGrid(await png(circles().replaceAll("<circle", '<circle fill="#bfe3c8"')), 4, "renkli"); expect(p.every(Boolean)).toBe(true); const m = await sharp(p[0]!).metadata(); expect([m.width, m.height]).toEqual([1200, 900]); const c = await px(p[0]!, 600, 450); expect(c[1] - c[0]).toBeGreaterThan(20); });
  it("konu adından renge ve yazıya iten sözcükler ayıklanır", () => { expect(drawName("Mumları yanan renkli pasta")).toBe("Mumları yanan pasta"); expect(drawName("mutlu yüz çizimi")).toBe("mutlu yüz"); expect(drawName("renkli")).toBe("renkli"); expect(gridPrompt(["kedi"])).toContain("hiçbir yazı"); });
});
it("yalnızca sorunlu başlıklar düzeltmeye gider; sorun yoksa öneri tek başına düzeltme istemez", () => {
  const b = (uygun: boolean) => ({ basliklar: [{ alan: "yas" as const, uygun: true, not: "iyi" }, { alan: "materyal" as const, uygun, not: "örüntü tekrar etmiyor" }], oneriler: ["Süreyi kısaltın."] });
  expect(checkNotes(b(true))).toEqual([]); const n = checkNotes(b(false)); expect(n).toHaveLength(2); expect(n[0]).toContain("örüntü tekrar etmiyor");
});
it("kontrol özeti çizim eklenince değişmez, metin değişince değişir", () => {
  const a = { title: "A", age_group: "48-60", data: { description: "x", images: {} } } as unknown as Parameters<typeof textKey>[0]; const k = textKey(a);
  expect(textKey({ ...a, data: { ...a.data, images: { kedi: "g/1.png" } } })).toBe(k); expect(textKey({ ...a, data: { ...a.data, description: "y" } })).not.toBe(k);
});
it("hazır konu planı geçerli seçeneklerden oluşur ve yinelenmez", () => {
  expect(PLAN_TOPICS.length).toBeGreaterThanOrEqual(55); expect(new Set(PLAN_TOPICS.map((t) => planKey(t.konu, t.yas))).size).toBe(PLAN_TOPICS.length);
  for (const t of PLAN_TOPICS) { expect(AREAS).toContain(t.alan); expect(ACT_CATEGORIES.map((c) => c[0])).toContain(t.kategori); expect(AGE_KEYS).toContain(t.yas); expect(t.not.length).toBeLessThanOrEqual(400); }
  for (const a of AREAS) for (const y of AGE_KEYS) expect(PLAN_TOPICS.some((t) => t.alan === a && t.yas === y), `${a} ${y}`).toBe(true);
});
it("eksik çizimler dörderli gruplanır; boyama sayfası tek kalır, var olan ve atlanan çizilmez", () => {
  const kart = { type: "kart", title: "", instruction: "", image: "", groups: [], items: ["kedi", "köpek", "at", "inek", "fil", "arı", "kuş"].map((image) => ({ label: image, image, text: "", pair_label: "", pair_image: "", group: "", count: 0 })) } as unknown as Printable, d = { ...emptyData(), printable_materials: [{ ...kart, type: "boyama", image: "büyük ağaç", items: [] } as Printable, kart], images: { [imageKey("kedi")]: "g/x.png" } };
  expect(drawGroups(d, [imageKey("fil")])).toEqual([["büyük ağaç"], ["köpek", "at", "inek", "arı"], ["kuş"]]);
});
it("müfredat karşılaştırması tek harf ve sayfa farkını da yakalar", () => {
  const a = { tur: "ogrenme-ciktisi", kod: "X.1", ad: "Gözlemleyebilme", ust: "X", sayfa: 5 } as Partial<Row>; expect(diffRows([a], [{ ...a, aciklama: "" }])).toEqual([]);
  expect(diffRows([a], [{ ...a, ad: "Gözlemliyebilme" }])).toHaveLength(1); expect(diffRows([a], [{ ...a, sayfa: 6 }])).toHaveLength(1); expect(diffRows([a], [])[0]).toMatch(/^Sitede yok/); expect(diffRows([], [a])[0]).toMatch(/^Belgede yok/);
});
describe("görsel girdi", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("üç sağlayıcıya da kendi biçiminde gider", async () => {
    const sent: string[] = [], reply = { choices: [{ message: { content: "{}" }, finish_reason: "stop" }], content: [{ type: "text", text: "{}" }], candidates: [{ content: { parts: [{ text: "{}" }] }, finishReason: "STOP" }] };
    vi.stubGlobal("fetch", async (_: string, o: RequestInit) => { sent.push(String(o.body)); return new Response(JSON.stringify(reply), { status: 200, headers: { "content-type": "application/json" } }); });
    for (const k of ["openai", "anthropic", "gemini"]) await PROVIDERS[k].call({ key: "k", model: "m", system: "s", prompt: "bak", maxTokens: 10, images: [new Uint8Array([1, 2, 3])] });
    expect(sent[0]).toContain("data:image/png;base64,AQID"); expect(sent[1]).toContain('"media_type":"image/png","data":"AQID"'); expect(sent[2]).toContain('"inlineData":{"mimeType":"image/png","data":"AQID"}');
  });
});

/* eslint-disable @typescript-eslint/no-explicit-any */
describe("bütçe ve kontrol kayıtlarının korunması", () => {
  let db: any; const T = "00000000-0000-4000-8000-00000000000a", T2 = "00000000-0000-4000-8000-00000000000b", A = "00000000-0000-4000-8000-0000000000ad";
  const q = async (uid: string, sql: string, p: any[] = []) => (await as(db, "authenticated", uid, (tx: any) => tx.query(sql, p))).rows as any[], res = (f: string, d: number) => db.query("select reserve_ai_usage($1,$2,'x','m',$3,100,100,100) id", [T, f, d]);
  beforeAll(async () => { db = await createDb({ seed: false }); await db.query(`insert into auth.users (id,email,raw_user_meta_data) values ${[T, T2, A].map((x, i) => `('${x}','t${i}@x.test','{}')`)}`); await db.query(`update profiles set role='admin' where id='${A}'`); }, 60000);
  it("çizim, kontrol ve metin hakları ayrı sayılır", async () => { await res("etkinlik", 1); await expect(res("etkinlik", 1)).rejects.toThrow(/AI_GUNLUK/); await res("gorsel", 1); await expect(res("gorsel", 1)).rejects.toThrow(/AI_GUNLUK/); await res("ikinci-kontrol", 1); await expect(res("gorsel-kontrol", 1)).rejects.toThrow(/AI_GUNLUK/); });
  it("harcama toplamını yalnızca yönetici görür", async () => {
    const [{ id }] = await q(A, "insert into ai_batches (params,total,budget_usd) values ('{}',60,1) returning id"); await expect(q(A, "insert into ai_batches (params,total) values ('{}',61)")).rejects.toThrow(/check/);
    await db.query("update ai_usage_logs set batch_id=$1, cost_usd=0.25", [id]); expect(Number((await q(A, "select ai_batch_spent($1) s", [id]))[0].s)).toBe(0.75); expect((await q(T, "select ai_batch_spent($1) s", [id]))[0].s).toBeNull();
  });
  it("kontrol sonucunu oturum açan hiç kimse yazamaz; özel taslağın sonucunu başkası göremez", async () => {
    const [{ id }] = await q(T, "insert into activities (title,age_group,skill_area,category,data) values ('Deneme','48-60','Fen','fen-ve-doga',$1) returning id", [JSON.stringify(emptyData())]);
    for (const u of [T, A]) await expect(q(u, "insert into activity_ai_checks (activity_id,revision,result) values ($1,1,'{}')", [id])).rejects.toThrow(/permission denied/);
    await db.query("insert into activity_ai_checks (activity_id,revision,result) values ($1,1,'{}')", [id]); expect(await q(T, "select revision from activity_ai_checks")).toHaveLength(1); expect(await q(T2, "select revision from activity_ai_checks")).toEqual([]);
    const src = (await db.query("select id from content_sources where source_type='yapay-zeka' limit 1")).rows[0].id, path = `g/${T}/a.png`; await q(T, `insert into visual_assets (path,title,style,source_id,ai_check) values ($1,'elma','cizgi',$2,'{"uygun":true}')`, [path, src]); expect((await db.query("select ai_check from visual_assets where path=$1", [path])).rows[0].ai_check).toBeNull();
    await db.query(`update visual_assets set ai_check='{"uygun":true}' where path=$1`, [path]); await q(A, "update visual_assets set status='onaylandi', ai_check=null where path=$1", [path]); expect((await db.query("select ai_check from visual_assets where path=$1", [path])).rows[0].ai_check).toEqual({ uygun: true });
  });
});
