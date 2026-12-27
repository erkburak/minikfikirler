-- minikfikirler.com — temel şema
create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;

-- ───────────── Yardımcılar ─────────────
create or replace function public.tr_fold(t text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select translate(lower(translate(coalesce(t, ''), 'İIÇĞÖŞÜ', 'iıçğöşü')), 'ıçğöşüâîû', 'icgosuaiu')
$$;

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

-- ───────────── Kullanıcılar ─────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '' check (char_length(full_name) <= 120),
  school_name text not null default '' check (char_length(school_name) <= 160),
  default_age_group text,
  show_info_on_pdf boolean not null default true,
  logo_path text,
  role text not null default 'teacher' check (role in ('teacher', 'editor', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  welcomed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_created_idx on public.profiles (created_at desc);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Rol asla istemci metadata'sından alınmaz.
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────── Üyelik ─────────────
create table public.membership_plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  price_kurus integer not null check (price_kurus > 0),
  interval_months integer not null default 1 check (interval_months between 1 and 24),
  is_active boolean not null default true,
  sort integer not null default 0
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  membership_plan_id uuid references public.membership_plans(id) on delete set null,
  status text not null default 'active' check (status in ('active', 'canceled', 'expired')),
  source text not null default 'payment' check (source in ('payment', 'admin')),
  current_period_start timestamptz not null default now(),
  current_period_end timestamptz not null,
  expiry_notice_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index subscriptions_end_idx on public.subscriptions (status, current_period_end);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  membership_plan_id uuid references public.membership_plans(id) on delete set null,
  provider text not null,
  provider_ref text not null,
  amount_kurus integer not null,
  currency text not null default 'TRY',
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  failure_reason text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, provider_ref)
);
create index payments_user_idx on public.payments (user_id, created_at desc);

-- ───────────── Yetki fonksiyonları ─────────────
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and status = 'active')
$$;
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'editor') and status = 'active')
$$;
create or replace function public.is_active_user() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'active')
$$;
create or replace function public.is_premium() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_staff() or (public.is_active_user() and exists (
    select 1 from public.subscriptions
    where user_id = auth.uid() and status in ('active', 'canceled') and current_period_end > now()))
$$;

-- ───────────── İçerik ─────────────
create table public.age_groups (
  id text primary key check (id ~ '^[0-9]{2}-[0-9]{2}$'),
  name text not null,
  sort integer not null default 0
);

create table public.content_categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.content_categories(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  section text not null check (section in ('etkinlikler', 'materyaller', 'planlar')),
  description text not null default '',
  sort integer not null default 0
);
create index content_categories_parent_idx on public.content_categories (parent_id);

create table public.theme_packages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  summary text not null default '',
  intro text not null default '',
  goals text[] not null default '{}',
  art text not null default 'gunes',
  color text not null default '#F6D6A8',
  game_slug text,
  is_published boolean not null default true,
  is_demo boolean not null default false,
  sort integer not null default 0,
  updated_at timestamptz not null default now()
);

create table public.contents (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null check (char_length(title) between 3 and 160),
  summary text not null default '',
  category_id uuid not null references public.content_categories(id) on delete restrict,
  theme_id uuid references public.theme_packages(id) on delete set null,
  theme_section text,
  skill_area text,
  material_type text not null default 'etkinlik',
  special_day text,
  age_groups text[] not null default '{}',
  tags text[] not null default '{}',
  duration_min integer check (duration_min between 1 and 480),
  is_premium boolean not null default true,
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  has_pdf boolean not null default true,
  status text not null default 'taslak'
    check (status in ('taslak', 'incelemede', 'uzman-kontrolunde', 'yayina-hazir', 'yayinda', 'arsivlendi')),
  cover jsonb not null default '{}'::jsonb,
  cover_path text,
  prepared_by text not null default '',
  reviewed_by text,
  reviewed_at timestamptz,
  license_note text not null default '',
  seo_title text,
  seo_description text,
  search_text text not null default '',
  published_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index contents_list_idx on public.contents (status, published_at desc);
create index contents_category_idx on public.contents (category_id);
create index contents_theme_idx on public.contents (theme_id);
create index contents_ages_idx on public.contents using gin (age_groups);
create index contents_tags_idx on public.contents using gin (tags);
create index contents_search_idx on public.contents using gin (search_text extensions.gin_trgm_ops);

-- Asıl içerik ayrı tabloda: liste ve tanıtım bilgisi herkese açık, gövde yetkiye bağlı.
create table public.content_details (
  content_id uuid primary key references public.contents(id) on delete cascade,
  body jsonb not null default '{}'::jsonb,
  sheet jsonb
);

create table public.content_files (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.contents(id) on delete cascade,
  kind text not null default 'pdf' check (kind in ('pdf', 'pdf-sb')),
  path text not null,
  file_name text not null,
  size_bytes integer not null default 0,
  created_at timestamptz not null default now(),
  unique (content_id, kind)
);

create or replace function public.contents_before_write() returns trigger
language plpgsql security definer set search_path = '' as $$
declare c text; t text;
begin
  select coalesce(cc.name, '') || ' ' || coalesce(p.name, '') into c
    from public.content_categories cc left join public.content_categories p on p.id = cc.parent_id
    where cc.id = new.category_id;
  select name into t from public.theme_packages where id = new.theme_id;
  new.search_text := public.tr_fold(concat_ws(' ', new.title, new.summary, c, t, new.skill_area,
    new.material_type, new.special_day, array_to_string(new.tags, ' ')));
  if new.status = 'yayinda' and new.published_at is null then new.published_at := now(); end if;
  new.updated_at := now();
  return new;
end $$;
create trigger contents_write before insert or update on public.contents
  for each row execute function public.contents_before_write();

-- ───────────── Maarif Modeli eşleştirme ─────────────
create table public.framework_items (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('alan-becerisi', 'ogrenme-ciktisi', 'surec-bileseni', 'deger',
    'sosyal-duygusal', 'egilim', 'okuryazarlik', 'kavram')),
  parent_id uuid references public.framework_items(id) on delete set null,
  code text not null default '',
  name text not null,
  description text not null default '',
  source text not null default '',
  is_active boolean not null default true,
  sort integer not null default 0,
  unique (type, code, name)
);
create table public.content_framework_items (
  content_id uuid not null references public.contents(id) on delete cascade,
  item_id uuid not null references public.framework_items(id) on delete cascade,
  primary key (content_id, item_id)
);
create index content_framework_item_idx on public.content_framework_items (item_id);

-- ───────────── Öğretmenin çalışmaları ─────────────
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  type text not null check (type in ('gunluk', 'haftalik', 'aylik', 'merkez')),
  title text not null check (char_length(title) between 1 and 160),
  plan_date date not null default current_date,
  age_group text,
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 400000),
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index plans_user_idx on public.plans (user_id, updated_at desc);

create table public.user_designs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('calisma-kagidi', 'kart', 'pano')),
  title text not null check (char_length(title) between 1 and 160),
  data jsonb not null check (pg_column_size(data) < 1000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index user_designs_user_idx on public.user_designs (user_id, updated_at desc);

create table public.teacher_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  template text not null,
  title text not null check (char_length(title) between 1 and 160),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 200000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index teacher_documents_user_idx on public.teacher_documents (user_id, updated_at desc);

create table public.user_stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 200000),
  is_ai boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index user_stories_user_idx on public.user_stories (user_id, updated_at desc);

create table public.favorites (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  content_id uuid not null references public.contents(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, content_id)
);
create index favorites_content_idx on public.favorites (content_id);

create table public.content_views (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  content_id uuid not null references public.contents(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (user_id, content_id)
);
create index content_views_recent_idx on public.content_views (user_id, viewed_at desc);
create index content_views_content_idx on public.content_views (content_id);

create table public.downloads (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  content_id uuid references public.contents(id) on delete set null,
  title text not null default '',
  created_at timestamptz not null default now()
);
create index downloads_user_idx on public.downloads (user_id, created_at desc);
create index downloads_content_idx on public.downloads (content_id);

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null default '',
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- ───────────── Sistem ─────────────
create table public.system_settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);
-- Şifrelenmiş anahtarlar. Hiçbir istemci rolünün erişimi yoktur.
create table public.secret_settings (
  key text primary key,
  ciphertext text not null,
  hint text not null default '',
  updated_at timestamptz not null default now()
);
create table public.ai_provider_settings (
  provider text primary key check (provider in ('anthropic', 'openai', 'gemini')),
  model text not null default '',
  is_active boolean not null default false,
  input_price_usd numeric(10, 4) not null default 0,
  output_price_usd numeric(10, 4) not null default 0,
  updated_at timestamptz not null default now()
);
create unique index ai_one_active_provider on public.ai_provider_settings (is_active) where is_active;

create table public.ai_usage_logs (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles(id) on delete set null,
  feature text not null,
  provider text not null,
  model text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cost_usd numeric(12, 6) not null default 0,
  status text not null check (status in ('pending', 'ok', 'error')),
  error text,
  created_at timestamptz not null default now()
);
create index ai_usage_user_idx on public.ai_usage_logs (user_id, created_at desc);
create index ai_usage_created_idx on public.ai_usage_logs (created_at desc);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_entity_idx on public.audit_logs (entity, entity_id);

create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (key, window_start)
);

-- updated_at
do $$ declare t text; begin
  foreach t in array array['profiles','subscriptions','plans','user_designs','teacher_documents','user_stories',
    'system_settings','secret_settings','ai_provider_settings','theme_packages'] loop
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;
