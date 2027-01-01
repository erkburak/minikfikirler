// Gömülü Postgres (PGlite) üzerinde Supabase'in auth/storage iskeletini kurar ve gerçek migration'ları uygular.
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SHIM = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema storage; create schema extensions;
create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, encrypted_password text,
  raw_user_meta_data jsonb default '{}', email_confirmed_at timestamptz default now(), created_at timestamptz default now());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id), name text, owner uuid, metadata jsonb, unique (bucket_id, name));
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
alter table storage.objects enable row level security;
grant usage on schema auth, storage, extensions to anon, authenticated, service_role;
grant all on storage.objects, storage.buckets to anon, authenticated, service_role;
grant execute on all functions in schema auth, storage to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
`;

export async function createDb({ dataDir, seed = true } = {}) {
  const fresh = !dataDir || !existsSync(join(dataDir, "PG_VERSION"));
  const db = await PGlite.create({ dataDir, extensions: { pg_trgm }, parsers: { 1082: (v) => v } }); // date, PostgREST gibi YYYY-AA-GG kalır
  if (fresh) await db.exec(SHIM);
  await db.exec("alter table auth.users add column if not exists last_sign_in_at timestamptz");
  // Yeni eklenen migration dosyaları var olan yerel veritabanına da uygulanır (db-push.mjs ile aynı kayıt tablosu).
  await db.exec("create schema if not exists supabase_migrations; create table if not exists supabase_migrations.schema_migrations (version text primary key, name text)");
  const count = async () => (await db.query("select version from supabase_migrations.schema_migrations")).rows.map((r) => r.version);
  if (!fresh && !(await count()).length) await db.exec("insert into supabase_migrations.schema_migrations values ('0001', ''), ('0002', '')");
  const done = await count(), dir = join(root, "supabase/migrations"), todo = readdirSync(dir).filter((f) => f.endsWith(".sql") && !done.includes(f.split("_")[0])).sort();
  for (const f of todo) { await db.exec(`begin;\n${readFileSync(join(dir, f), "utf8")}\n;insert into supabase_migrations.schema_migrations values ('${f.split("_")[0]}', '${f}');commit;`); }
  const s = join(root, "supabase/seed.sql");
  if (seed && todo.length && existsSync(s)) await db.exec(readFileSync(s, "utf8"));
  return db;
}

/** Bir isteği PostgREST gibi rol + JWT ile, tek transaction içinde çalıştırır. */
export function as(db, role, uid, fn) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [uid ?? ""]);
    await tx.exec(`set local role ${role}`);
    return fn(tx);
  });
}
