-- minikfikirler.com — yetkiler, RLS, denetim kaydı ve iş kuralları

-- Önce her şeyi kapat, sonra yalnızca gerekeni aç.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
grant execute on function public.is_admin(), public.is_staff(), public.is_premium(), public.is_active_user(), public.tr_fold(text)
  to anon, authenticated;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ───────────── Herkese açık katalog; yazma yalnızca editör/yönetici ─────────────
do $$ declare t text; begin
  foreach t in array array['age_groups','content_categories','framework_items','content_framework_items'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "staff insert" on public.%I for insert to authenticated with check ((select public.is_staff()))', t);
    execute format('create policy "staff update" on public.%I for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()))', t);
    execute format('create policy "staff delete" on public.%I for delete to authenticated using ((select public.is_staff()))', t);
  end loop;
end $$;
create policy "read" on public.age_groups for select using (true);
create policy "read" on public.content_categories for select using (true);
create policy "read" on public.framework_items for select using (is_active or (select public.is_staff()));
create policy "read" on public.content_framework_items for select using (
  exists (select 1 from public.contents c where c.id = content_id));

grant select on public.theme_packages, public.contents, public.content_details, public.content_files to anon, authenticated;
grant insert, update, delete on public.theme_packages, public.contents, public.content_details, public.content_files to authenticated;
create policy "read" on public.theme_packages for select using (is_published or (select public.is_staff()));
create policy "staff write" on public.theme_packages for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

create policy "read" on public.contents for select using (status = 'yayinda' or (select public.is_staff()));
create policy "staff insert" on public.contents for insert to authenticated with check ((select public.is_staff()));
create policy "staff update" on public.contents for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "admin delete" on public.contents for delete to authenticated using ((select public.is_admin()));

create or replace function public.can_open_content(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_staff() or exists (
    select 1 from public.contents c where c.id = cid and c.status = 'yayinda'
      and (not c.is_premium or public.is_premium()))
$$;
revoke execute on function public.can_open_content(uuid) from public;
grant execute on function public.can_open_content(uuid) to anon, authenticated, service_role;

create policy "read if allowed" on public.content_details for select using (public.can_open_content(content_id));
create policy "staff write" on public.content_details for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "read if allowed" on public.content_files for select to authenticated using (public.can_open_content(content_id));
create policy "staff write" on public.content_files for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

-- ───────────── Profil: kullanıcı yalnızca zararsız kolonları değiştirebilir ─────────────
grant select on public.profiles to authenticated;
grant update (full_name, school_name, default_age_group, show_info_on_pdf, logo_path) on public.profiles to authenticated;
create policy "own or admin read" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "own update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ───────────── Kullanıcının kendi kayıtları ─────────────
do $$ declare t text; begin
  foreach t in array array['plans','user_designs','teacher_documents','user_stories','favorites','content_views'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "own" on public.%I for all to authenticated
      using (user_id = (select auth.uid()))
      with check (user_id = (select auth.uid()) and (select public.is_active_user()))', t);
  end loop;
end $$;
grant select, insert on public.downloads to authenticated;
create policy "own read" on public.downloads for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "own insert" on public.downloads for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_active_user()));
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
create policy "own read" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "own update" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ───────────── Üyelik ve ödeme: kullanıcı yalnızca okur ─────────────
grant select on public.membership_plans to anon, authenticated;
grant insert, update on public.membership_plans to authenticated;
create policy "read" on public.membership_plans for select using (is_active or (select public.is_admin()));
create policy "admin insert" on public.membership_plans for insert to authenticated with check ((select public.is_admin()));
create policy "admin update" on public.membership_plans for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select on public.subscriptions, public.payments, public.ai_usage_logs to authenticated;
create policy "own or admin" on public.subscriptions for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "own or admin" on public.payments for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "own or admin" on public.ai_usage_logs for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

-- ───────────── Sistem ─────────────
grant select on public.system_settings to anon, authenticated;
grant insert, update on public.system_settings to authenticated;
create policy "read" on public.system_settings for select using (is_public or (select public.is_admin()));
create policy "admin insert" on public.system_settings for insert to authenticated with check ((select public.is_admin()));
create policy "admin update" on public.system_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select, insert, update on public.ai_provider_settings to authenticated;
create policy "admin" on public.ai_provider_settings for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select on public.audit_logs to authenticated;
create policy "admin read" on public.audit_logs for select to authenticated using ((select public.is_admin()));
-- secret_settings ve rate_limits: politika yok, yalnızca service_role.

-- ───────────── Denetim kaydı (atlanamaz: tetikleyici) ─────────────
create or replace function public.write_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r jsonb; o jsonb; diff jsonb := '{}'::jsonb;
begin
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  if tg_op = 'UPDATE' then
    o := to_jsonb(old);
    select coalesce(jsonb_object_agg(k, jsonb_build_object('eski', o -> k, 'yeni', r -> k)), '{}'::jsonb) into diff
      from jsonb_object_keys(r) k
      where r -> k is distinct from o -> k and k not in ('updated_at', 'search_text', 'ciphertext', 'full_name', 'school_name');
    if tg_table_name = 'profiles' and not (diff ?| array['role', 'status']) then return null; end if;
  end if;
  insert into public.audit_logs (actor_id, action, entity, entity_id, meta)
  values (auth.uid(), lower(tg_op), tg_table_name, coalesce(r ->> 'id', r ->> 'key', r ->> 'provider'), diff);
  return null;
end $$;
do $$ declare t text; begin
  foreach t in array array['profiles','contents','content_categories','framework_items','theme_packages','subscriptions',
    'membership_plans','system_settings','secret_settings','ai_provider_settings'] loop
    execute format('create trigger audit after %s update or delete on public.%I for each row execute function public.write_audit()',
      case when t = 'profiles' then '' else 'insert or' end, t);
  end loop;
end $$;

-- ───────────── Ücretsiz kullanım sınırı ─────────────
create or replace function public.enforce_free_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare lim integer; n integer;
begin
  if auth.uid() is null or public.is_premium() then return new; end if;
  select (value ->> tg_table_name)::integer into lim from public.system_settings where key = 'ucretsiz_limitler';
  if lim is null then return new; end if;
  perform pg_advisory_xact_lock(hashtext(new.user_id::text || tg_table_name));
  execute format('select count(*) from public.%I where user_id = $1', tg_table_name) into n using new.user_id;
  if n >= lim then
    raise exception 'UCRETSIZ_LIMIT' using errcode = 'P0001', hint = lim::text;
  end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['plans','user_designs','teacher_documents','user_stories'] loop
    execute format('create trigger free_limit before insert on public.%I for each row execute function public.enforce_free_limit()', t);
  end loop;
end $$;

-- ───────────── Yönetici işlemleri ─────────────
create or replace function public.admin_set_user(target uuid, new_role text, new_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  if target = auth.uid() and (new_role <> 'admin' or new_status <> 'active') then
    raise exception 'KENDI_YETKINIZI_KALDIRAMAZSINIZ' using errcode = 'P0001';
  end if;
  update public.profiles set role = new_role, status = new_status where id = target;
end $$;

create or replace function public.admin_set_membership(target uuid, ends_at timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  insert into public.subscriptions (user_id, status, source, current_period_end)
  values (target, case when ends_at > now() then 'active' else 'expired' end, 'admin', ends_at)
  on conflict (user_id) do update set status = excluded.status, source = 'admin',
    current_period_end = excluded.current_period_end, expiry_notice_sent_at = null;
end $$;

create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  return jsonb_build_object(
    'kullanici', (select count(*) from public.profiles),
    'premium', (select count(*) from public.subscriptions where status in ('active','canceled') and current_period_end > now()),
    'ucretli', (select count(*) from public.subscriptions where source = 'payment' and status = 'active' and current_period_end > now()),
    'yeni_30', (select count(*) from public.profiles where created_at > now() - interval '30 days'),
    'icerik', (select count(*) from public.contents where status = 'yayinda'),
    'demo', (select count(*) from public.contents where status = 'yayinda' and is_demo),
    'indirme_bugun', (select count(*) from public.downloads where created_at >= date_trunc('day', now())),
    'indirme_ay', (select count(*) from public.downloads where created_at >= date_trunc('month', now())),
    'ai_bugun', (select count(*) from public.ai_usage_logs where created_at >= date_trunc('day', now())),
    'ai_ay', (select count(*) from public.ai_usage_logs where created_at >= date_trunc('month', now())),
    'ai_maliyet_bugun', (select coalesce(sum(cost_usd), 0) from public.ai_usage_logs where created_at >= date_trunc('day', now())),
    'ai_maliyet_ay', (select coalesce(sum(cost_usd), 0) from public.ai_usage_logs where created_at >= date_trunc('month', now())),
    'gelir_ay_kurus', (select coalesce(sum(amount_kurus), 0) from public.payments where status = 'paid' and paid_at >= date_trunc('month', now())));
end $$;

create or replace function public.admin_tags() returns table (tag text, adet bigint)
language sql stable security definer set search_path = '' as $$
  select t, count(*) from public.contents, unnest(tags) t where public.is_staff() group by t order by 2 desc, 1
$$;
create or replace function public.admin_replace_tag(old_tag text, new_tag text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  update public.contents c set tags = (
    select coalesce(array_agg(distinct x), '{}') from (
      select case when t = old_tag then nullif(btrim(new_tag), '') else t end x from unnest(c.tags) t) s where x is not null)
  where old_tag = any (c.tags);
end $$;

create or replace function public.admin_broadcast(p_title text, p_body text, p_link text) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if not public.is_admin() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  insert into public.notifications (user_id, title, body, link)
    select id, p_title, p_body, nullif(p_link, '') from public.profiles where status = 'active';
  get diagnostics n = row_count;
  return n;
end $$;

-- ───────────── Yalnızca sunucu (service_role) ─────────────
create or replace function public.hit_rate_limit(p_key text, p_limit integer, p_seconds integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_seconds) * p_seconds); n integer;
begin
  insert into public.rate_limits as r (key, window_start) values (p_key, w)
    on conflict (key, window_start) do update set hits = r.hits + 1 returning hits into n;
  if random() < 0.02 then delete from public.rate_limits where window_start < now() - interval '2 days'; end if;
  return n <= p_limit;
end $$;

-- AI hakkını tek işlemde ayırır; eşzamanlı istekler limiti aşamaz.
create or replace function public.reserve_ai_usage(p_user uuid, p_feature text, p_provider text, p_model text,
  p_user_daily integer, p_user_monthly integer, p_global_daily integer, p_global_monthly integer) returns bigint
language plpgsql security definer set search_path = '' as $$
declare d timestamptz := date_trunc('day', now()); m timestamptz := date_trunc('month', now()); new_id bigint;
begin
  perform pg_advisory_xact_lock(727001);
  if (select count(*) from public.ai_usage_logs where user_id = p_user and status <> 'error' and created_at >= d) >= p_user_daily then raise exception 'AI_GUNLUK_LIMIT'; end if;
  if (select count(*) from public.ai_usage_logs where user_id = p_user and status <> 'error' and created_at >= m) >= p_user_monthly then raise exception 'AI_AYLIK_LIMIT'; end if;
  if (select count(*) from public.ai_usage_logs where status <> 'error' and created_at >= d) >= p_global_daily
    or (select count(*) from public.ai_usage_logs where status <> 'error' and created_at >= m) >= p_global_monthly then raise exception 'AI_GENEL_LIMIT'; end if;
  insert into public.ai_usage_logs (user_id, feature, provider, model, status)
    values (p_user, p_feature, p_provider, p_model, 'pending') returning id into new_id;
  return new_id;
end $$;

-- Ödeme sonucu: idempotent. Aynı bildirim iki kez gelirse süre iki kez uzamaz.
create or replace function public.apply_payment(p_provider text, p_ref text, p_paid boolean, p_amount integer, p_reason text) returns text
language plpgsql security definer set search_path = '' as $$
declare pay public.payments; months integer;
begin
  select * into pay from public.payments where provider = p_provider and provider_ref = p_ref for update;
  if not found then return 'bulunamadi'; end if;
  -- Zaman aşımı veya ret sonrası gelen geçerli 'ödendi' bildirimi yok sayılmaz: para alınmıştır.
  if pay.status in ('paid', 'refunded') or (pay.status = 'failed' and not p_paid) then return 'zaten-islendi'; end if;
  if not p_paid then
    update public.payments set status = 'failed', failure_reason = left(p_reason, 300) where id = pay.id;
    return 'basarisiz';
  end if;
  if p_amount < pay.amount_kurus then
    update public.payments set status = 'failed', failure_reason = 'Tutar uyuşmuyor' where id = pay.id;
    return 'tutar-uyusmuyor';
  end if;
  select interval_months into months from public.membership_plans where id = pay.membership_plan_id;
  update public.payments set status = 'paid', paid_at = now(), failure_reason = null where id = pay.id;
  insert into public.subscriptions as s (user_id, membership_plan_id, status, source, current_period_end)
  values (pay.user_id, pay.membership_plan_id, 'active', 'payment', now() + make_interval(months => coalesce(months, 1)))
  on conflict (user_id) do update set membership_plan_id = excluded.membership_plan_id, status = 'active', source = 'payment',
    current_period_start = case when s.current_period_end > now() then s.current_period_start else now() end,
    current_period_end = greatest(s.current_period_end, now()) + make_interval(months => coalesce(months, 1)),
    expiry_notice_sent_at = null;
  return 'odendi';
end $$;

revoke execute on function public.write_audit(), public.enforce_free_limit(), public.admin_set_user(uuid, text, text),
  public.admin_set_membership(uuid, timestamptz), public.admin_stats(), public.admin_tags(), public.admin_replace_tag(text, text),
  public.admin_broadcast(text, text, text), public.hit_rate_limit(text, integer, integer),
  public.reserve_ai_usage(uuid, text, text, text, integer, integer, integer, integer),
  public.apply_payment(text, text, boolean, integer, text) from public, anon, authenticated;
grant execute on function public.admin_set_user(uuid, text, text), public.admin_set_membership(uuid, timestamptz), public.admin_stats(),
  public.admin_tags(), public.admin_replace_tag(text, text), public.admin_broadcast(text, text, text) to authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer),
  public.reserve_ai_usage(uuid, text, text, text, integer, integer, integer, integer),
  public.apply_payment(text, text, boolean, integer, text) to service_role;

-- ───────────── Storage ─────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('kapaklar', 'kapaklar', true, 3145728, array['image/png', 'image/jpeg', 'image/webp']),
  ('icerik-dosyalari', 'icerik-dosyalari', false, 26214400, array['application/pdf']),
  ('ogretmen-dosyalari', 'ogretmen-dosyalari', false, 3145728, array['image/png', 'image/jpeg'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "mf staff covers" on storage.objects for all to authenticated
  using (bucket_id = 'kapaklar' and (select public.is_staff())) with check (bucket_id = 'kapaklar' and (select public.is_staff()));
create policy "mf staff files" on storage.objects for all to authenticated
  using (bucket_id = 'icerik-dosyalari' and (select public.is_staff())) with check (bucket_id = 'icerik-dosyalari' and (select public.is_staff()));
-- Dosya yolu: <content_id>/<dosya>. Okuma, içeriği açma yetkisine bağlıdır.
create policy "mf read allowed files" on storage.objects for select to authenticated
  using (bucket_id = 'icerik-dosyalari' and exists (
    select 1 from public.content_files f where f.path = name and public.can_open_content(f.content_id)));
create policy "mf own uploads" on storage.objects for all to authenticated
  using (bucket_id = 'ogretmen-dosyalari' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'ogretmen-dosyalari' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_active_user()));
