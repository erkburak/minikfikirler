// Migration'ları sırayla ve bir kez uygular, ardından başlangıç kütüphanesini ekler. Var olan veriyi silmez.
import pg from "pg";
import { readFileSync, readdirSync } from "node:fs";
if (!process.env.DATABASE_URL) { console.error("DATABASE_URL boş. .env.local dosyasına Supabase bağlantı adresinizi yazın."); process.exit(1); }
const c = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
try {
  await c.connect();
  await c.query("create schema if not exists supabase_migrations; create table if not exists supabase_migrations.schema_migrations (version text primary key, name text, statements text[])");
  const done = new Set((await c.query("select version from supabase_migrations.schema_migrations")).rows.map((r) => r.version));
  for (const f of readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort()) {
    const version = f.split("_")[0];
    if (done.has(version)) { console.log("•", f, "zaten uygulanmış"); continue; }
    await c.query("begin");
    try { await c.query(readFileSync(`supabase/migrations/${f}`, "utf8")); await c.query("insert into supabase_migrations.schema_migrations (version, name) values ($1, $2)", [version, f]); await c.query("commit"); console.log("✓", f); }
    catch (e) { await c.query("rollback"); throw e; }
  }
  await c.query(readFileSync("supabase/seed.sql", "utf8"));
  console.log("✓ Başlangıç kütüphanesi:", (await c.query("select count(*) from public.contents")).rows[0].count, "içerik");
} catch (e) { console.error("Hata:", e.message, e.code === "ENOTFOUND" || e.code === "ENETUNREACH" ? "\nDoğrudan adres IPv6 ister. Supabase → Connect → Session pooler adresini kullanın." : ""); process.exitCode = 1; }
finally { await c.end().catch(() => {}); }
