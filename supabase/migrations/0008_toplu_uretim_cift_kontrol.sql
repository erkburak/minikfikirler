-- Bütçeli toplu üretim, dörtlü çizim ve yayından önce ikinci yapay zekâ kontrolü. Var olan kayıtlara dokunmaz.
alter table public.ai_batches drop constraint if exists ai_batches_total_check;
alter table public.ai_batches add constraint ai_batches_total_check check (total between 1 and 60);
alter table public.ai_batches add column budget_usd numeric(12, 6) not null default 0;
alter table public.ai_batches add column task jsonb;
alter table public.ai_batches add column busy_until timestamptz not null default 'epoch';
alter table public.ai_usage_logs add column batch_id uuid references public.ai_batches(id) on delete set null;
create index ai_usage_batch on public.ai_usage_logs (batch_id) where batch_id is not null;

-- İkinci kontrol raporu. Yalnızca sunucu yazar; öğretmen veya editör sonucu değiştiremez.
create table public.activity_ai_checks (
  activity_id uuid not null references public.activities(id) on delete cascade,
  revision integer not null,
  result jsonb not null,
  model text not null default '',
  created_at timestamptz not null default now(),
  primary key (activity_id, revision)
);
alter table public.activity_ai_checks enable row level security;
revoke all on public.activity_ai_checks from anon, authenticated;
grant all on public.activity_ai_checks to service_role;
grant select on public.activity_ai_checks to authenticated;
create policy "read" on public.activity_ai_checks for select to authenticated using (exists (select 1 from public.activities a where a.id = activity_id));

alter table public.visual_assets add column ai_check jsonb;
create or replace function public.visual_before_write() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.search_text := btrim(public.tr_fold(concat_ws(' ', new.title, array_to_string(new.tags, ' '))));
  if auth.uid() is not null and not public.is_staff() then new.user_id := auth.uid(); new.status := case when tg_op = 'UPDATE' then old.status else 'bekliyor' end; end if;
  -- Kontrol sonucunu yalnızca sunucu yazar; oturumdan gelen değer dikkate alınmaz.
  if auth.uid() is not null then new.ai_check := case when tg_op = 'UPDATE' then old.ai_check end; end if;
  -- Ticari kullanım ve dağıtım hakkı olmayan görsel ortak kütüphaneye giremez.
  if new.status = 'onaylandi' and not exists (select 1 from public.content_sources s where s.id = new.source_id and s.commercial_use and s.redistribution
      and (not s.attribution_required or new.attribution <> '')) then raise exception 'LISANS_YETERSIZ'; end if;
  return new;
end $$;

/* Üç ayrı sayaç: çizim, kontrol, metin. Kontroller öğretmenin üretim hakkından düşmez. */
create or replace function public.reserve_ai_usage(p_user uuid, p_feature text, p_provider text, p_model text,
  p_user_daily integer, p_user_monthly integer, p_global_daily integer, p_global_monthly integer) returns bigint
language plpgsql security definer set search_path = '' as $$
declare d timestamptz := date_trunc('day', now()); m timestamptz := date_trunc('month', now()); new_id bigint; k text := case when p_feature = 'gorsel' then 'g' when p_feature like '%-kontrol' then 'k' else 'm' end;
  ud bigint; um bigint; gd bigint; gm bigint;
begin
  perform pg_advisory_xact_lock(727001);
  select count(*) filter (where user_id = p_user and created_at >= d), count(*) filter (where user_id = p_user), count(*) filter (where created_at >= d), count(*) into ud, um, gd, gm
    from public.ai_usage_logs where status <> 'error' and created_at >= m and case when feature = 'gorsel' then 'g' when feature like '%-kontrol' then 'k' else 'm' end = k;
  if ud >= p_user_daily then raise exception 'AI_GUNLUK_LIMIT'; end if;
  if um >= p_user_monthly then raise exception 'AI_AYLIK_LIMIT'; end if;
  if gd >= p_global_daily or gm >= p_global_monthly then raise exception 'AI_GENEL_LIMIT'; end if;
  insert into public.ai_usage_logs (user_id, feature, provider, model, status) values (p_user, p_feature, p_provider, p_model, 'pending') returning id into new_id;
  return new_id;
end $$;

create or replace function public.admin_ai_costs() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  return jsonb_build_object(
    'gun', (select coalesce(jsonb_agg(q order by q.ad desc), '[]'::jsonb) from (select to_char(created_at at time zone 'Europe/Istanbul', 'YYYY-MM-DD') ad, count(*) n, count(*) filter (where status = 'error') hata, sum(cost_usd) usd from public.ai_usage_logs where created_at >= now() - interval '31 days' group by 1) q),
    'ay', (select coalesce(jsonb_agg(q order by q.ad desc), '[]'::jsonb) from (select to_char(created_at at time zone 'Europe/Istanbul', 'YYYY-MM') ad, count(*) n, count(*) filter (where status = 'error') hata, sum(cost_usd) usd from public.ai_usage_logs where created_at >= now() - interval '12 months' group by 1) q),
    'model', (select coalesce(jsonb_agg(q order by q.usd desc), '[]'::jsonb) from (select model ad, count(*) n, count(*) filter (where status = 'error') hata, sum(cost_usd) usd from public.ai_usage_logs where created_at >= date_trunc('month', now()) group by 1) q),
    'kullanici', (select coalesce(jsonb_agg(q order by q.usd desc), '[]'::jsonb) from (select coalesce(nullif(p.full_name, ''), 'Silinmiş hesap') ad, count(*) n, count(*) filter (where l.status = 'error') hata, sum(l.cost_usd) usd from public.ai_usage_logs l left join public.profiles p on p.id = l.user_id where l.created_at >= date_trunc('month', now()) group by l.user_id, p.full_name order by 4 desc limit 20) q),
    'etkinlik_n', (select count(*) from public.ai_usage_logs where feature = 'etkinlik' and status = 'ok'), 'etkinlik_usd', (select coalesce(sum(cost_usd), 0) from public.ai_usage_logs where feature = 'etkinlik'),
    'gorsel_n', (select count(*) from public.visual_assets where model <> ''), 'gorsel_usd', (select coalesce(sum(cost_usd), 0) from public.ai_usage_logs where feature = 'gorsel'),
    'gorselli_etkinlik', (select count(distinct activity_id) from public.ai_usage_logs where feature = 'gorsel' and status = 'ok'));
end $$;

create function public.ai_batch_spent(p_batch uuid) returns numeric
language sql stable security definer set search_path = '' as $$ select case when public.is_admin() then (select coalesce(sum(cost_usd), 0) from public.ai_usage_logs where batch_id = p_batch) end $$;
revoke execute on function public.ai_batch_spent(uuid) from public, anon;
grant execute on function public.ai_batch_spent(uuid) to authenticated, service_role;
