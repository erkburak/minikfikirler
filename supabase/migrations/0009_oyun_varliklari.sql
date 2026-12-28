-- Oyunlarda kullanılan üretilmiş çizimler, sahneler ve seslendirmeler. Yeni kayıt yayına alınana kadar öğretmen görmez;
-- aynı anahtarın eski hâli silinmez, arşive düşer ve geri alınabilir.
create table public.game_assets (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('cizim', 'ses')),
  key text not null check (key ~ '^[a-z0-9_-]{1,80}$'),
  title text not null default '' check (char_length(title) <= 400),
  path text not null unique check (path ~ '^(cizim|ses)/[a-z0-9_-]{1,80}/[0-9a-f-]{36}\.(webp|mp3)$'),
  duration_ms integer not null default 0,
  provider text not null default '', model text not null default '', voice text not null default '',
  status text not null default 'bekliyor' check (status in ('bekliyor', 'yayinda', 'arsiv')),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index game_assets_live_idx on public.game_assets (kind, key) where status = 'yayinda';
create index game_assets_key_idx on public.game_assets (kind, key, created_at desc);
create trigger touch before update on public.game_assets for each row execute function public.touch_updated_at();
-- Yüzlerce ses kaydı işlem günlüğünü doldurmasın diye yalnızca çizimler tek tek yazılır.
create trigger audit after insert or update on public.game_assets for each row when (new.kind = 'cizim') execute function public.write_audit();
create trigger audit_del after delete on public.game_assets for each row when (old.kind = 'cizim') execute function public.write_audit();

alter table public.game_assets enable row level security;
revoke all on public.game_assets from anon, authenticated;
-- Kaydı kimin oluşturduğu hiçbir istemciye, üretim ayrıntıları ziyaretçiye verilmez.
grant select (id, kind, key, title, path, duration_ms, status, created_at) on public.game_assets to anon;
grant select (id, kind, key, title, path, duration_ms, provider, model, voice, status, created_at, updated_at) on public.game_assets to authenticated;
grant insert, update, delete on public.game_assets to authenticated;
grant all on public.game_assets to service_role;
create policy "read" on public.game_assets for select using (status = 'yayinda' or (select public.is_staff()));
create policy "admin insert" on public.game_assets for insert to authenticated with check ((select public.is_admin()));
create policy "admin update" on public.game_assets for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin delete" on public.game_assets for delete to authenticated using ((select public.is_admin()));

/** Seçilen kayıtları yayına alır; aynı anahtarın yayındaki eski hâli arşive geçer. Boş liste: bekleyen en yeni hâllerin tümü. */
create function public.game_assets_publish(p_ids uuid[], p_kind text) returns integer
language plpgsql security definer set search_path = '' as $$
declare ids uuid[]; n integer;
begin
  if not public.is_admin() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  select array_agg(q.id) into ids from (
    select distinct on (a.key) a.id from public.game_assets a
    where a.kind = p_kind and (case when cardinality(p_ids) > 0 then a.id = any(p_ids) else a.status = 'bekliyor' end)
    order by a.key, a.created_at desc) q;
  if ids is null then return 0; end if;
  update public.game_assets g set status = 'arsiv' where g.kind = p_kind and g.status <> 'arsiv' and not g.id = any(ids)
    and g.key in (select x.key from public.game_assets x where x.id = any(ids));
  update public.game_assets set status = 'yayinda' where id = any(ids) and status <> 'yayinda';
  get diagnostics n = row_count; return n;
end $$;
/** Oyun çizimi ve seslendirme için bugüne kadar harcanan tahmini tutar (dolar). */
create function public.game_assets_spent() returns numeric
language sql stable security definer set search_path = '' as $$ select case when public.is_admin() then (select coalesce(sum(cost_usd), 0) from public.ai_usage_logs where feature in ('oyun-cizim', 'oyun-ses')) end $$;
revoke execute on function public.game_assets_publish(uuid[], text), public.game_assets_spent() from public, anon;
grant execute on function public.game_assets_publish(uuid[], text), public.game_assets_spent() to authenticated, service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('oyun-varliklari', 'oyun-varliklari', false, 3145728, array['image/webp', 'audio/mpeg'])
  on conflict (id) do nothing;
create policy "mf read game assets" on storage.objects for select using (bucket_id = 'oyun-varliklari' and exists (select 1 from public.game_assets a where a.path = name));
create policy "mf admin game assets" on storage.objects for all to authenticated
  using (bucket_id = 'oyun-varliklari' and (select public.is_admin())) with check (bucket_id = 'oyun-varliklari' and (select public.is_admin()));
