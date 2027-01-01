-- Öğretmenlerin siteyi kullanıp kullanmadığı: ziyaretler ve oynatma, masal, tahtada boyama, yazdırma gibi hareketler.
-- Yalnızca ne yapıldığı tutulur; yazılan plan, evrak ve tasarımların içeriği, çocuk bilgisi, IP adresi ve cihaz bilgisi tutulmaz.
-- İndirmeler, açılan içerikler ve hazırlanan çalışmalar zaten kayıtlıdır; burada yeniden yazılmaz, usage_feed hepsini birleştirir.
create table public.usage_visits (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null default now(), last_at timestamptz not null default now(),
  pages integer not null default 0,
  last_path text not null default '' check (char_length(last_path) <= 120)
);
create index usage_visits_user_idx on public.usage_visits (user_id, last_at desc);
create index usage_visits_last_idx on public.usage_visits (last_at desc);
create table public.usage_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('oyun', 'oyun-bitti', 'masal', 'masal-bitti', 'boyama', 'pdf', 'uyelik', 'whatsapp')),
  ref text not null default '' check (ref ~ '^[a-z0-9-]{0,120}$'),
  title text not null default '' check (char_length(title) <= 160),
  created_at timestamptz not null default now()
);
create index usage_events_user_idx on public.usage_events (user_id, created_at desc);
create index usage_events_time_idx on public.usage_events (created_at desc);
/** Üye olmayan ziyaretçiler tek tek izlenmez; yalnızca günlük toplam sayı tutulur. */
create table public.usage_daily (
  day date not null, kind text not null check (kind in ('ziyaret', 'devam', 'oyun', 'uyelik', 'whatsapp')),
  n integer not null default 0, primary key (day, kind)
);
do $$ declare t text; begin
  foreach t in array array['usage_visits', 'usage_events', 'usage_daily'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('create policy "admin read" on public.%I for select to authenticated using ((select public.is_admin()))', t);
  end loop;
end $$;

/** Öğretmenin kendi hareketini yazar. Yarım saatten uzun ara yeni ziyaret sayılır; yönetim ekibinin hareketleri tutulmaz. */
create function public.record_usage(p_kind text, p_ref text default '', p_path text default '', p_title text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); v bigint; yol text := coalesce(p_path, ''); sayfa integer := case when p_kind in ('sayfa', 'uyelik') then 1 else 0 end;
begin
  if u is null or p_kind is null or p_kind not in ('sayfa', 'ayrildi', 'oyun', 'oyun-bitti', 'masal', 'masal-bitti', 'boyama', 'pdf', 'uyelik', 'whatsapp')
    or coalesce(p_ref, '') !~ '^[a-z0-9-]{0,120}$' then return; end if;
  if not exists (select 1 from public.profiles p where p.id = u and p.role = 'teacher' and p.status = 'active') then return; end if;
  if yol !~ '^/[a-z0-9/-]{0,119}$' then yol := ''; end if;
  perform pg_advisory_xact_lock(hashtext('usage:' || u::text));
  select x.id into v from public.usage_visits x where x.user_id = u and x.last_at > now() - (case when p_kind = 'ayrildi' then interval '90 minutes' else interval '30 minutes' end) order by x.last_at desc limit 1;
  if v is null and p_kind = 'ayrildi' then return; end if;
  if v is null then insert into public.usage_visits (user_id, pages, last_path) values (u, sayfa, yol);
  else update public.usage_visits x set last_at = now(), pages = least(x.pages + sayfa, 100000), last_path = case when yol <> '' then yol else x.last_path end where x.id = v; end if;
  if p_kind in ('sayfa', 'ayrildi') then return; end if;
  -- Aynı düğmeye art arda basılması tek harekettir; bir günde en çok 500 hareket yazılır.
  if exists (select 1 from public.usage_events e where e.user_id = u and e.kind = p_kind and e.ref = coalesce(p_ref, '') and e.title = left(coalesce(p_title, ''), 160) and e.created_at > now() - interval '1 minute')
    or (select count(*) from public.usage_events e where e.user_id = u and e.created_at > now() - interval '1 day') >= 500 then return; end if;
  insert into public.usage_events (user_id, kind, ref, title) values (u, p_kind, coalesce(p_ref, ''), left(coalesce(p_title, ''), 160));
end $$;
create function public.count_visitor(p_kind text) returns void
language sql security definer set search_path = '' as $$
  insert into public.usage_daily as d (day, kind, n) values ((now() at time zone 'Europe/Istanbul')::date, p_kind, 1) on conflict (day, kind) do update set n = d.n + 1
$$;
/** Bir yıldan eski hareketler silinir; cron her gün çağırır. */
create function public.clean_usage() returns void
language sql security definer set search_path = '' as $$
  delete from public.usage_events where created_at < now() - interval '1 year';
  delete from public.usage_visits where last_at < now() - interval '1 year';
$$;

/** Öğretmenlerin bütün hareketleri tek listede. Hazırlanan çalışmaların adı gösterilmez: içinde çocuk adı geçebilir. */
create function public.usage_feed(p_since timestamptz, p_user uuid default null) returns table (user_id uuid, at timestamptz, kind text, title text)
language sql stable security definer set search_path = '' as $$
  select q.user_id, q.at, q.kind, q.title from (
    select p.id as user_id, p.created_at as at, 'kayit'::text as kind, ''::text as title from public.profiles p
    union all select d.user_id, d.created_at, 'pdf', d.title from public.downloads d
    union all select w.user_id, w.viewed_at, 'icerik', c.title from public.content_views w join public.contents c on c.id = w.content_id
    union all select e.user_id, e.created_at, e.kind, coalesce(nullif(e.title, ''), g.name, c.title, '') from public.usage_events e
      left join public.interactive_games g on e.kind in ('oyun', 'oyun-bitti') and g.slug = e.ref
      left join public.contents c on e.kind in ('masal', 'masal-bitti', 'boyama') and (c.slug = e.ref or c.id::text = e.ref)
    union all select x.user_id, x.created_at, 'plan', '' from public.plans x
    union all select x.user_id, x.created_at, 'tasarim', '' from public.user_designs x
    union all select x.user_id, x.created_at, 'evrak', '' from public.teacher_documents x
    union all select x.user_id, x.created_at, 'hikaye', '' from public.user_stories x
    union all select x.user_id, x.created_at, 'oyun-yap', '' from public.user_games x
    union all select x.user_id, x.created_at, 'etkinlik-yap', '' from public.activities x
  ) q join public.profiles p on p.id = q.user_id and p.role = 'teacher'
  where public.is_admin() and q.at >= p_since and (p_user is null or q.user_id = p_user)
  order by q.at desc
$$;
/** Son görülme: sitedeki son hareket, o yoksa son giriş. */
create function public.usage_last_seen(p_ids uuid[]) returns table (user_id uuid, at timestamptz)
language sql stable security definer set search_path = '' as $$
  select i.id, greatest((select max(v.last_at) from public.usage_visits v where v.user_id = i.id), (select u.last_sign_in_at from auth.users u where u.id = i.id))
  from unnest(p_ids) as i(id) where public.is_admin()
$$;
create function public.usage_report(p_days integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare bas timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 7), 365))); r jsonb;
begin
  if not public.is_admin() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  with f as materialized (select * from public.usage_feed(bas)),
  k as materialized (
    select p.id, coalesce(nullif(p.full_name, ''), p.email) as ad, p.created_at as kayit,
      (select count(*) from public.usage_visits v where v.user_id = p.id and v.last_at >= bas) as ziyaret,
      (select coalesce(sum(v.pages), 0) from public.usage_visits v where v.user_id = p.id and v.last_at >= bas) as sayfa,
      count(f.kind) filter (where f.kind = 'icerik') as icerik, count(f.kind) filter (where f.kind = 'oyun') as oyun,
      count(f.kind) filter (where f.kind in ('masal', 'boyama')) as masal, count(f.kind) filter (where f.kind = 'pdf') as pdf,
      count(f.kind) filter (where f.kind in ('plan', 'tasarim', 'evrak', 'hikaye', 'oyun-yap', 'etkinlik-yap')) as yapma,
      bool_or(f.kind in ('uyelik', 'whatsapp')) as ilgi,
      greatest((select max(v.last_at) from public.usage_visits v where v.user_id = p.id), (select u.last_sign_in_at from auth.users u where u.id = p.id), max(f.at)) as son
    from public.profiles p left join f on f.user_id = p.id where p.role = 'teacher' group by p.id)
  select jsonb_build_object(
    'toplam', (select count(*) from k), 'yeni', (select count(*) from k where kayit >= bas),
    'gelen', (select count(*) from k where son >= bas), 'yapan', (select count(*) from k where oyun + masal + pdf + yapma > 0),
    'sayilar', (select coalesce(jsonb_object_agg(x.kind, x.n), '{}') from (select f.kind, count(*) as n from f group by f.kind) x),
    'ogretmenler', (select coalesce(jsonb_agg(to_jsonb(x) order by x.son desc nulls last, x.kayit desc), '[]') from (select * from k order by son desc nulls last, kayit desc limit 200) x),
    'akis', (select coalesce(jsonb_agg(to_jsonb(x) order by x.at desc), '[]') from (select f.user_id, f.at, f.kind, f.title, k.ad from f join k on k.id = f.user_id order by f.at desc limit 60) x),
    'cok', (select coalesce(jsonb_agg(to_jsonb(x) order by x.n desc, x.title), '[]') from (select f.kind, f.title, count(*) as n, count(distinct f.user_id) as kisi from f where f.title <> '' and f.kind in ('oyun', 'masal', 'boyama', 'pdf', 'icerik') group by f.kind, f.title order by count(*) desc, f.title limit 12) x),
    'ziyaretci', (select coalesce(jsonb_object_agg(x.kind, x.n), '{}') from (select d.kind, sum(d.n) as n from public.usage_daily d where d.day > (now() at time zone 'Europe/Istanbul')::date - greatest(1, least(coalesce(p_days, 7), 365)) group by d.kind) x)
  ) into r;
  return r;
end $$;

/** Yönetimin elle verdiği Premium: süre sürüyorsa üzerine eklenir, bitmişse bugünden başlar. Üyeye bildirim düşer. */
create function public.admin_extend_membership(target uuid, p_months integer) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare bitis timestamptz; suren boolean;
begin
  if not public.is_admin() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  if p_months is null or p_months not between 1 and 24 then raise exception 'GECERSIZ_SURE' using errcode = '22023'; end if;
  select exists (select 1 from public.subscriptions s where s.user_id = target and s.status <> 'expired' and s.current_period_end > now()) into suren;
  insert into public.subscriptions as s (user_id, status, source, current_period_end) values (target, 'active', 'admin', now() + make_interval(months => p_months))
  on conflict (user_id) do update set status = 'active', source = case when suren then s.source else 'admin' end,
    current_period_start = case when suren then s.current_period_start else now() end,
    current_period_end = (case when suren then s.current_period_end else now() end) + make_interval(months => p_months), expiry_notice_sent_at = null
  returning s.current_period_end into bitis;
  insert into public.notifications (user_id, title, body, link) values (target, case when suren then 'Premium üyeliğiniz uzatıldı' else 'Premium üyeliğiniz açıldı' end,
    'Üyeliğiniz ' || to_char(bitis at time zone 'Europe/Istanbul', 'DD.MM.YYYY') || ' tarihine kadar geçerli. Bütün oyunlar, masallar ve çalışma sayfaları size açık.', '/panel');
  return bitis;
end $$;

revoke execute on function public.record_usage(text, text, text, text), public.count_visitor(text), public.clean_usage(), public.usage_feed(timestamptz, uuid),
  public.usage_last_seen(uuid[]), public.usage_report(integer), public.admin_extend_membership(uuid, integer) from public, anon, authenticated;
grant execute on function public.record_usage(text, text, text, text), public.usage_feed(timestamptz, uuid), public.usage_last_seen(uuid[]), public.usage_report(integer),
  public.admin_extend_membership(uuid, integer) to authenticated;
grant execute on function public.count_visitor(text), public.clean_usage() to service_role;
