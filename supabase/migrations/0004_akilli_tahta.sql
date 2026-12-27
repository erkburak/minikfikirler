-- Akıllı Tahta Merkezi: yönetilebilir oyun kataloğu, öğretmenin kendi oyunları, oyun favorileri ve dosyaları.
-- Var olan oyun eşleştirmeleri (content_curriculum_sets.game_slug) korunur; katalog aynı adresleri kullanır.

create table public.interactive_game_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text not null default '',
  art text not null default 'yildiz',
  color text not null default '#FCE9A9',
  related text[] not null default '{}', -- aynı kavramı çalışan içerik kategorilerinin adresleri
  sort integer not null default 0
);
create table public.interactive_games (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 120),
  summary text not null default '',
  instruction text not null default '',
  category_id uuid not null references public.interactive_game_categories(id) on delete restrict,
  engine text not null default 'ozel' check (engine in ('hazir', 'ozel')), -- hazir: kodla üretilen turlar, ozel: panelde hazırlanan
  age_groups text[] not null default '{}',
  skill_area text,
  duration_min integer check (duration_min between 1 and 120),
  difficulty text not null default 'ayarlanir' check (difficulty in ('ayarlanir', 'kolay', 'orta', 'zor')),
  is_premium boolean not null default true,
  status text not null default 'taslak' check (status in ('taslak', 'yayinda', 'arsivlendi')),
  art text not null default 'yildiz',
  color text not null default '#FCE9A9',
  tags text[] not null default '{}',
  guide jsonb not null default '{}'::jsonb check (pg_column_size(guide) < 60000),
  prepared_by text not null default '',
  license_note text not null default '',
  revision integer not null default 1,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index interactive_games_list_idx on public.interactive_games (status, sort);
create index interactive_games_category_idx on public.interactive_games (category_id);
-- Panelde hazırlanan oyunun soruları ayrı durur: premium oyunun verisi yetkisiz okunamaz.
create table public.interactive_game_data (
  game_id uuid primary key references public.interactive_games(id) on delete cascade,
  data jsonb not null check (pg_column_size(data) < 400000)
);
create table public.user_games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('hafiza', 'secme', 'esleme', 'gruplama', 'siralama', 'oruntu', 'sohbet')),
  title text not null check (char_length(title) between 1 and 160),
  age_group text,
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 400000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index user_games_user_idx on public.user_games (user_id, updated_at desc);
create table public.game_favorites (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  game_id uuid not null references public.interactive_games(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, game_id)
);
create index game_favorites_game_idx on public.game_favorites (game_id);

-- ───────────── Yetkiler ve RLS ─────────────
do $$ declare t text; begin
  foreach t in array array['interactive_game_categories','interactive_games','interactive_game_data','user_games','game_favorites'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
  foreach t in array array['interactive_game_categories','interactive_games','interactive_game_data'] loop
    execute format('grant select on public.%I to anon', t);
    execute format('create policy "staff insert" on public.%I for insert to authenticated with check ((select public.is_staff()))', t);
    execute format('create policy "staff update" on public.%I for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()))', t);
  end loop;
  foreach t in array array['user_games','game_favorites'] loop
    execute format('create policy "own" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and (select public.is_active_user()))', t);
  end loop;
end $$;
create or replace function public.can_open_game(gid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_staff() or exists (select 1 from public.interactive_games g where g.id = gid and g.status = 'yayinda' and (not g.is_premium or public.is_premium()))
$$;
create policy "read" on public.interactive_game_categories for select using (true);
create policy "staff delete" on public.interactive_game_categories for delete to authenticated using ((select public.is_staff()));
create policy "read" on public.interactive_games for select using (status = 'yayinda' or (select public.is_staff()));
-- Hazır oyunun kodu uygulamadadır; silinmez, arşivlenir.
create policy "admin delete" on public.interactive_games for delete to authenticated using (engine = 'ozel' and (select public.is_admin()));
create policy "read if allowed" on public.interactive_game_data for select using (public.can_open_game(game_id));

-- ───────────── Tetikleyiciler ─────────────
create trigger touch before update on public.user_games for each row execute function public.touch_updated_at();
create trigger free_limit before insert on public.user_games for each row execute function public.enforce_free_limit();
create or replace function public.game_before_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.slug <> old.slug or new.engine <> old.engine then raise exception 'OYUN_ADRESI_DEGISMEZ'; end if;
  new.updated_at := now();
  if to_jsonb(new) - array['updated_at', 'revision', 'sort'] is distinct from to_jsonb(old) - array['updated_at', 'revision', 'sort'] then new.revision := old.revision + 1; end if;
  return new;
end $$;
create trigger before_update before update on public.interactive_games for each row execute function public.game_before_update();
-- Yaş grubu veya soruları değişen oyunun uzman onayı düşer; silinen oyunun eşleştirmesi de silinir.
create or replace function public.game_mapping_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s text;
begin
  if tg_table_name = 'interactive_game_data' then
    select slug into s from public.interactive_games where id = new.game_id;
    update public.interactive_games set revision = revision + 1, updated_at = now() where id = new.game_id;
  else s := old.slug; end if;
  if tg_op = 'DELETE' then delete from public.content_curriculum_sets where game_slug = s; return null; end if;
  update public.content_curriculum_sets set status = 'bekliyor', reviewed_by = null, reviewed_at = null, review_note = 'Oyunun yaş grubu veya içeriği değişti; eşleştirme yeniden incelenmeli.'
    where game_slug = s and status in ('onaylandi', 'incelemede');
  return null;
end $$;
create trigger curriculum_age after update of age_groups on public.interactive_games for each row when (old.age_groups is distinct from new.age_groups) execute function public.game_mapping_guard();
create trigger curriculum_delete after delete on public.interactive_games for each row execute function public.game_mapping_guard();
create trigger curriculum_data after update of data on public.interactive_game_data for each row when (old.data is distinct from new.data) execute function public.game_mapping_guard();
do $$ declare t text; begin
  foreach t in array array['interactive_games','interactive_game_categories'] loop
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function public.write_audit()', t);
  end loop;
end $$;

-- Eşleştirme yalnızca katalogdaki bir oyuna yazılabilir. (Eski kayıtlar bozulmasın diye yabancı anahtar yerine tetikleyici.)
create or replace function public.game_mapping_target() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.interactive_games where slug = new.game_slug) then raise exception 'HEDEF_YOK'; end if;
  return new;
end $$;
create trigger game_target before insert or update of game_slug on public.content_curriculum_sets for each row when (new.game_slug is not null) execute function public.game_mapping_target();

-- Yayında olmayan oyunun onaylı eşleştirmesi öğretmene görünmez.
drop policy "read" on public.content_curriculum_sets;
create policy "read" on public.content_curriculum_sets for select using ((select public.is_staff()) or (
  status = 'onaylandi' and public.curriculum_public(curriculum_version_id)
  and (exists (select 1 from public.interactive_games g where g.slug = game_slug) or exists (select 1 from public.contents c where c.id = content_id) or exists (select 1 from public.theme_packages t where t.id = theme_id))));

do $$ begin
  revoke execute on function public.can_open_game(uuid), public.game_before_update(), public.game_mapping_guard(), public.game_mapping_target() from public, anon, authenticated;
  grant execute on function public.can_open_game(uuid) to anon, authenticated, service_role;
end $$;

-- ───────────── Oyun dosyaları: özel alan ─────────────
-- <kullanıcı>/<dosya>: öğretmenin kendi dosyası. yayin/<oyun>/<dosya>: panelde hazırlanan oyunun dosyası, oyunu açabilen okur.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('oyun-dosyalari', 'oyun-dosyalari', false, 3145728, array['image/png', 'image/jpeg', 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create policy "mf own game files" on storage.objects for all to authenticated
  using (bucket_id = 'oyun-dosyalari' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'oyun-dosyalari' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_active_user()));
create policy "mf staff game files" on storage.objects for all to authenticated
  using (bucket_id = 'oyun-dosyalari' and (storage.foldername(name))[1] = 'yayin' and (select public.is_staff()))
  with check (bucket_id = 'oyun-dosyalari' and (storage.foldername(name))[1] = 'yayin' and (select public.is_staff()));
create policy "mf read game files" on storage.objects for select
  using (bucket_id = 'oyun-dosyalari' and (storage.foldername(name))[1] = 'yayin' and exists (
    select 1 from public.interactive_games g where g.id::text = (storage.foldername(objects.name))[2] and public.can_open_game(g.id)));

update public.system_settings set value = value || '{"user_games": 3}'::jsonb where key = 'ucretsiz_limitler' and not value ? 'user_games';
