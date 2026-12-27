import { beforeAll, describe, expect, it } from "vitest";
import { as, createDb } from "../scripts/local-db.mjs";
/* eslint-disable @typescript-eslint/no-explicit-any */
let db: any, V: string, id: string, draft: string; const A = "00000000-0000-4000-8000-00000000000a", B = "00000000-0000-4000-8000-00000000000b";
const q = async (uid: string | null, sql: string, p: any[] = []) => (await as(db, uid ? "authenticated" : "anon", uid, (tx: any) => tx.query(sql, p))).rows as any[];
beforeAll(async () => {
  db = await createDb({ seed: false }); await db.query(`insert into auth.users (id,email,raw_user_meta_data) values ('${A}','a@x.test','{}'),('${B}','b@x.test','{}')`);
  const cat = (await db.query("insert into content_categories (slug,name,section) values ('sinif-panosu','Sınıf Panosu','sinif-panosu') returning id")).rows[0].id, mk = async (slug: string, st: string) => { const c = (await db.query("insert into contents (slug,title,summary,category_id,material_type,age_groups,status,is_premium) values ($1,$1,'x',$2,'pano','{48-60}',$3,true) returning id", [slug, cat, st])).rows[0].id; await db.query(`insert into content_details (content_id,body,sheet) values ($1,'{}','{"g":"pano","items":[]}')`, [c]); return c; };
  id = await mk("pano-a", "yayinda"); draft = await mk("pano-taslak", "taslak");
  V = (await db.query("insert into curriculum_versions (name,version,source_url,document_name,status,accessed_at) values ('Program','2026','https://x.test','Belge','aktif',now()) returning id")).rows[0].id;
}, 60000);
const state = async (u: string | null, c = id) => (await q(u, "select mapping_state('icerik', $1) s", [c]))[0].s, set = (c: string, s: string) => db.query("insert into content_curriculum_sets (curriculum_version_id,content_id,status) values ($1,$2,$3)", [V, c, s]);
describe("materyal atölyesi veritabanı", () => {
  it("onaysız eşleştirmenin yalnızca aşaması görünür, içeriği görünmez; taslak materyal için hiçbiri", async () => {
    expect(await state(A)).toBeNull(); await set(id, "incelemede"); await set(draft, "incelemede");
    for (const u of [null, A]) { expect(await state(u)).toBe("incelemede"); expect(await q(u, "select 1 from content_curriculum_sets")).toEqual([]); expect(await state(u, draft)).toBeNull(); }
  });
  it("sayfa değişince uzman onayı düşer, yalnızca metin değişince düşmez", async () => {
    await db.query("update content_curriculum_sets set status='onaylandi' where content_id=$1", [id]); await db.query(`update content_details set body='{"aile":"x"}' where content_id=$1`, [id]); expect(await state(A)).toBe("onaylandi");
    await db.query(`update content_details set sheet='{"g":"pano","items":[{"ad":"Yeni"}]}' where content_id=$1`, [id]); expect(await state(A)).toBe("bekliyor");
  });
  it("etiket tasarımı sahibine özeldir; kaynak materyal silinse de tasarım kalır; premium sayfa ücretsiz üyeye kapalıdır", async () => {
    expect(await q(A, "select 1 from content_details where content_id=$1", [id])).toEqual([]);
    const d = (await q(A, `insert into user_designs (kind,title,data,content_id) values ('etiket','Dolap','{}',$1) returning id`, [id]))[0].id; for (const sql of ["select 1 from user_designs where id=$1", "update user_designs set title='x' where id=$1 returning id", "delete from user_designs where id=$1 returning id"]) expect(await q(B, sql, [d])).toEqual([]);
    await expect(q(A, "insert into user_designs (kind,title,data) values ('baska','x','{}')")).rejects.toThrow(/check constraint/); await db.query("delete from contents where id=$1", [id]); expect((await q(A, "select content_id from user_designs where id=$1", [d]))[0].content_id).toBeNull();
  });
  it("öğretmen kütüphane materyalini ve kategorisini değiştiremez", async () => { expect(await q(A, "update contents set is_premium=false returning id")).toEqual([]); expect(await q(A, "update content_details set sheet=null returning content_id")).toEqual([]); expect(await q(A, "update content_categories set name='x' returning id")).toEqual([]); });
});
