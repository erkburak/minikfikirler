-- minikfikirler.com — Maarif Modeli müfredat verisi, sürümleri ve içerik eşleştirmeleri
-- Resmî metinler sürüme bağlıdır; yeni sürüm eskisinin üzerine yazmaz. Doğrulanmamış kayıt öğretmene görünmez.

-- ───────────── Eski çerçeve tabloları: işlenmiş veri varsa saklanır, yalnızca başlangıç kaydıysa kaldırılır ─────────────
do $$ begin
  if exists (select 1 from public.content_framework_items)
    or exists (select 1 from public.framework_items where type not in ('deger', 'sosyal-duygusal', 'egilim', 'okuryazarlik')) then
    alter table public.content_framework_items rename to eski_content_framework_items;
    alter table public.framework_items rename to eski_framework_items;
    drop policy "read" on public.eski_framework_items;
    drop policy "read" on public.eski_content_framework_items;
    create policy "staff read" on public.eski_framework_items for select to authenticated using ((select public.is_staff()));
    create policy "staff read" on public.eski_content_framework_items for select to authenticated using ((select public.is_staff()));
    revoke all on public.eski_framework_items, public.eski_content_framework_items from anon, authenticated;
    grant select on public.eski_framework_items, public.eski_content_framework_items to authenticated;
  else
    drop table public.content_framework_items;
    drop table public.framework_items;
  end if;
end $$;

-- ───────────── Uzman rolü: editör yetkisi + eşleştirme onayı ─────────────
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('teacher', 'editor', 'uzman', 'admin'));
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'editor', 'uzman') and status = 'active')
$$;
create or replace function public.is_reviewer() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'uzman') and status = 'active')
$$;

-- ───────────── Sürüm ve resmî kayıtlar ─────────────
create table public.curriculum_versions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 200),
  version text not null check (char_length(version) between 1 and 40),
  source_url text not null check (source_url ~ '^https://'),
  document_url text not null default '' check (document_url = '' or document_url ~ '^https://'),
  document_name text not null check (char_length(document_name) between 3 and 300),
  document_path text,
  document_sha256 text,
  publication_date date,
  accessed_at date not null default current_date,
  status text not null default 'taslak' check (status in ('taslak', 'aktif', 'arsiv')),
  notes text not null default '',
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (name, version)
);
create unique index curriculum_one_active on public.curriculum_versions (status) where status = 'aktif';

create table public.curriculum_age_groups (
  id uuid primary key default gen_random_uuid(),
  curriculum_version_id uuid not null references public.curriculum_versions(id) on delete cascade,
  code text not null check (code ~ '^\d{2}-\d{2}$'),
  name text not null,
  min_month integer not null,
  max_month integer not null check (max_month > min_month),
  unique (curriculum_version_id, code)
);
-- Alan becerileri (ör. TADB). "area" resmî programdaki alan adıdır (ör. Türkçe).
create table public.curriculum_domains (
  id uuid primary key default gen_random_uuid(),
  curriculum_version_id uuid not null references public.curriculum_versions(id) on delete cascade,
  code text not null check (code <> ''),
  area text not null check (area <> ''),
  name text not null check (name <> ''),
  description text not null default '',
  source_page integer check (source_page > 0),
  sort integer not null default 0,
  status text not null default 'bekliyor' check (status in ('bekliyor', 'dogrulandi', 'pasif')),
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  unique (curriculum_version_id, code)
);
create table public.curriculum_learning_outcomes (
  id uuid primary key default gen_random_uuid(),
  curriculum_version_id uuid not null references public.curriculum_versions(id) on delete cascade,
  domain_id uuid not null references public.curriculum_domains(id) on delete restrict,
  code text not null check (code <> ''),
  title text not null check (title <> ''),
  description text not null default '',
  source_page integer check (source_page > 0),
  explanation_page integer check (explanation_page > 0),
  sort integer not null default 0,
  status text not null default 'bekliyor' check (status in ('bekliyor', 'dogrulandi', 'pasif')),
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  unique (curriculum_version_id, code)
);
create index curriculum_outcome_domain_idx on public.curriculum_learning_outcomes (domain_id);
-- Resmî program bazı çıktıları yaşa göre farklı ifade eder; çıktının hangi yaşta yer aldığı ve o yaştaki metni burada durur.
create table public.curriculum_outcome_ages (
  id uuid primary key default gen_random_uuid(),
  outcome_id uuid not null references public.curriculum_learning_outcomes(id) on delete cascade,
  age_group_id uuid not null references public.curriculum_age_groups(id) on delete restrict,
  title text not null check (title <> ''),
  source_page integer check (source_page > 0),
  status text not null default 'bekliyor' check (status in ('bekliyor', 'dogrulandi', 'pasif')),
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  unique (outcome_id, age_group_id)
);
create table public.curriculum_process_components (
  id uuid primary key default gen_random_uuid(),
  curriculum_version_id uuid not null references public.curriculum_versions(id) on delete cascade,
  learning_outcome_id uuid not null references public.curriculum_learning_outcomes(id) on delete cascade,
  age_group_id uuid not null references public.curriculum_age_groups(id) on delete restrict,
  code text not null check (code <> ''),
  title text not null check (title <> ''),
  description text not null default '',
  source_page integer check (source_page > 0),
  sort integer not null default 0,
  status text not null default 'bekliyor' check (status in ('bekliyor', 'dogrulandi', 'pasif')),
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  unique (learning_outcome_id, age_group_id, code)
);
create index curriculum_component_version_idx on public.curriculum_process_components (curriculum_version_id);
-- Kavram, değer, sosyal-duygusal beceri, eğilim ve okuryazarlık aynı ağaç yapısındadır (beceri → alt beceri → gösterge).
create table public.curriculum_items (
  id uuid primary key default gen_random_uuid(),
  curriculum_version_id uuid not null references public.curriculum_versions(id) on delete cascade,
  kind text not null check (kind in ('kavram', 'deger', 'sosyal-duygusal', 'egilim', 'okuryazarlik')),
  parent_id uuid references public.curriculum_items(id) on delete cascade,
  code text not null default '',
  name text not null check (name <> ''),
  category text not null default '',
  description text not null default '',
  source_page integer check (source_page > 0),
  sort integer not null default 0,
  status text not null default 'bekliyor' check (status in ('bekliyor', 'dogrulandi', 'pasif')),
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  check (code <> '' or kind = 'kavram')
);
create unique index curriculum_item_code on public.curriculum_items (curriculum_version_id, kind, code) where code <> '';
create unique index curriculum_item_name on public.curriculum_items (curriculum_version_id, kind, category, name) where code = '';
create index curriculum_item_parent_idx on public.curriculum_items (parent_id);

-- İçe aktarma önce buraya düşer; yönetici onaylamadan müfredat tablolarına yazılmaz.
create table public.curriculum_imports (
  id uuid primary key default gen_random_uuid(),
  curriculum_version_id uuid not null references public.curriculum_versions(id) on delete cascade,
  file_name text not null default '',
  rows jsonb not null check (jsonb_typeof(rows) = 'array' and pg_column_size(rows) < 8000000),
  report jsonb not null default '{}'::jsonb,
  status text not null default 'onizleme' check (status in ('onizleme', 'uygulandi', 'iptal')),
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  applied_by uuid references public.profiles(id) on delete set null,
  applied_at timestamptz
);
create index curriculum_import_version_idx on public.curriculum_imports (curriculum_version_id, created_at desc);

-- ───────────── Eşleştirmeler: bir hedefin bir sürümdeki eşleştirme dosyası + satırları ─────────────
create table public.content_curriculum_sets (
  id uuid primary key default gen_random_uuid(),
  curriculum_version_id uuid not null references public.curriculum_versions(id) on delete restrict,
  content_id uuid references public.contents(id) on delete cascade,
  theme_id uuid references public.theme_packages(id) on delete cascade,
  game_slug text,
  status text not null default 'bekliyor' check (status in ('bekliyor', 'incelemede', 'onaylandi', 'revizyon')),
  note text not null default '',
  review_note text not null default '',
  mapped_by uuid references public.profiles(id) on delete set null,
  mapped_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  check (num_nonnulls(content_id, theme_id, game_slug) = 1),
  unique (curriculum_version_id, content_id), unique (curriculum_version_id, theme_id), unique (curriculum_version_id, game_slug)
);
create index content_curriculum_content_idx on public.content_curriculum_sets (content_id);
create index content_curriculum_theme_idx on public.content_curriculum_sets (theme_id);
create table public.content_curriculum_mappings (
  id uuid primary key default gen_random_uuid(),
  set_id uuid not null references public.content_curriculum_sets(id) on delete cascade,
  learning_outcome_id uuid references public.curriculum_learning_outcomes(id) on delete restrict,
  process_component_id uuid references public.curriculum_process_components(id) on delete restrict,
  item_id uuid references public.curriculum_items(id) on delete restrict,
  mapping_note text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (num_nonnulls(learning_outcome_id, process_component_id, item_id) = 1)
);
create unique index mapping_outcome_uq on public.content_curriculum_mappings (set_id, learning_outcome_id) where learning_outcome_id is not null;
create unique index mapping_component_uq on public.content_curriculum_mappings (set_id, process_component_id) where process_component_id is not null;
create unique index mapping_item_uq on public.content_curriculum_mappings (set_id, item_id) where item_id is not null;
create index mapping_outcome_idx on public.content_curriculum_mappings (learning_outcome_id);
create index mapping_component_idx on public.content_curriculum_mappings (process_component_id);
create index mapping_item_idx on public.content_curriculum_mappings (item_id);

alter table public.ai_usage_logs add column curriculum_version_id uuid references public.curriculum_versions(id) on delete set null;
alter table public.ai_usage_logs add column outcome_codes text[] not null default '{}';

-- ───────────── Yetkiler ve RLS ─────────────
do $$ declare t text; begin
  foreach t in array array['curriculum_versions','curriculum_age_groups','curriculum_domains','curriculum_learning_outcomes','curriculum_outcome_ages',
    'curriculum_process_components','curriculum_items','curriculum_imports','content_curriculum_sets','content_curriculum_mappings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    if t <> 'curriculum_imports' then execute format('grant select on public.%I to anon, authenticated', t); end if;
  end loop;
end $$;
create or replace function public.curriculum_public(v uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.curriculum_versions where id = v and status <> 'taslak')
$$;
create policy "read" on public.curriculum_versions for select using (status <> 'taslak' or (select public.is_staff()));
create policy "read" on public.curriculum_age_groups for select using (public.curriculum_public(curriculum_version_id) or (select public.is_staff()));
do $$ declare t text; begin
  foreach t in array array['curriculum_domains','curriculum_learning_outcomes','curriculum_process_components','curriculum_items'] loop
    execute format('create policy "read" on public.%I for select using ((status = ''dogrulandi'' and public.curriculum_public(curriculum_version_id)) or (select public.is_staff()))', t);
  end loop;
end $$;
create policy "read" on public.curriculum_outcome_ages for select using ((select public.is_staff()) or (status = 'dogrulandi' and exists (select 1 from public.curriculum_learning_outcomes o where o.id = outcome_id)));

-- Resmî kayıtları yalnızca yönetici yazar. status/verified_* kolonlarına doğrudan yazılamaz; doğrulama fonksiyonla yapılır.
grant insert (name, version, source_url, document_url, document_name, document_path, document_sha256, publication_date, accessed_at, notes),
  update (name, version, source_url, document_url, document_name, document_path, document_sha256, publication_date, accessed_at, notes) on public.curriculum_versions to authenticated;
grant insert (curriculum_version_id, code, name, min_month, max_month), update (name, min_month, max_month) on public.curriculum_age_groups to authenticated;
grant insert (curriculum_version_id, code, area, name, description, source_page, sort), update (code, area, name, description, source_page, sort) on public.curriculum_domains to authenticated;
grant insert (curriculum_version_id, domain_id, code, title, description, source_page, explanation_page, sort),
  update (domain_id, code, title, description, source_page, explanation_page, sort) on public.curriculum_learning_outcomes to authenticated;
grant insert (outcome_id, age_group_id, title, source_page), update (title, source_page) on public.curriculum_outcome_ages to authenticated;
grant insert (curriculum_version_id, learning_outcome_id, age_group_id, code, title, description, source_page, sort),
  update (code, title, description, source_page, sort) on public.curriculum_process_components to authenticated;
grant insert (curriculum_version_id, kind, parent_id, code, name, category, description, source_page, sort),
  update (parent_id, code, name, category, description, source_page, sort) on public.curriculum_items to authenticated;
grant select, insert (curriculum_version_id, file_name, rows, report) on public.curriculum_imports to authenticated;
do $$ declare t text; begin
  foreach t in array array['curriculum_versions','curriculum_age_groups','curriculum_domains','curriculum_learning_outcomes','curriculum_outcome_ages','curriculum_process_components','curriculum_items'] loop
    execute format('grant delete on public.%I to authenticated', t);
    execute format('create policy "admin insert" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "admin update" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "admin delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end $$;
create policy "admin read" on public.curriculum_imports for select to authenticated using ((select public.is_admin()));
create policy "admin insert" on public.curriculum_imports for insert to authenticated with check ((select public.is_admin()));

-- Eşleştirmeleri öğretmen yalnızca onaylıysa ve hedefi görebiliyorsa okur; yazma yalnızca fonksiyonlarla.
create policy "read" on public.content_curriculum_sets for select using ((select public.is_staff()) or (
  status = 'onaylandi' and public.curriculum_public(curriculum_version_id)
  and (game_slug is not null or exists (select 1 from public.contents c where c.id = content_id) or exists (select 1 from public.theme_packages t where t.id = theme_id))));
create policy "read" on public.content_curriculum_mappings for select using (exists (select 1 from public.content_curriculum_sets s where s.id = set_id));

-- ───────────── Tetikleyiciler ─────────────
create trigger touch before update on public.curriculum_versions for each row execute function public.touch_updated_at();
-- Doğrulanmış bir resmî metin değişirse yeniden doğrulama ister.
create or replace function public.curriculum_record_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare meta text[] := array['status', 'verified_by', 'verified_at', 'sort'];
begin
  if to_jsonb(new) -> 'curriculum_version_id' is distinct from to_jsonb(old) -> 'curriculum_version_id' then raise exception 'SURUM_DEGISMEZ'; end if;
  if new.status = 'dogrulandi' and to_jsonb(new) - meta is distinct from to_jsonb(old) - meta then
    new.status := 'bekliyor'; new.verified_by := null; new.verified_at := null;
  end if;
  return new;
end $$;
-- Yayımlanmış sürümden kayıt silinmez, pasife alınır. Taslak silinebilir.
create or replace function public.curriculum_delete_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if tg_table_name = 'curriculum_versions' then
    if old.status <> 'taslak' then raise exception 'SURUM_SILINEMEZ'; end if;
    return old;
  elsif tg_table_name = 'curriculum_outcome_ages' then select curriculum_version_id into v from public.curriculum_learning_outcomes where id = old.outcome_id;
  else v := old.curriculum_version_id; end if;
  if exists (select 1 from public.curriculum_versions where id = v and status <> 'taslak') then raise exception 'SURUM_SILINEMEZ'; end if;
  return old;
end $$;
do $$ declare t text; begin
  foreach t in array array['curriculum_domains','curriculum_learning_outcomes','curriculum_outcome_ages','curriculum_process_components','curriculum_items'] loop
    execute format('create trigger guard before update on public.%I for each row execute function public.curriculum_record_guard()', t);
  end loop;
  foreach t in array array['curriculum_versions','curriculum_age_groups','curriculum_domains','curriculum_learning_outcomes','curriculum_outcome_ages','curriculum_process_components','curriculum_items'] loop
    execute format('create trigger no_delete before delete on public.%I for each row execute function public.curriculum_delete_guard()', t);
  end loop;
end $$;

-- Bağlı kayıtlar aynı sürümden olmalı.
create or replace function public.curriculum_same_version() returns trigger
language plpgsql security definer set search_path = '' as $$
declare ok boolean := true;
begin
  if tg_table_name = 'curriculum_learning_outcomes' then
    ok := exists (select 1 from public.curriculum_domains d where d.id = new.domain_id and d.curriculum_version_id = new.curriculum_version_id);
  elsif tg_table_name = 'curriculum_process_components' then
    ok := exists (select 1 from public.curriculum_learning_outcomes o where o.id = new.learning_outcome_id and o.curriculum_version_id = new.curriculum_version_id)
      and exists (select 1 from public.curriculum_age_groups a where a.id = new.age_group_id and a.curriculum_version_id = new.curriculum_version_id);
  elsif tg_table_name = 'curriculum_outcome_ages' then
    ok := exists (select 1 from public.curriculum_learning_outcomes o join public.curriculum_age_groups a using (curriculum_version_id) where o.id = new.outcome_id and a.id = new.age_group_id);
  elsif new.parent_id is not null then
    ok := new.parent_id <> new.id and exists (select 1 from public.curriculum_items p where p.id = new.parent_id and p.curriculum_version_id = new.curriculum_version_id and p.kind = new.kind);
  end if;
  if not ok then raise exception 'SURUM_UYUSMUYOR'; end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['curriculum_learning_outcomes','curriculum_outcome_ages','curriculum_process_components','curriculum_items'] loop
    execute format('create trigger same_version before insert or update on public.%I for each row execute function public.curriculum_same_version()', t);
  end loop;
end $$;

-- İçeriğin yaş grubu değişirse onay düşer: yeni yaş için uzman yeniden bakmalıdır.
create or replace function public.content_age_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.content_curriculum_sets set status = 'bekliyor', reviewed_by = null, reviewed_at = null,
    review_note = 'İçeriğin yaş grubu değişti; eşleştirme yeniden incelenmeli.'
    where content_id = new.id and status in ('onaylandi', 'incelemede');
  return null;
end $$;
create trigger curriculum_age after update of age_groups on public.contents
  for each row when (old.age_groups is distinct from new.age_groups) execute function public.content_age_changed();

-- Denetim kaydı: toplu işlemler tek özet satırı yazar.
create or replace function public.write_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r jsonb; o jsonb; diff jsonb := '{}'::jsonb;
begin
  if current_setting('mf.toplu', true) = '1' then return null; end if;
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
  foreach t in array array['curriculum_versions','curriculum_age_groups','curriculum_domains','curriculum_learning_outcomes','curriculum_outcome_ages',
    'curriculum_process_components','curriculum_items','content_curriculum_sets'] loop
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function public.write_audit()', t);
  end loop;
end $$;

-- ───────────── Aktarım ─────────────
-- Satır: {tur, kod, ad, ust, yas, alan, kategori, aciklama, sayfa, aciklama_sayfasi}. Var olan kayıt silinmez;
-- değişen metin "bekliyor" durumuna düşer, aynı kalan doğrulanmış kayda dokunulmaz.
create or replace function public.curriculum_apply(p_version uuid, p_rows jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare r record; n integer := 0; pid uuid; oid uuid; aid uuid;
begin
  perform set_config('mf.toplu', '1', true);
  for r in
    select x.ord::integer ord, x.v ->> 'tur' tur, coalesce(x.v ->> 'kod', '') kod, x.v ->> 'ad' ad, coalesce(x.v ->> 'ust', '') ust, coalesce(x.v ->> 'yas', '') yas,
      coalesce(x.v ->> 'alan', '') alan, coalesce(x.v ->> 'kategori', '') kategori, coalesce(x.v ->> 'aciklama', '') aciklama,
      (x.v ->> 'sayfa')::integer sayfa, (x.v ->> 'aciklama_sayfasi')::integer asayfa
    from jsonb_array_elements(p_rows) with ordinality x(v, ord)
    order by array_position(array['yas-grubu', 'alan-becerisi', 'ogrenme-ciktisi', 'surec-bileseni'], x.v ->> 'tur') nulls last,
      (coalesce(x.v ->> 'yas', '') <> ''), array_length(string_to_array(coalesce(x.v ->> 'kod', ''), '.'), 1), x.ord
  loop
    n := n + 1; pid := null; oid := null; aid := null;
    if r.yas <> '' then
      select id into aid from public.curriculum_age_groups where curriculum_version_id = p_version and code = r.yas;
      if aid is null then raise exception 'SATIR %: yaş grubu bulunamadı (%)', r.ord, r.yas; end if;
    end if;
    if r.tur = 'yas-grubu' then
      insert into public.curriculum_age_groups as t (curriculum_version_id, code, name, min_month, max_month)
      values (p_version, r.kod, r.ad, split_part(r.kod, '-', 1)::integer, split_part(r.kod, '-', 2)::integer)
      on conflict (curriculum_version_id, code) do update set name = excluded.name where t.name <> excluded.name;
    elsif r.tur = 'alan-becerisi' then
      insert into public.curriculum_domains as t (curriculum_version_id, code, area, name, description, source_page, sort)
      values (p_version, r.kod, r.alan, r.ad, r.aciklama, r.sayfa, r.ord)
      on conflict (curriculum_version_id, code) do update set area = excluded.area, name = excluded.name,
        description = coalesce(nullif(excluded.description, ''), t.description), source_page = coalesce(excluded.source_page, t.source_page), sort = excluded.sort;
    elsif r.tur = 'ogrenme-ciktisi' and r.yas = '' then
      select id into pid from public.curriculum_domains where curriculum_version_id = p_version and code = r.ust;
      if pid is null then raise exception 'SATIR %: alan becerisi bulunamadı (%)', r.ord, r.ust; end if;
      insert into public.curriculum_learning_outcomes as t (curriculum_version_id, domain_id, code, title, description, source_page, explanation_page, sort)
      values (p_version, pid, r.kod, r.ad, r.aciklama, r.sayfa, r.asayfa, r.ord)
      on conflict (curriculum_version_id, code) do update set domain_id = excluded.domain_id, title = excluded.title,
        description = coalesce(nullif(excluded.description, ''), t.description), source_page = coalesce(excluded.source_page, t.source_page),
        explanation_page = coalesce(excluded.explanation_page, t.explanation_page), sort = excluded.sort;
    elsif r.tur in ('ogrenme-ciktisi', 'surec-bileseni') then
      select id into oid from public.curriculum_learning_outcomes where curriculum_version_id = p_version and code = case when r.tur = 'surec-bileseni' then r.ust else r.kod end;
      if oid is null or aid is null then raise exception 'SATIR %: öğrenme çıktısı veya yaş grubu bulunamadı', r.ord; end if;
      if r.tur = 'ogrenme-ciktisi' then
        insert into public.curriculum_outcome_ages as t (outcome_id, age_group_id, title, source_page) values (oid, aid, r.ad, r.sayfa)
        on conflict (outcome_id, age_group_id) do update set title = excluded.title, source_page = coalesce(excluded.source_page, t.source_page)
          where (t.title, t.source_page) is distinct from (excluded.title, coalesce(excluded.source_page, t.source_page));
      else
        insert into public.curriculum_process_components as t (curriculum_version_id, learning_outcome_id, age_group_id, code, title, description, source_page, sort)
        values (p_version, oid, aid, r.kod, r.ad, r.aciklama, r.sayfa, r.ord)
        on conflict (learning_outcome_id, age_group_id, code) do update set title = excluded.title,
          description = coalesce(nullif(excluded.description, ''), t.description), source_page = coalesce(excluded.source_page, t.source_page), sort = excluded.sort;
      end if;
    elsif r.tur in ('kavram', 'deger', 'sosyal-duygusal', 'egilim', 'okuryazarlik') then
      if r.ust <> '' then
        select id into pid from public.curriculum_items where curriculum_version_id = p_version and kind = r.tur and code = r.ust;
        if pid is null then raise exception 'SATIR %: üst kayıt bulunamadı (%)', r.ord, r.ust; end if;
      end if;
      if r.kod <> '' then
        insert into public.curriculum_items as t (curriculum_version_id, kind, parent_id, code, name, category, description, source_page, sort)
        values (p_version, r.tur, pid, r.kod, r.ad, r.kategori, r.aciklama, r.sayfa, r.ord)
        on conflict (curriculum_version_id, kind, code) where code <> '' do update set parent_id = excluded.parent_id, name = excluded.name, category = coalesce(nullif(excluded.category, ''), t.category),
          description = coalesce(nullif(excluded.description, ''), t.description), source_page = coalesce(excluded.source_page, t.source_page), sort = excluded.sort;
      else
        insert into public.curriculum_items as t (curriculum_version_id, kind, name, category, description, source_page, sort)
        values (p_version, r.tur, r.ad, r.kategori, r.aciklama, r.sayfa, r.ord)
        on conflict (curriculum_version_id, kind, category, name) where code = '' do update set
          description = coalesce(nullif(excluded.description, ''), t.description), source_page = coalesce(excluded.source_page, t.source_page), sort = excluded.sort;
      end if;
    else raise exception 'SATIR %: bilinmeyen tür (%)', r.ord, r.tur;
    end if;
  end loop;
  perform set_config('mf.toplu', '', true);
  return n;
end $$;

create or replace function public.curriculum_apply_import(p_import uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare i public.curriculum_imports; n integer;
begin
  if not public.is_admin() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  select * into i from public.curriculum_imports where id = p_import for update;
  if not found or i.status <> 'onizleme' then raise exception 'AKTARIM_KAPALI'; end if;
  if exists (select 1 from public.curriculum_versions where id = i.curriculum_version_id and status = 'arsiv') then raise exception 'SURUM_ARSIV'; end if;
  n := public.curriculum_apply(i.curriculum_version_id, i.rows);
  update public.curriculum_imports set status = 'uygulandi', applied_by = auth.uid(), applied_at = now() where id = p_import;
  insert into public.audit_logs (actor_id, action, entity, entity_id, meta)
    values (auth.uid(), 'insert', 'curriculum_imports', i.curriculum_version_id::text, jsonb_build_object('satir', n, 'dosya', i.file_name));
  return n;
end $$;
create or replace function public.curriculum_cancel_import(p_import uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  update public.curriculum_imports set status = 'iptal' where id = p_import and status = 'onizleme';
end $$;

-- Bir sürümün bütün kayıtları tek düz listede; çağıranın RLS yetkisiyle okunur.
create or replace function public.curriculum_dump(p_version uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.sira, x.sort, x.kod), '[]'::jsonb) from (
    select 1 sira, 0 sort, 'yas-grubu' tur, id, code kod, name ad, '' ust, '' yas, '' alan, '' kategori, '' aciklama, null::integer sayfa, null::integer aciklama_sayfasi, 'dogrulandi' durum
      from public.curriculum_age_groups where curriculum_version_id = p_version
    union all select 2, sort, 'alan-becerisi', id, code, name, '', '', area, '', description, source_page, null, status from public.curriculum_domains where curriculum_version_id = p_version
    union all select 3, o.sort, 'ogrenme-ciktisi', o.id, o.code, o.title, d.code, '', '', '', o.description, o.source_page, o.explanation_page, o.status
      from public.curriculum_learning_outcomes o join public.curriculum_domains d on d.id = o.domain_id where o.curriculum_version_id = p_version
    union all select 4, o.sort, 'ogrenme-ciktisi', g.id, o.code, g.title, '', a.code, '', '', '', g.source_page, null, g.status
      from public.curriculum_outcome_ages g join public.curriculum_learning_outcomes o on o.id = g.outcome_id join public.curriculum_age_groups a on a.id = g.age_group_id where o.curriculum_version_id = p_version
    union all select 5, c.sort, 'surec-bileseni', c.id, c.code, c.title, o.code, a.code, '', '', c.description, c.source_page, null, c.status
      from public.curriculum_process_components c join public.curriculum_learning_outcomes o on o.id = c.learning_outcome_id join public.curriculum_age_groups a on a.id = c.age_group_id where c.curriculum_version_id = p_version
    union all select 6, i.sort, i.kind, i.id, i.code, i.name, coalesce(p.code, ''), '', '', i.category, i.description, i.source_page, null, i.status
      from public.curriculum_items i left join public.curriculum_items p on p.id = i.parent_id where i.curriculum_version_id = p_version) x
$$;

-- ───────────── Doğrulama ve sürüm durumu ─────────────
create or replace function public.curriculum_verify(p_kind text, p_ids uuid[], p_status text) returns integer
language plpgsql security definer set search_path = '' as $$
declare t text; n integer;
begin
  if not public.is_admin() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  if p_status not in ('bekliyor', 'dogrulandi', 'pasif') then raise exception 'GECERSIZ_DURUM'; end if;
  t := case p_kind when 'alan-becerisi' then 'curriculum_domains' when 'ogrenme-ciktisi' then 'curriculum_learning_outcomes'
    when 'cikti-yas' then 'curriculum_outcome_ages'     when 'surec-bileseni' then 'curriculum_process_components' else 'curriculum_items' end;
  perform set_config('mf.toplu', '1', true);
  execute format('update public.%I set status = $1, verified_by = case when $1 = ''dogrulandi'' then auth.uid() end, verified_at = case when $1 = ''dogrulandi'' then now() end
    where id = any ($2) and status <> $1', t) using p_status, p_ids;
  get diagnostics n = row_count;
  perform set_config('mf.toplu', '', true);
  if n > 0 then insert into public.audit_logs (actor_id, action, entity, entity_id, meta)
    values (auth.uid(), 'update', t, case when n = 1 then p_ids[1]::text else n || ' kayıt' end, jsonb_build_object('status', jsonb_build_object('yeni', p_status), 'adet', n)); end if;
  return n;
end $$;
create or replace function public.curriculum_set_version_status(p_version uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  if p_status = 'aktif' then
    if not exists (select 1 from public.curriculum_learning_outcomes where curriculum_version_id = p_version and status = 'dogrulandi') then raise exception 'DOGRULANMIS_CIKTI_YOK'; end if;
    update public.curriculum_versions set status = 'arsiv' where status = 'aktif' and id <> p_version;
  elsif p_status <> 'arsiv' then raise exception 'GECERSIZ_DURUM'; end if;
  update public.curriculum_versions set status = p_status where id = p_version and status <> p_status;
end $$;

-- ───────────── Eşleştirme: kaydet, incele, yeni sürüme taşı ─────────────
create or replace function public.curriculum_save_mapping(p_kind text, p_ref text, p_version uuid, p_outcomes uuid[], p_components uuid[], p_items uuid[], p_note text, p_submit boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare s public.content_curriculum_sets; cid uuid; tid uuid; g text; outs uuid[]; changed boolean := false; n integer;
begin
  if not public.is_staff() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  if p_kind = 'icerik' then select id into cid from public.contents where id = p_ref::uuid;
  elsif p_kind = 'tema' then select id into tid from public.theme_packages where id = p_ref::uuid;
  elsif p_kind = 'oyun' then g := nullif(p_ref, ''); end if;
  if num_nonnulls(cid, tid, g) <> 1 then raise exception 'HEDEF_YOK'; end if;
  if not exists (select 1 from public.curriculum_versions where id = p_version and status <> 'arsiv') then raise exception 'SURUM_ARSIV'; end if;
  -- Süreç bileşeni seçildiyse ait olduğu çıktı da eşleştirilir.
  select coalesce(array_agg(distinct x), '{}') into outs from (select unnest(p_outcomes) x union select learning_outcome_id from public.curriculum_process_components where id = any (p_components)) q where x is not null;
  if (select count(*) from public.curriculum_learning_outcomes where id = any (outs) and curriculum_version_id = p_version and status <> 'pasif') <> cardinality(outs)
    or (select count(*) from public.curriculum_process_components where id = any (p_components) and curriculum_version_id = p_version and status <> 'pasif') <> (select count(distinct x) from unnest(p_components) x)
    or (select count(*) from public.curriculum_items where id = any (p_items) and curriculum_version_id = p_version and status <> 'pasif') <> (select count(distinct x) from unnest(p_items) x)
  then raise exception 'SURUM_UYUSMUYOR'; end if;
  select * into s from public.content_curriculum_sets where curriculum_version_id = p_version
    and (content_id = cid or theme_id = tid or game_slug = g) for update;
  if cardinality(outs) + cardinality(p_items) = 0 then
    if s.id is not null then delete from public.content_curriculum_sets where id = s.id; end if;
    return null;
  end if;
  if s.id is null then
    insert into public.content_curriculum_sets (curriculum_version_id, content_id, theme_id, game_slug, note, mapped_by)
      values (p_version, cid, tid, g, p_note, auth.uid()) returning * into s;
    changed := true;
  end if;
  delete from public.content_curriculum_mappings where set_id = s.id and not (coalesce(learning_outcome_id = any (outs), false) or coalesce(process_component_id = any (p_components), false) or coalesce(item_id = any (p_items), false));
  get diagnostics n = row_count; changed := changed or n > 0;
  insert into public.content_curriculum_mappings (set_id, learning_outcome_id, created_by) select s.id, x, auth.uid() from unnest(outs) x on conflict do nothing;
  get diagnostics n = row_count; changed := changed or n > 0;
  insert into public.content_curriculum_mappings (set_id, process_component_id, created_by) select s.id, x, auth.uid() from unnest(p_components) x on conflict do nothing;
  get diagnostics n = row_count; changed := changed or n > 0;
  insert into public.content_curriculum_mappings (set_id, item_id, created_by) select s.id, x, auth.uid() from unnest(p_items) x on conflict do nothing;
  get diagnostics n = row_count; changed := changed or n > 0;
  if changed then
    update public.content_curriculum_sets set status = case when p_submit then 'incelemede' else 'bekliyor' end, note = p_note, mapped_by = auth.uid(), mapped_at = now(), reviewed_by = null, reviewed_at = null, review_note = '' where id = s.id;
  else
    update public.content_curriculum_sets set note = p_note, status = case when p_submit and status in ('bekliyor', 'revizyon') then 'incelemede' else status end where id = s.id;
  end if;
  return s.id;
end $$;

create or replace function public.curriculum_review(p_set uuid, p_decision text, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.content_curriculum_sets;
begin
  if not public.is_reviewer() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  select * into s from public.content_curriculum_sets where id = p_set for update;
  if not found then raise exception 'HEDEF_YOK'; end if;
  if p_decision = 'onaylandi' then
    if s.status <> 'incelemede' then raise exception 'INCELEMEDE_DEGIL'; end if;
    if not exists (select 1 from public.curriculum_versions where id = s.curriculum_version_id and status = 'aktif') then raise exception 'SURUM_AKTIF_DEGIL'; end if;
    if not exists (select 1 from public.content_curriculum_mappings where set_id = p_set) or exists (
      select 1 from public.content_curriculum_mappings m
        left join public.curriculum_learning_outcomes o on o.id = m.learning_outcome_id
        left join public.curriculum_process_components c on c.id = m.process_component_id
        left join public.curriculum_items i on i.id = m.item_id
      where m.set_id = p_set and coalesce(o.status, c.status, i.status) <> 'dogrulandi') then raise exception 'KAYIT_DOGRULANMAMIS'; end if;
  elsif p_decision = 'revizyon' then
    if char_length(btrim(p_note)) < 3 then raise exception 'NOT_GEREKLI'; end if;
  else raise exception 'GECERSIZ_DURUM'; end if;
  update public.content_curriculum_sets set status = p_decision, review_note = p_note, reviewed_by = auth.uid(), reviewed_at = now() where id = p_set;
end $$;

-- Eski sürümdeki eşleştirmeyi kodlarına göre yeni sürüme TASLAK olarak taşır; eskisi kalır, onay taşınmaz.
create or replace function public.curriculum_carry(p_set uuid, p_version uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare s public.content_curriculum_sets; n uuid; total integer; moved integer;
begin
  if not public.is_staff() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  select * into s from public.content_curriculum_sets where id = p_set;
  if not found or s.curriculum_version_id = p_version then raise exception 'HEDEF_YOK'; end if;
  if not exists (select 1 from public.curriculum_versions where id = p_version and status <> 'arsiv') then raise exception 'SURUM_ARSIV'; end if;
  insert into public.content_curriculum_sets (curriculum_version_id, content_id, theme_id, game_slug, note, mapped_by)
    values (p_version, s.content_id, s.theme_id, s.game_slug, s.note, auth.uid()) on conflict do nothing returning id into n;
  if n is null then raise exception 'ZATEN_VAR'; end if;
  select count(*) into total from public.content_curriculum_mappings where set_id = p_set;
  insert into public.content_curriculum_mappings (set_id, learning_outcome_id, process_component_id, item_id, mapping_note, created_by)
  select n, o2.id, c2.id, i2.id, m.mapping_note, auth.uid() from public.content_curriculum_mappings m
    left join public.curriculum_learning_outcomes o1 on o1.id = m.learning_outcome_id
    left join public.curriculum_learning_outcomes o2 on o2.curriculum_version_id = p_version and o2.code = o1.code and o2.status <> 'pasif'
    left join public.curriculum_process_components c1 on c1.id = m.process_component_id
    left join public.curriculum_learning_outcomes co1 on co1.id = c1.learning_outcome_id
    left join public.curriculum_age_groups a1 on a1.id = c1.age_group_id
    left join public.curriculum_learning_outcomes co2 on co2.curriculum_version_id = p_version and co2.code = co1.code
    left join public.curriculum_age_groups a2 on a2.curriculum_version_id = p_version and a2.code = a1.code
    left join public.curriculum_process_components c2 on c2.learning_outcome_id = co2.id and c2.age_group_id = a2.id and c2.code = c1.code and c2.status <> 'pasif'
    left join public.curriculum_items i1 on i1.id = m.item_id
    left join public.curriculum_items i2 on i2.curriculum_version_id = p_version and i2.kind = i1.kind and i2.code = i1.code and (i1.code <> '' or (i2.name = i1.name and i2.category = i1.category)) and i2.status <> 'pasif'
  where m.set_id = p_set and num_nonnulls(o2.id, c2.id, i2.id) = 1;
  get diagnostics moved = row_count;
  update public.content_curriculum_sets set review_note = 'Önceki sürümden taşındı, yeniden incelenmeli.' || case when moved < total then ' ' || (total - moved) || ' öğenin yeni sürümde karşılığı bulunamadı.' else '' end where id = n;
  return total - moved;
end $$;

-- Öğretmen araması: etkin sürümde onaylı eşleştirmesi olan hedefler. Boş ölçüt yok sayılır.
create or replace function public.curriculum_targets(p_outcomes uuid[], p_domain uuid, p_items uuid[]) returns table (content_id uuid, theme_id uuid, game_slug text)
language sql stable security invoker set search_path = '' as $$
  select s.content_id, s.theme_id, s.game_slug from public.content_curriculum_sets s
    join public.curriculum_versions v on v.id = s.curriculum_version_id and v.status = 'aktif'
  where s.status = 'onaylandi'
    and (cardinality(p_outcomes) = 0 or exists (select 1 from public.content_curriculum_mappings m join public.curriculum_learning_outcomes o on o.id = m.learning_outcome_id and o.status = 'dogrulandi' where m.set_id = s.id and o.id = any (p_outcomes)))
    and (p_domain is null or exists (select 1 from public.content_curriculum_mappings m join public.curriculum_learning_outcomes o on o.id = m.learning_outcome_id and o.status = 'dogrulandi' where m.set_id = s.id and o.domain_id = p_domain))
    -- Her seçilen öğe için kendisi ya da altındaki bir öğe eşleşmiş olmalı (ör. D1 seçilince D1.2.3 de bulunur).
    and not exists (select 1 from unnest(p_items) x where not exists (
      select 1 from public.content_curriculum_mappings m join public.curriculum_items i on i.id = m.item_id and i.status = 'dogrulandi'
        left join public.curriculum_items p on p.id = i.parent_id
      where m.set_id = s.id and x in (i.id, i.parent_id, p.parent_id)))
  order by s.reviewed_at desc
$$;

do $$ declare f text; begin
  foreach f in array array['is_reviewer()','curriculum_public(uuid)','curriculum_record_guard()','curriculum_delete_guard()','curriculum_same_version()','content_age_changed()',
    'curriculum_apply(uuid, jsonb)','curriculum_apply_import(uuid)','curriculum_cancel_import(uuid)','curriculum_dump(uuid)','curriculum_verify(text, uuid[], text)','curriculum_set_version_status(uuid, text)',
    'curriculum_save_mapping(text, text, uuid, uuid[], uuid[], uuid[], text, boolean)','curriculum_review(uuid, text, text)','curriculum_carry(uuid, uuid)','curriculum_targets(uuid[], uuid, uuid[])'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
    if f ~ '^(is_reviewer|curriculum_public|curriculum_dump|curriculum_targets)' then execute format('grant execute on function public.%s to anon, authenticated', f);
    elsif f ~ '^curriculum_(apply_import|cancel_import|verify|set_version_status|save_mapping|review|carry)\(' then execute format('grant execute on function public.%s to authenticated', f); end if;
  end loop;
end $$;

-- ───────────── Kaynak belgeler: özel alan ─────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('mufredat', 'mufredat', false, 26214400, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create policy "mf curriculum read" on storage.objects for select to authenticated using (bucket_id = 'mufredat' and (select public.is_staff()));
create policy "mf curriculum write" on storage.objects for insert to authenticated with check (bucket_id = 'mufredat' and (select public.is_admin()));
