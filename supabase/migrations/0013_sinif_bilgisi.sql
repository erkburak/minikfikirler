-- Evraklar bölümü: öğretmenin bir kez yazdığı sınıf bilgisi (okul, müdür, sınıf listesi). Yalnızca sahibi görür;
-- yöneticilere de kapalıdır. Telefon, kimlik ve sağlık bilgisi için alan yoktur.
create table public.teacher_class_info (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 20000),
  updated_at timestamptz not null default now()
);
alter table public.teacher_class_info enable row level security;
revoke all on public.teacher_class_info from anon, authenticated;
grant select, insert, update, delete on public.teacher_class_info to authenticated;
grant all on public.teacher_class_info to service_role;
create policy "own" on public.teacher_class_info for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (select public.is_active_user()));
create trigger touch before update on public.teacher_class_info for each row execute function public.touch_updated_at();
