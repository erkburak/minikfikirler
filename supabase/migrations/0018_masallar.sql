-- Masal sesleri: sayfa sayfa anlatım ve kısık arka plan sesi. Masalın kendisi `contents` içindedir (material_type = 'masal').
-- Kayıt yayına alınana kadar öğretmen duymaz. Premium masalın sesi de masalın metni gibi yalnızca yetkisi olana verilir.
create table public.tale_audio (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.contents(id) on delete cascade,
  kind text not null check (kind in ('anlatim', 'fon')),
  page smallint not null default 0 check (page between 0 and 60),
  -- Okunan metnin özeti: metin sonradan değişirse eski kayıt kullanılmaz.
  text_key text not null default '' check (char_length(text_key) <= 40),
  path text not null unique check (path ~ '^[0-9a-f-]{36}/(anlatim|fon)/[0-9a-f-]{36}\.mp3$'),
  duration_ms integer not null default 0 check (duration_ms >= 0),
  -- Her cümlenin başladığı an (ms)
  marks integer[] not null default '{}' check (cardinality(marks) <= 60),
  chars integer not null default 0 check (chars >= 0), cost_usd numeric(10, 5) not null default 0,
  provider text not null default '', model text not null default '', voice text not null default '',
  status text not null default 'bekliyor' check (status in ('bekliyor', 'yayinda', 'arsiv')),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index tale_audio_live_idx on public.tale_audio (content_id, kind, page) where status = 'yayinda';
create index tale_audio_content_idx on public.tale_audio (content_id, kind, page, created_at desc);
create trigger touch before update on public.tale_audio for each row execute function public.touch_updated_at();

alter table public.tale_audio enable row level security;
revoke all on public.tale_audio from anon, authenticated;
-- Üretim ayrıntıları ve kaydı kimin oluşturduğu ziyaretçiye verilmez.
grant select (id, content_id, kind, page, text_key, path, duration_ms, marks, status, created_at) on public.tale_audio to anon;
grant select (id, content_id, kind, page, text_key, path, duration_ms, marks, chars, cost_usd, provider, model, voice, status, created_at, updated_at) on public.tale_audio to authenticated;
grant insert, update, delete on public.tale_audio to authenticated;
grant all on public.tale_audio to service_role;
create policy "read" on public.tale_audio for select using ((status = 'yayinda' and public.can_open_content(content_id)) or (select public.is_staff()));
create policy "admin insert" on public.tale_audio for insert to authenticated with check ((select public.is_admin()));
create policy "admin update" on public.tale_audio for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin delete" on public.tale_audio for delete to authenticated using ((select public.is_admin()));

/** Bir masalın bekleyen en yeni seslerini yayına alır; aynı sayfanın eski hâli arşive geçer. */
create function public.tale_audio_publish(p_content uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare ids uuid[]; n integer;
begin
  if not public.is_admin() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  select array_agg(q.id) into ids from (
    select distinct on (a.kind, a.page) a.id from public.tale_audio a where a.content_id = p_content and a.status = 'bekliyor' order by a.kind, a.page, a.created_at desc) q;
  if ids is null then return 0; end if;
  update public.tale_audio t set status = 'arsiv' where t.content_id = p_content and t.status <> 'arsiv' and not t.id = any(ids)
    and exists (select 1 from public.tale_audio x where x.id = any(ids) and x.kind = t.kind and x.page = t.page);
  update public.tale_audio t set status = 'yayinda' where t.id = any(ids); get diagnostics n = row_count; return n;
end $$;
/** Son 30 günde okutulan harf sayısı ve bugüne kadarki tahmini tutar (dolar). */
create function public.tale_audio_usage(out chars_30 bigint, out usd numeric) language sql stable security definer set search_path = '' as $$
  select coalesce(sum(t.chars) filter (where t.created_at > now() - interval '30 days'), 0), coalesce(sum(t.cost_usd), 0) from public.tale_audio t where (select public.is_admin()) $$;
revoke execute on function public.tale_audio_publish(uuid), public.tale_audio_usage() from public, anon;
grant execute on function public.tale_audio_publish(uuid), public.tale_audio_usage() to authenticated, service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('masal-sesleri', 'masal-sesleri', false, 5242880, array['audio/mpeg'])
  on conflict (id) do nothing;
create policy "mf read tale audio" on storage.objects for select using (bucket_id = 'masal-sesleri' and exists (select 1 from public.tale_audio a where a.path = name));
create policy "mf admin tale audio" on storage.objects for all to authenticated
  using (bucket_id = 'masal-sesleri' and (select public.is_admin())) with check (bucket_id = 'masal-sesleri' and (select public.is_admin()));
