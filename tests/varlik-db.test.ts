import { beforeAll, describe, expect, it } from "vitest";
import { as, createDb } from "../scripts/local-db.mjs";
/* eslint-disable @typescript-eslint/no-explicit-any */
let db: any; const A = "00000000-0000-4000-8000-00000000000a", ADM = "00000000-0000-4000-8000-0000000000ad", ED = "00000000-0000-4000-8000-0000000000ed", U = (n: number) => `00000000-0000-4000-9000-${String(n).padStart(12, "0")}`;
const q = async (uid: string | null, sql: string, p: any[] = []) => (await as(db, uid ? "authenticated" : "anon", uid, (tx: any) => tx.query(sql, p))).rows as any[];
const ekle = async (uid: string | null, key: string, n: number, kind = "cizim") => { const path = `${kind}/${key}/${U(n)}.${kind === "ses" ? "mp3" : "webp"}`; await q(uid, "insert into storage.objects (bucket_id,name) values ('oyun-varliklari',$1)", [path]); return (await q(uid, "insert into game_assets (kind,key,title,path) values ($1,$2,$2,$3) returning id", [kind, key, path]))[0].id as string; };
beforeAll(async () => { db = await createDb({ seed: false }); await db.query(`insert into auth.users (id,email,raw_user_meta_data) values ('${A}','a@x.test','{}'),('${ADM}','adm@x.test','{}'),('${ED}','ed@x.test','{}')`); await db.query(`update profiles set role='admin' where id='${ADM}'`); await db.query(`update profiles set role='editor' where id='${ED}'`); }, 60000);
describe("oyun varlıkları", () => {
  it("yalnızca yönetici ekler, değiştirir, yayına alır ve harcamayı görür", async () => {
    for (const u of [null, A, ED]) { await expect(ekle(u, "elma", 1)).rejects.toThrow(); await expect(q(u, "insert into game_assets (kind,key,path) values ('cizim','elma',$1)", [`cizim/elma/${U(2)}.webp`])).rejects.toThrow(); await expect(q(u, "select game_assets_publish('{}','cizim')")).rejects.toThrow(); }
    const id = await ekle(ADM, "elma", 3); for (const u of [A, ED]) { expect(await q(u, "update game_assets set status='yayinda' where id=$1 returning id", [id])).toEqual([]); expect(await q(u, "delete from game_assets where id=$1 returning id", [id])).toEqual([]); expect((await q(u, "select game_assets_spent() n"))[0].n).toBeNull(); }
    for (const u of [null, A]) await expect(q(u, "select created_by from game_assets")).rejects.toThrow(/permission denied/);
    await db.query("insert into ai_usage_logs (user_id,feature,provider,model,cost_usd,status) values ($1,'oyun-ses','gemini','m',0.5,'ok'),($1,'oyun-ses','elevenlabs','m',3,'ok'),($1,'gorsel','gemini','m',9,'ok')", [ADM]); expect(Number((await q(ADM, "select game_assets_spent() n"))[0].n)).toBe(0.5);
  });
  it("bekleyen çizim ve dosyası öğretmene görünmez; yayına alınınca eskisi arşive geçer, silinmez", async () => {
    const say = async (u: string | null) => [(await q(u, "select 1 from game_assets where key='armut'")).length, (await q(u, "select 1 from storage.objects where name like 'cizim/armut/%'")).length]; const bir = await ekle(ADM, "armut", 10);
    expect(await say(null)).toEqual([0, 0]); expect(await say(A)).toEqual([0, 0]); expect(await say(ED)).toEqual([1, 1]);
    expect((await q(ADM, "select game_assets_publish('{}','cizim') n"))[0].n).toBe(2); expect(await say(null)).toEqual([1, 1]);
    const iki = await ekle(ADM, "armut", 11), uc = await ekle(ADM, "armut", 12); expect(await say(A)).toEqual([1, 1]); await db.query("update game_assets set created_at = created_at + interval '1 minute' where id=$1", [uc]);
    expect((await q(ADM, "select game_assets_publish('{}','cizim') n"))[0].n).toBe(1); const st = async () => Object.fromEntries((await db.query("select id,status from game_assets where key='armut'")).rows.map((r: any) => [r.id, r.status])); expect(await st()).toEqual({ [bir]: "arsiv", [iki]: "arsiv", [uc]: "yayinda" });
    await q(ADM, "select game_assets_publish($1,'cizim')", [`{${bir}}`]); expect(await st()).toEqual({ [bir]: "yayinda", [iki]: "arsiv", [uc]: "arsiv" }); expect(await say(null)).toEqual([1, 1]);
  });
  it("ses ve çizim ayrı yayınlanır; yol anahtara uymak zorundadır; yalnızca çizimler işlem günlüğüne yazılır", async () => {
    await ekle(ADM, "abc", 20, "ses"); await ekle(ADM, "muz", 21); expect((await q(ADM, "select game_assets_publish('{}','ses') n"))[0].n).toBe(1); expect((await q(null, "select key from game_assets where key in ('abc','muz')")).map((r) => r.key)).toEqual(["abc"]);
    await expect(q(ADM, "insert into game_assets (kind,key,path) values ('cizim','x','baska/x.webp')")).rejects.toThrow(/check/); const l = (await db.query("select count(*) filter (where entity_id in (select id::text from game_assets where kind='ses')) s, count(*) filter (where entity_id in (select id::text from game_assets where kind='cizim')) c from audit_logs")).rows[0]; expect(Number(l.s)).toBe(0); expect(Number(l.c)).toBeGreaterThan(3);
  });
});
