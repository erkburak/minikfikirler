-- Yapay Zekâ Etkinlik Stüdyosu: taslak → kontrol → uzman incelemesi → kütüphane (contents).
-- Etkinlik onaylandığında mevcut içerik kütüphanesine yazılır; ayrı bir yayın sistemi yoktur.

-- ───────────── Örnek (demo) içerik ücretli satılmaz ─────────────
select set_config('mf.toplu', '1', true);
update public.contents set is_premium = false where is_demo and is_premium;
update public.interactive_games set is_premium = false where engine = 'hazir' and is_premium;
select set_config('mf.toplu', '', true);
alter table public.contents add constraint ornek_ucretli_olamaz check (not (is_demo and is_premium));
alter table public.contents add column origin text not null default 'panel' check (origin in ('panel', 'studyo'));
alter table public.contents add column ai_assisted boolean not null default false;

insert into public.system_settings (key, value, is_public) values ('vitrin', '{"ornek_goster": true}'::jsonb, true) on conflict (key) do nothing;
update public.system_settings set value = value || '{"activities": 5}'::jsonb where key = 'ucretsiz_limitler' and not value ? 'activities';
/* Yönetici tek anahtarla başlangıç örneklerini siteden kaldırabilir; kayıtlar silinmez. */
create function public.demo_visible() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select (value ->> 'ornek_goster')::boolean from public.system_settings where key = 'vitrin'), true)
$$;
drop policy "read" on public.contents;
create policy "read" on public.contents for select using ((status = 'yayinda' and (not is_demo or (select public.demo_visible()))) or (select public.is_staff()));
drop policy "read" on public.theme_packages;
create policy "read" on public.theme_packages for select using ((is_published and (not is_demo or (select public.demo_visible()))) or (select public.is_staff()));
drop policy "read" on public.interactive_games;
create policy "read" on public.interactive_games for select using ((status = 'yayinda' and (engine <> 'hazir' or (select public.demo_visible()))) or (select public.is_staff()));
create or replace function public.can_open_content(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_staff() or exists (select 1 from public.contents c where c.id = cid and c.status = 'yayinda' and (not c.is_demo or public.demo_visible()) and (not c.is_premium or public.is_premium()))
$$;
create or replace function public.can_open_game(gid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_staff() or exists (select 1 from public.interactive_games g where g.id = gid and g.status = 'yayinda' and (g.engine <> 'hazir' or public.demo_visible()) and (not g.is_premium or public.is_premium()))
$$;

-- ───────────── Görseller ve kaynak/lisans kaydı ─────────────
create table public.content_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 200),
  source_url text not null default '' check (source_url = '' or source_url ~ '^https?://'),
  source_type text not null check (source_type in ('ozgun', 'lisansli', 'acik', 'yapay-zeka', 'ogretmen')),
  license_type text not null default '',
  commercial_use boolean not null default false,
  redistribution boolean not null default false,
  attribution_required boolean not null default false,
  license_evidence text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index content_sources_name on public.content_sources (name);
insert into public.content_sources (name, source_type, license_type, commercial_use, redistribution, notes) values
  ('Minik Fikirler özgün çizimleri', 'ozgun', 'Kendi eserimiz', true, true, 'Site ekibinin hazırladığı veya telif devri alınmış çizimler.'),
  ('Yapay zekâ ile üretilen görseller', 'yapay-zeka', 'Sağlayıcı koşullarına tabi', true, true, 'Kullanılan sağlayıcının güncel koşullarını denetleyin. Her görsel uzman bakışından sonra ortak kütüphaneye girer.'),
  ('Öğretmen yüklemesi', 'ogretmen', 'Öğretmen beyanı', true, true, 'Yükleyen, görselin kendisine ait olduğunu veya kullanım hakkı bulunduğunu beyan eder.');

create table public.visual_assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references public.profiles(id) on delete set null,
  path text not null unique check (path ~ '^g/[0-9a-f-]{36}/[0-9a-z-]+\.(png|jpg)$'),
  title text not null check (char_length(title) between 1 and 200),
  tags text[] not null default '{}',
  style text not null default 'cizgi' check (style in ('cizgi', 'renkli')),
  source_id uuid not null references public.content_sources(id) on delete restrict,
  attribution text not null default '',
  model text not null default '',
  status text not null default 'bekliyor' check (status in ('bekliyor', 'onaylandi', 'reddedildi')),
  search_text text not null default '',
  created_at timestamptz not null default now()
);
create index visual_assets_search on public.visual_assets using gin (search_text extensions.gin_trgm_ops);
create index visual_assets_user on public.visual_assets (user_id, created_at desc);
create function public.visual_before_write() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.search_text := btrim(public.tr_fold(concat_ws(' ', new.title, array_to_string(new.tags, ' '))));
  if auth.uid() is not null and not public.is_staff() then new.user_id := auth.uid(); new.status := case when tg_op = 'UPDATE' then old.status else 'bekliyor' end; end if;
  -- Ticari kullanım ve dağıtım hakkı olmayan görsel ortak kütüphaneye giremez.
  if new.status = 'onaylandi' and not exists (select 1 from public.content_sources s where s.id = new.source_id and s.commercial_use and s.redistribution
      and (not s.attribution_required or new.attribution <> '')) then raise exception 'LISANS_YETERSIZ'; end if;
  return new;
end $$;
create trigger before_write before insert or update on public.visual_assets for each row execute function public.visual_before_write();

-- ───────────── Etkinlikler ─────────────
create table public.ai_batches (
  id uuid primary key default gen_random_uuid(),
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  params jsonb not null,
  total integer not null check (total between 1 and 30),
  done integer not null default 0,
  failed integer not null default 0,
  estimate_usd numeric(12, 6) not null default 0,
  status text not null default 'suruyor' check (status in ('suruyor', 'bitti', 'iptal')),
  created_at timestamptz not null default now()
);
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 160),
  age_group text not null check (age_group in ('36-48', '48-60', '60-72')),
  skill_area text not null default '',
  category text not null check (category ~ '^[a-z0-9-]+$'),
  topic text not null default '' check (char_length(topic) <= 200),
  origin text not null default 'elle' check (origin in ('ai', 'elle')),
  form jsonb not null default '{}'::jsonb check (pg_column_size(form) < 20000),
  data jsonb not null check (pg_column_size(data) < 300000),
  curriculum_version_id uuid references public.curriculum_versions(id) on delete set null,
  quality jsonb not null default '{}'::jsonb,
  quality_score integer not null default 0 check (quality_score between 0 and 100),
  has_printable boolean not null default false,
  status text not null default 'taslak' check (status in ('taslak', 'kontrol-gecti', 'incelemede', 'duzeltme', 'onaylandi', 'yayinda', 'reddedildi', 'arsiv')),
  staff_made boolean not null default false,
  revision integer not null default 1,
  fingerprint text not null default '',
  search_text text not null default '',
  batch_id uuid references public.ai_batches(id) on delete set null,
  content_id uuid unique references public.contents(id) on delete set null,
  submitted_at timestamptz,
  review_note text not null default '',
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index activities_user_idx on public.activities (user_id, updated_at desc);
create index activities_status_idx on public.activities (status, submitted_at);
create index activities_fingerprint_idx on public.activities (user_id, fingerprint);
create index activities_search_idx on public.activities using gin (search_text extensions.gin_trgm_ops);

create table public.activity_versions (
  id bigint generated always as identity primary key,
  activity_id uuid not null references public.activities(id) on delete cascade,
  version_number integer not null,
  content_snapshot jsonb not null,
  changed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (activity_id, version_number)
);
create table public.expert_reviews (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  revision integer not null,
  reviewer_id uuid references public.profiles(id) on delete set null,
  pedagogical_score integer check (pedagogical_score between 1 and 5),
  age_appropriateness text not null check (age_appropriateness in ('uygun', 'uygun-degil')),
  safety_status text not null check (safety_status in ('uygun', 'uygun-degil')),
  curriculum_status text not null check (curriculum_status in ('uygun', 'uygun-degil', 'eslestirme-yok')),
  feedback text not null default '',
  approval_status text not null check (approval_status in ('onaylandi', 'duzeltme', 'reddedildi')),
  created_at timestamptz not null default now()
);
create index expert_reviews_activity on public.expert_reviews (activity_id, created_at desc);

alter table public.ai_usage_logs add column activity_id uuid references public.activities(id) on delete set null;
alter table public.ai_usage_logs add column prompt_version text not null default '';
alter table public.ai_provider_settings add column image_model text not null default '';
alter table public.ai_provider_settings add column image_price_usd numeric(10, 4) not null default 0;

-- Durumu, yayın bağını ve inceleme bilgisini yalnızca aşağıdaki fonksiyonlar değiştirebilir (mf.etkinlik).
create function public.activity_before_write() returns trigger
language plpgsql security definer set search_path = '' as $$
declare inner_call boolean := current_setting('mf.etkinlik', true) = '1';
begin
  new.search_text := public.tr_fold(concat_ws(' ', new.title, new.topic, new.data ->> 'description'));
  new.has_printable := coalesce(jsonb_array_length(case when jsonb_typeof(new.data -> 'printable_materials') = 'array' then new.data -> 'printable_materials' end), 0) > 0;
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.staff_made := public.is_staff(); new.revision := 1; new.content_id := null; new.submitted_at := null; new.reviewed_by := null; new.reviewed_at := null; new.review_note := '';
    if new.status not in ('taslak', 'kontrol-gecti', 'duzeltme') then raise exception 'GECERSIZ_DURUM'; end if;
    return new;
  end if;
  new.user_id := old.user_id; new.staff_made := old.staff_made; new.created_at := old.created_at;
  if new.data is distinct from old.data or new.title is distinct from old.title or new.age_group is distinct from old.age_group or new.category is distinct from old.category or new.skill_area is distinct from old.skill_area then new.revision := old.revision + 1; else new.revision := old.revision; end if;
  if inner_call then return new; end if;
  if old.status = 'incelemede' and not public.is_staff() then raise exception 'INCELEMEDE_DEGISMEZ'; end if;
  new.content_id := old.content_id; new.submitted_at := old.submitted_at; new.reviewed_by := old.reviewed_by; new.reviewed_at := old.reviewed_at; new.review_note := old.review_note;
  if new.revision = old.revision then new.status := old.status;
  elsif old.status = 'incelemede' then new.status := 'incelemede';
  elsif new.status not in ('taslak', 'kontrol-gecti', 'duzeltme') then new.status := 'taslak'; end if;
  return new;
end $$;
create trigger before_write before insert or update on public.activities for each row execute function public.activity_before_write();
create trigger free_limit before insert on public.activities for each row execute function public.enforce_free_limit();
create function public.activity_snapshot() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.revision = old.revision then return null; end if;
  insert into public.activity_versions (activity_id, version_number, content_snapshot, changed_by)
    values (new.id, new.revision, jsonb_build_object('title', new.title, 'age_group', new.age_group, 'skill_area', new.skill_area, 'category', new.category, 'data', new.data), auth.uid());
  delete from public.activity_versions where activity_id = new.id and version_number <= new.revision - 30;
  return null;
end $$;
create trigger snapshot after insert or update on public.activities for each row execute function public.activity_snapshot();

-- Kütüphanedeki yayın durumu tek doğrudur; etkinliğin durumu onu izler.
create function public.activity_follow_content() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('mf.etkinlik', '1', true);
  update public.activities set status = case new.status when 'yayinda' then 'yayinda' when 'arsivlendi' then 'arsiv' else 'onaylandi' end
    where content_id = new.id and status in ('onaylandi', 'yayinda', 'arsiv');
  perform set_config('mf.etkinlik', '', true);
  return null;
end $$;
create trigger activity_status after update of status on public.contents for each row when (old.status is distinct from new.status) execute function public.activity_follow_content();

-- Stüdyo kategorileri mevcut kategori ağacına eklenir.
insert into public.content_categories (slug, name, section, description, sort) values
  ('okul-oncesi-etkinlikleri', 'Uzman Onaylı Etkinlikler', 'etkinlikler', 'Öğretmenlerin ve minikfikirler ekibinin hazırladığı, uzman incelemesinden geçmiş etkinlikler.', 0) on conflict (slug) do nothing;
insert into public.content_categories (slug, name, section, description, sort, parent_id)
  select v.slug, v.name, 'etkinlikler', v.d, v.s, (select id from public.content_categories where slug = 'okul-oncesi-etkinlikleri') from (values
  ('duyusal-etkinlikler', 'Duyusal Etkinlikler', 'Dokunma, koklama, tatma, işitme ve görme yoluyla keşfedilen etkinlikler.', 1),
  ('fen-ve-doga', 'Fen ve Doğa', 'Gözlem, tahmin ve basit denemelerle doğayı tanıma etkinlikleri.', 2),
  ('sanat-ve-yaraticilik', 'Sanat ve Yaratıcılık', 'Sonuçtan çok sürece odaklanan, açık uçlu sanat etkinlikleri.', 3),
  ('matematik-ve-mantik', 'Matematik ve Mantık', 'Sayma, karşılaştırma, örüntü ve problem çözme etkinlikleri.', 4),
  ('dil-ve-iletisim', 'Dil ve İletişim', 'Dinleme, anlatma ve erken okuryazarlık etkinlikleri.', 5),
  ('drama-ve-hayal-gucu', 'Drama ve Hayal Gücü', 'Canlandırma, rol oynama ve hayal kurma etkinlikleri.', 6),
  ('hareket-ve-koordinasyon', 'Hareket ve Koordinasyon', 'Denge, ritim ve büyük kas becerilerini destekleyen etkinlikler.', 7),
  ('sosyal-ve-duygusal-gelisim', 'Sosyal ve Duygusal Gelişim', 'Duyguları tanıma, paylaşma ve birlikte yaşama etkinlikleri.', 8),
  ('stem-ve-kesif', 'STEM ve Keşif', 'Tasarlama, kurma ve deneme etkinlikleri.', 9),
  ('yazdirilabilir-calismalar', 'Yazdırılabilir Çalışmalar', 'Yazdırılıp çocuklarla kullanılan materyaller içeren etkinlikler.', 10),
  ('dikkat-ve-hafiza', 'Dikkat ve Hafıza', 'Odaklanma, hatırlama ve görsel algı etkinlikleri.', 11),
  ('aileyle-birlikte', 'Aile Katılımı', 'Evde aileyle ya da ailelerin sınıfa katılımıyla yapılan etkinlikler.', 12)) v(slug, name, d, s) on conflict (slug) do nothing;

-- ───────────── Yetkiler ve RLS ─────────────
do $$ declare t text; begin
  foreach t in array array['content_sources','visual_assets','ai_batches','activities','activity_versions','expert_reviews'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
  foreach t in array array['content_sources','visual_assets','ai_batches','activities'] loop execute format('grant insert, update, delete on public.%I to authenticated', t); end loop;
  foreach t in array array['content_sources','visual_assets','expert_reviews','ai_batches'] loop
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function public.write_audit()', t);
  end loop;
end $$;
create trigger touch before update on public.content_sources for each row execute function public.touch_updated_at();
create policy "read" on public.content_sources for select to authenticated using (true);
create policy "staff insert" on public.content_sources for insert to authenticated with check ((select public.is_staff()));
create policy "staff update" on public.content_sources for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "admin delete" on public.content_sources for delete to authenticated using ((select public.is_admin()));

create policy "read" on public.visual_assets for select to authenticated using (status = 'onaylandi' or user_id = (select auth.uid()) or (select public.is_staff()));
create policy "insert" on public.visual_assets for insert to authenticated with check (user_id = (select auth.uid()) and (select public.is_active_user()) and split_part(path, '/', 2) = (select auth.uid())::text);
create policy "update" on public.visual_assets for update to authenticated using ((select public.is_staff()) or (user_id = (select auth.uid()) and status = 'bekliyor')) with check ((select public.is_staff()) or user_id = (select auth.uid()));
create policy "delete" on public.visual_assets for delete to authenticated using ((select public.is_admin()) or (user_id = (select auth.uid()) and status = 'bekliyor'));

create policy "admin" on public.ai_batches for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Yönetim ekibi öğretmenin özel taslağını göremez; yalnızca incelemeye gönderilmiş olanları ve ekibin kendi hazırladıklarını görür.
create policy "read" on public.activities for select to authenticated using (user_id = (select auth.uid()) or ((select public.is_staff()) and (staff_made or submitted_at is not null)));
create policy "insert" on public.activities for insert to authenticated with check (user_id = (select auth.uid()) and (select public.is_active_user()));
create policy "update" on public.activities for update to authenticated using ((user_id = (select auth.uid()) and (select public.is_active_user())) or ((select public.is_staff()) and (staff_made or submitted_at is not null)));
create policy "delete" on public.activities for delete to authenticated using ((user_id = (select auth.uid()) and content_id is null) or ((select public.is_admin()) and (staff_made or submitted_at is not null)));
create policy "read" on public.activity_versions for select to authenticated using (exists (select 1 from public.activities a where a.id = activity_id));
create policy "read" on public.expert_reviews for select to authenticated using (exists (select 1 from public.activities a where a.id = activity_id));

-- ───────────── Akış ─────────────
create function public.activity_submit(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.activities;
begin
  select * into a from public.activities where id = p_id for update;
  if not found or not (a.user_id = auth.uid() or (public.is_staff() and a.staff_made)) or not public.is_active_user() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  if a.status not in ('taslak', 'kontrol-gecti', 'duzeltme') then raise exception 'GECERSIZ_DURUM'; end if;
  perform set_config('mf.etkinlik', '1', true);
  update public.activities set status = 'incelemede', submitted_at = now(), review_note = '' where id = p_id;
  perform set_config('mf.etkinlik', '', true);
end $$;
create function public.activity_withdraw(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('mf.etkinlik', '1', true);
  update public.activities set status = 'taslak', submitted_at = case when content_id is null and reviewed_at is null then null else submitted_at end where id = p_id and user_id = auth.uid() and status = 'incelemede';
  if not found then raise exception 'GECERSIZ_DURUM'; end if;
  perform set_config('mf.etkinlik', '', true);
end $$;

/* Uzman kararı. Onayda etkinlik kütüphaneye yazılır ve yalnızca doğrulanmış resmî kayıtlarla eşleştirilir.
   p_revision: uzmanın gördüğü sürüm; arada değiştiyse onaylanmaz. p_quality: sunucunun o sürüm için yeniden hesapladığı denetim. */
create function public.activity_review(p_id uuid, p_revision integer, p_decision text, p_pedagogy integer, p_age text, p_safety text, p_curriculum text, p_note text,
  p_quality jsonb, p_content jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare a public.activities; cid uuid; ver uuid; sid uuid; who text; outs uuid[]; comps uuid[]; its uuid[]; base text; sl text; n integer := 1;
begin
  if not public.is_reviewer() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  select * into a from public.activities where id = p_id for update;
  if not found or not (a.staff_made or a.submitted_at is not null) then raise exception 'HEDEF_YOK'; end if;
  if a.revision <> p_revision then raise exception 'SURUM_DEGISTI'; end if;
  if a.status <> 'incelemede' then raise exception 'INCELEMEDE_DEGIL'; end if;
  if p_decision not in ('onaylandi', 'duzeltme', 'reddedildi') then raise exception 'GECERSIZ_DURUM'; end if;
  if p_decision <> 'onaylandi' and char_length(btrim(p_note)) < 3 then raise exception 'NOT_GEREKLI'; end if;
  insert into public.expert_reviews (activity_id, revision, reviewer_id, pedagogical_score, age_appropriateness, safety_status, curriculum_status, feedback, approval_status)
    values (p_id, a.revision, auth.uid(), p_pedagogy, p_age, p_safety, p_curriculum, p_note, p_decision);
  perform set_config('mf.etkinlik', '1', true);
  if p_decision <> 'onaylandi' then
    update public.activities set status = p_decision, review_note = p_note, reviewed_by = auth.uid(), reviewed_at = now() where id = p_id;
    if a.user_id <> auth.uid() then insert into public.notifications (user_id, title, body, link) values (a.user_id, case p_decision when 'duzeltme' then 'Etkinliğiniz için düzeltme istendi' else 'Etkinliğiniz yayına alınmadı' end, left(a.title || ': ' || p_note, 480), '/panel/etkinlik-studyosu/' || p_id); end if;
    perform set_config('mf.etkinlik', '', true); return null;
  end if;
  if p_age <> 'uygun' or p_safety <> 'uygun' or p_curriculum = 'uygun-degil' then raise exception 'OLUMSUZ_BASLIK'; end if;
  if coalesce((p_quality ->> 'kritik')::integer, 1) > 0 or coalesce((p_quality ->> 'eksik')::integer, 1) > 0 then raise exception 'KRITIK_SORUN'; end if;
  select coalesce(nullif(full_name, ''), 'minikfikirler uzman ekibi') into who from public.profiles where id = auth.uid();

  cid := a.content_id;
  if cid is null then
    base := p_content ->> 'slug'; sl := base;
    while exists (select 1 from public.contents where slug = sl) loop n := n + 1; sl := left(base, 76) || '-' || n; end loop;
    insert into public.contents (slug, title, summary, category_id, skill_area, material_type, age_groups, tags, duration_min, is_premium, is_demo, has_pdf, status, cover, cover_path, prepared_by, reviewed_by, reviewed_at, license_note, seo_title, seo_description, origin, ai_assisted)
      values (sl, a.title, p_content ->> 'summary', (p_content ->> 'category_id')::uuid, nullif(a.skill_area, ''), 'etkinlik', array[a.age_group], array(select jsonb_array_elements_text(p_content -> 'tags')), (p_content ->> 'duration_min')::integer,
        coalesce((p_content ->> 'is_premium')::boolean, false), false, true, 'yayina-hazir', p_content -> 'cover', p_content ->> 'cover_path', p_content ->> 'prepared_by', who, now(), p_content ->> 'license_note', nullif(p_content ->> 'seo_title', ''), nullif(p_content ->> 'seo_description', ''), 'studyo', a.origin = 'ai') returning id into cid;
  else
    update public.contents set title = a.title, summary = p_content ->> 'summary', category_id = (p_content ->> 'category_id')::uuid, skill_area = nullif(a.skill_area, ''), age_groups = array[a.age_group], tags = array(select jsonb_array_elements_text(p_content -> 'tags')),
      duration_min = (p_content ->> 'duration_min')::integer, is_premium = coalesce((p_content ->> 'is_premium')::boolean, is_premium), cover = p_content -> 'cover', cover_path = coalesce(p_content ->> 'cover_path', cover_path), reviewed_by = who, reviewed_at = now(),
      seo_title = nullif(p_content ->> 'seo_title', ''), seo_description = nullif(p_content ->> 'seo_description', '') where id = cid;
  end if;
  insert into public.content_details (content_id, body, sheet) values (cid, p_content -> 'body', nullif(p_content -> 'sheet', 'null'::jsonb))
    on conflict (content_id) do update set body = excluded.body, sheet = excluded.sheet;

  -- Eşleştirme: yalnızca etkin sürümün doğrulanmış kayıtları.
  select id into ver from public.curriculum_versions where status = 'aktif';
  if ver is not null then delete from public.content_curriculum_sets where content_id = cid and curriculum_version_id = ver; end if;
  if p_curriculum = 'uygun' then
    select coalesce(array_agg(distinct (o ->> 'id')::uuid), '{}') into outs from jsonb_array_elements(coalesce(a.data #> '{maarif,outcomes}', '[]'::jsonb)) o;
    select coalesce(array_agg(distinct c::uuid), '{}') into comps from jsonb_array_elements(coalesce(a.data #> '{maarif,outcomes}', '[]'::jsonb)) o, jsonb_array_elements_text(coalesce(o -> 'components', '[]'::jsonb)) c;
    select coalesce(array_agg(distinct i::uuid), '{}') into its from jsonb_array_elements_text(coalesce(a.data #> '{maarif,items}', '[]'::jsonb)) i;
    if cardinality(outs) = 0 then raise exception 'ESLESTIRME_YOK'; end if;
    if ver is null or a.curriculum_version_id is distinct from ver then raise exception 'SURUM_AKTIF_DEGIL'; end if;
    if (select count(*) from public.curriculum_outcome_ages oa join public.curriculum_age_groups g on g.id = oa.age_group_id join public.curriculum_learning_outcomes o on o.id = oa.outcome_id where o.id = any (outs) and o.curriculum_version_id = ver and o.status = 'dogrulandi' and oa.status = 'dogrulandi' and g.code = a.age_group) <> cardinality(outs)
      or (select count(*) from public.curriculum_process_components c join public.curriculum_age_groups g on g.id = c.age_group_id where c.id = any (comps) and c.learning_outcome_id = any (outs) and c.status = 'dogrulandi' and g.code = a.age_group) <> cardinality(comps)
      or (select count(*) from public.curriculum_items where id = any (its) and curriculum_version_id = ver and status = 'dogrulandi') <> cardinality(its) then raise exception 'KAYIT_DOGRULANMAMIS'; end if;
    insert into public.content_curriculum_sets (curriculum_version_id, content_id, status, note, mapped_by, reviewed_by, reviewed_at) values (ver, cid, 'onaylandi', 'Etkinlik stüdyosu', a.user_id, auth.uid(), now()) returning id into sid;
    insert into public.content_curriculum_mappings (set_id, learning_outcome_id, mapping_note, created_by) select sid, (o ->> 'id')::uuid, left(coalesce(max(o ->> 'why'), ''), 500), a.user_id from jsonb_array_elements(a.data #> '{maarif,outcomes}') o group by 2;
    insert into public.content_curriculum_mappings (set_id, process_component_id, created_by) select sid, x, a.user_id from unnest(comps) x;
    insert into public.content_curriculum_mappings (set_id, item_id, created_by) select sid, x, a.user_id from unnest(its) x;
  end if;
  update public.activities set status = case when (select status from public.contents where id = cid) = 'yayinda' then 'yayinda' else 'onaylandi' end, content_id = cid, quality = p_quality, quality_score = least(100, greatest(0, (p_quality ->> 'puan')::integer)), review_note = p_note, reviewed_by = auth.uid(), reviewed_at = now() where id = p_id;
  -- Onaylanan etkinliğin görselleri de incelenmiş sayılır.
  update public.visual_assets v set status = 'onaylandi' where v.status = 'bekliyor' and v.path = any (array(select jsonb_array_elements_text(coalesce(p_content -> 'images', '[]'::jsonb))));
  perform set_config('mf.etkinlik', '', true);
  return cid;
end $$;
create function public.activity_publish(p_id uuid, p_on boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare a public.activities; sl text;
begin
  if not public.is_reviewer() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  select * into a from public.activities where id = p_id; if a.content_id is null then raise exception 'ONAY_YOK'; end if;
  update public.contents set status = case when p_on then 'yayinda' else 'arsivlendi' end where id = a.content_id returning slug into sl;
  if p_on and a.user_id <> auth.uid() then insert into public.notifications (user_id, title, body, link) values (a.user_id, 'Etkinliğiniz yayında', left(a.title, 200) || ' artık bütün öğretmenlere açık.', '/okul-oncesi-etkinlikleri/' || sl); end if;
  return sl;
end $$;

/* Benzer etkinlikler: yayındakiler herkese, taslaklar yalnızca sahibine (ekibe ekip taslakları) gösterilir. */
create function public.activity_similar(p_text text, p_age text, p_exclude uuid) returns table (kind text, ref text, title text, score real)
language sql stable security definer set search_path = '' as $$
  with q as (select public.tr_fold(p_text) t), r as (
    select 'icerik' k, c.slug ref, c.title, extensions.word_similarity(public.tr_fold(c.title), q.t) * 0.5 + extensions.similarity(public.tr_fold(c.title || ' ' || c.summary), q.t) * 0.5 s
      from public.contents c, q where c.status = 'yayinda' and not c.is_demo and (p_age = '' or p_age = any (c.age_groups)) and not exists (select 1 from public.activities x where x.id = p_exclude and x.content_id = c.id)
    union all
    select 'etkinlik', a.id::text, a.title, extensions.word_similarity(public.tr_fold(a.title), q.t) * 0.5 + extensions.similarity(public.tr_fold(a.title || ' ' || coalesce(a.data ->> 'description', '')), q.t) * 0.5
      from public.activities a, q where a.id is distinct from p_exclude and a.status not in ('yayinda', 'reddedildi', 'arsiv') and (p_age = '' or a.age_group = p_age) and (a.user_id = auth.uid() or (public.is_staff() and (a.staff_made or a.submitted_at is not null))))
  select k, ref, r.title, s::real from r where s >= 0.34 order by s desc limit 5
$$;

/* Yapay zekâya gönderilecek resmî kayıtlar: etkin sürüm + doğrulanmış + yaş + alan; konuya yakınlığa göre sıralı. */
create index curriculum_outcome_fts on public.curriculum_learning_outcomes using gin (to_tsvector('simple', public.tr_fold(title)));
create function public.curriculum_search(p_age text, p_area text, p_q text, p_limit integer) returns table (id uuid, sira real)
language sql stable security invoker set search_path = '' as $$
  with w as (select string_agg(left(x, greatest(4, char_length(x) - 2)) || ':*', ' | ') q from regexp_split_to_table(public.tr_fold(p_q), '[^a-z0-9]+') x where char_length(x) > 3)
  select o.id, coalesce(ts_rank(to_tsvector('simple', public.tr_fold(o.title || ' ' || coalesce((select string_agg(c.title, ' ') from public.curriculum_process_components c where c.learning_outcome_id = o.id and c.age_group_id = oa.age_group_id and c.status = 'dogrulandi'), ''))), to_tsquery('simple', w.q)), 0)::real r
  from w, public.curriculum_learning_outcomes o
    join public.curriculum_versions v on v.id = o.curriculum_version_id and v.status = 'aktif'
    join public.curriculum_domains d on d.id = o.domain_id and d.status = 'dogrulandi'
    join public.curriculum_outcome_ages oa on oa.outcome_id = o.id and oa.status = 'dogrulandi'
    join public.curriculum_age_groups g on g.id = oa.age_group_id and g.code = p_age
  where o.status = 'dogrulandi' and d.area = p_area order by r desc, o.sort limit least(greatest(p_limit, 1), 40)
$$;

create function public.activity_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  return jsonb_build_object('durum', (select coalesce(jsonb_object_agg(status, n), '{}'::jsonb) from (select status, count(*) n from public.activities group by status) q),
    'pdf', (select count(*) from public.activities where has_printable), 'uretim_ay', (select count(*) from public.activities where origin = 'ai' and created_at >= date_trunc('month', now())),
    'maliyet_ay', case when public.is_admin() then (select coalesce(sum(cost_usd), 0) from public.ai_usage_logs where feature in ('etkinlik', 'gorsel') and created_at >= date_trunc('month', now())) end);
end $$;
create function public.admin_ai_costs() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  return jsonb_build_object(
    'gun', (select coalesce(jsonb_agg(q order by q.ad desc), '[]'::jsonb) from (select to_char(created_at at time zone 'Europe/Istanbul', 'YYYY-MM-DD') ad, count(*) n, count(*) filter (where status = 'error') hata, sum(cost_usd) usd from public.ai_usage_logs where created_at >= now() - interval '31 days' group by 1) q),
    'ay', (select coalesce(jsonb_agg(q order by q.ad desc), '[]'::jsonb) from (select to_char(created_at at time zone 'Europe/Istanbul', 'YYYY-MM') ad, count(*) n, count(*) filter (where status = 'error') hata, sum(cost_usd) usd from public.ai_usage_logs where created_at >= now() - interval '12 months' group by 1) q),
    'model', (select coalesce(jsonb_agg(q order by q.usd desc), '[]'::jsonb) from (select model ad, count(*) n, count(*) filter (where status = 'error') hata, sum(cost_usd) usd from public.ai_usage_logs where created_at >= date_trunc('month', now()) group by 1) q),
    'kullanici', (select coalesce(jsonb_agg(q order by q.usd desc), '[]'::jsonb) from (select coalesce(nullif(p.full_name, ''), 'Silinmiş hesap') ad, count(*) n, count(*) filter (where l.status = 'error') hata, sum(l.cost_usd) usd from public.ai_usage_logs l left join public.profiles p on p.id = l.user_id where l.created_at >= date_trunc('month', now()) group by l.user_id, p.full_name order by 4 desc limit 20) q),
    'etkinlik_n', (select count(*) from public.ai_usage_logs where feature = 'etkinlik' and status = 'ok'), 'etkinlik_usd', (select coalesce(sum(cost_usd), 0) from public.ai_usage_logs where feature = 'etkinlik'),
    'gorsel_n', (select count(*) from public.ai_usage_logs where feature = 'gorsel' and status = 'ok'), 'gorsel_usd', (select coalesce(sum(cost_usd), 0) from public.ai_usage_logs where feature = 'gorsel'),
    'gorselli_etkinlik', (select count(distinct activity_id) from public.ai_usage_logs where feature = 'gorsel' and status = 'ok'));
end $$;

/* Görsel üretimi metin üretiminden ayrı sayılır; her ikisinin kendi sınırı vardır. */
create or replace function public.reserve_ai_usage(p_user uuid, p_feature text, p_provider text, p_model text,
  p_user_daily integer, p_user_monthly integer, p_global_daily integer, p_global_monthly integer) returns bigint
language plpgsql security definer set search_path = '' as $$
declare d timestamptz := date_trunc('day', now()); m timestamptz := date_trunc('month', now()); new_id bigint; g boolean := p_feature = 'gorsel';
begin
  perform pg_advisory_xact_lock(727001);
  if (select count(*) from public.ai_usage_logs where user_id = p_user and (feature = 'gorsel') = g and status <> 'error' and created_at >= d) >= p_user_daily then raise exception 'AI_GUNLUK_LIMIT'; end if;
  if (select count(*) from public.ai_usage_logs where user_id = p_user and (feature = 'gorsel') = g and status <> 'error' and created_at >= m) >= p_user_monthly then raise exception 'AI_AYLIK_LIMIT'; end if;
  if (select count(*) from public.ai_usage_logs where (feature = 'gorsel') = g and status <> 'error' and created_at >= d) >= p_global_daily
    or (select count(*) from public.ai_usage_logs where (feature = 'gorsel') = g and status <> 'error' and created_at >= m) >= p_global_monthly then raise exception 'AI_GENEL_LIMIT'; end if;
  insert into public.ai_usage_logs (user_id, feature, provider, model, status) values (p_user, p_feature, p_provider, p_model, 'pending') returning id into new_id;
  return new_id;
end $$;

-- ───────────── Görsel deposu ─────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('gorseller', 'gorseller', false, 5242880, array['image/png', 'image/jpeg'])
  on conflict (id) do nothing;
create function public.visual_open(p_path text) returns boolean
language sql stable security definer set search_path = '' as $$ select public.is_staff() or exists (select 1 from public.visual_assets where path = p_path and (status = 'onaylandi' or user_id = auth.uid())) $$;
create policy "mf read visuals" on storage.objects for select using (bucket_id = 'gorseller' and public.visual_open(name));
create policy "mf own visuals" on storage.objects for all to authenticated
  using (bucket_id = 'gorseller' and (storage.foldername(name))[1] = 'g' and (storage.foldername(name))[2] = (select auth.uid())::text)
  with check (bucket_id = 'gorseller' and (storage.foldername(name))[1] = 'g' and (storage.foldername(name))[2] = (select auth.uid())::text and (select public.is_active_user()));

do $$ declare f text; begin
  foreach f in array array['demo_visible()','visual_before_write()','activity_before_write()','activity_snapshot()','activity_follow_content()','activity_submit(uuid)','activity_withdraw(uuid)',
    'activity_review(uuid, integer, text, integer, text, text, text, text, jsonb, jsonb)','activity_publish(uuid, boolean)','activity_similar(text, text, uuid)','curriculum_search(text, text, text, integer)','activity_stats()','admin_ai_costs()','visual_open(text)'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
    if f ~ '^(demo_visible|visual_open)' then execute format('grant execute on function public.%s to anon, authenticated', f);
    elsif f !~ '(before_write|snapshot|follow_content)' then execute format('grant execute on function public.%s to authenticated', f); end if;
  end loop;
end $$;
