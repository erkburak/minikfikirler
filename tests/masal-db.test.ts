import { beforeAll, describe, expect, it } from "vitest";
import { MASALLAR } from "@/content/seed-masal";
import { as, createDb } from "../scripts/local-db.mjs";
/* eslint-disable @typescript-eslint/no-explicit-any */
let db: any, ucretsiz: string, premium: string; const A = "00000000-0000-4000-8000-00000000000a", B = "00000000-0000-4000-8000-00000000000b", ED = "00000000-0000-4000-8000-0000000000ed", ADM = "00000000-0000-4000-8000-0000000000ad", U = (n: number) => `00000000-0000-4000-9000-${String(n).padStart(12, "0")}`;
const q = async (uid: string | null, sql: string, p: any[] = []) => (await as(db, uid ? "authenticated" : "anon", uid, (tx: any) => tx.query(sql, p))).rows as any[];
const ekle = async (uid: string | null, c: string, page: number, n: number, kind = "anlatim", harf = 100) => { const path = `${c}/${kind}/${U(n)}.mp3`; await q(uid, "insert into storage.objects (bucket_id,name) values ('masal-sesleri',$1)", [path]); return (await q(uid, "insert into tale_audio (content_id,kind,page,text_key,path,chars,cost_usd) values ($1,$2,$3,'k',$4,$5,0.01) returning id", [c, kind, page, path, harf]))[0].id as string; };
beforeAll(async () => {
  db = await createDb({ seed: true }); await db.query(`insert into auth.users (id,email,raw_user_meta_data) values ('${A}','a@x.test','{}'),('${B}','b@x.test','{}'),('${ED}','ed@x.test','{}'),('${ADM}','adm@x.test','{}')`); await db.query(`update profiles set role='admin' where id='${ADM}'`); await db.query(`update profiles set role='editor' where id='${ED}'`);
  await db.query(`insert into subscriptions (user_id, status, current_period_end) values ('${B}','active',now()+interval '1 month')`);
  const id = async (s: string) => (await db.query("select id from contents where slug=$1", [s])).rows[0].id as string; ucretsiz = await id("uykusu-kacan-ayicik"); premium = await id("dev-havuc");
}, 120000);
describe("masallar", () => {
  it("kuruluşta on iki masal onay bekler; ziyaretçi ve öğretmen görmez", async () => {
    const l = (await db.query("select slug,status,is_premium,(select body ? 'masal' from content_details d where d.content_id=c.id) m,(select status from content_curriculum_sets s where s.content_id=c.id) e from contents c where material_type='masal'")).rows as any[]; expect(l).toHaveLength(MASALLAR.length); expect(l.every((x) => x.status === "yayina-hazir" && x.m)).toBe(true); expect(new Set(l.map((x) => x.e))).toEqual(new Set(["incelemede"]));
    for (const u of [null, A, B]) { expect(await q(u, "select id from contents where material_type='masal'")).toEqual([]); expect(await q(u, "select content_id from content_details where content_id=$1", [ucretsiz])).toEqual([]); }
  });
  it("sesi yalnızca yönetici ekler ve yayına alır", async () => {
    for (const u of [null, A, B, ED]) { await expect(ekle(u, ucretsiz, 0, 1)).rejects.toThrow(); await expect(q(u, "insert into tale_audio (content_id,kind,path) values ($1,'fon',$2)", [ucretsiz, `${ucretsiz}/fon/${U(2)}.mp3`])).rejects.toThrow(); }
    await expect(q(null, "select tale_audio_publish($1)", [ucretsiz])).rejects.toThrow(/permission denied/); for (const u of [A, ED]) { await expect(q(u, "select tale_audio_publish($1)", [ucretsiz])).rejects.toThrow(/YETKISIZ/); expect(Number((await q(u, "select chars_30 from tale_audio_usage()"))[0].chars_30)).toBe(0); }
  });
  it("kayıt yayına alınana kadar duyulmaz; Premium masalın sesi üyeye açılır", async () => {
    await db.query("update contents set status='yayinda' where id = any($1)", [[ucretsiz, premium]]); const s1 = await ekle(ADM, ucretsiz, 0, 10), s2 = await ekle(ADM, premium, 0, 11), gor = async (u: string | null) => (await q(u, "select id from tale_audio where id = any($1) order by path", [[s1, s2]])).map((x) => x.id).sort(), dosya = async (u: string | null) => (await q(u, "select name from storage.objects where bucket_id='masal-sesleri'")).length;
    for (const u of [null, A, B]) { expect(await gor(u)).toEqual([]); expect(await dosya(u)).toBe(0); } expect(await gor(ED)).toEqual([s1, s2].sort());
    for (const c of [ucretsiz, premium]) expect(Number((await q(ADM, "select tale_audio_publish($1) n", [c]))[0].n)).toBe(1);
    expect(await gor(null)).toEqual([]); expect(await dosya(null)).toBe(0); expect(await gor(A)).toEqual([s1]); expect(await gor(B)).toEqual([s1, s2].sort()); expect(await dosya(A)).toBe(1); expect(await dosya(B)).toBe(2);
    await db.query("update contents set status='yayina-hazir' where id=$1", [ucretsiz]); expect(await gor(A)).toEqual([]); await db.query("update contents set status='yayinda' where id=$1", [ucretsiz]); for (const u of [null, A]) await expect(q(u, "select created_by from tale_audio")).rejects.toThrow(/permission denied/);
  });
  it("yayındaki masalın adı ve özeti herkese, metni yalnızca üyeye açılır", async () => {
    const ozet = async (u: string | null, id: string) => (await q(u, "select title,summary from contents where id=$1", [id])).length, metin = async (u: string | null, id: string) => (await q(u, "select body from content_details where content_id=$1", [id])).length;
    for (const u of [null, A, B]) for (const c of [ucretsiz, premium]) expect(await ozet(u, c)).toBe(1);
    expect(await metin(null, ucretsiz)).toBe(0); expect(await metin(A, ucretsiz)).toBe(1); expect(await metin(B, ucretsiz)).toBe(1); expect(await metin(null, premium)).toBe(0); expect(await metin(A, premium)).toBe(0); expect(await metin(B, premium)).toBe(1);
    // Masal dışındaki ücretsiz içerik ziyaretçiye açık kalır.
    const diger = (await db.query("select id from contents where status='yayinda' and not is_premium and material_type <> 'masal' limit 1")).rows[0].id as string; expect(await metin(null, diger)).toBe(1);
  });
  it("yeni kayıt eskisinin yerine geçer, eskisi silinmez", async () => {
    await ekle(ADM, ucretsiz, 0, 20); const son = await ekle(ADM, ucretsiz, 0, 21), fon = await ekle(ADM, ucretsiz, 0, 22, "fon", 0); expect(Number((await q(ADM, "select tale_audio_publish($1) n", [ucretsiz]))[0].n)).toBe(2);
    const l = (await db.query("select id,kind,status from tale_audio where content_id=$1", [ucretsiz])).rows as any[]; expect(l.filter((x) => x.status === "yayinda").map((x) => x.id).sort()).toEqual([son, fon].sort()); expect(l.filter((x) => x.status === "arsiv")).toHaveLength(2); expect(Number((await q(ADM, "select tale_audio_publish($1) n", [ucretsiz]))[0].n)).toBe(0);
    const k = (await q(ADM, "select * from tale_audio_usage()"))[0]; expect(Number(k.chars_30)).toBe(400); expect(Number(k.usd)).toBeCloseTo(0.05, 5);
  });
});
