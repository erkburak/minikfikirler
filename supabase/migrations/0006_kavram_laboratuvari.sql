-- Kavram ve Dikkat Laboratuvarı: etkinlikler oyun kataloğunu kullanır; yetki, favori, eşleştirme ve kayıt düzeni aynıdır.
-- Kategorinin bölümü etkinliğin nerede listeleneceğini belirler.
alter table public.interactive_game_categories add column module text not null default 'tahta' check (module in ('tahta', 'laboratuvar'));

-- Bir oyun öteki bölüme taşınamaz (adresi ve veri biçimi farklıdır); dolu kategorinin bölümü de değişmez.
create or replace function public.game_module_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'interactive_games' then
    if (select module from public.interactive_game_categories where id = new.category_id) is distinct from (select module from public.interactive_game_categories where id = old.category_id) then raise exception 'OYUN_BOLUMU_DEGISMEZ'; end if;
  elsif exists (select 1 from public.interactive_games where category_id = old.id) then raise exception 'OYUN_BOLUMU_DEGISMEZ'; end if;
  return new;
end $$;
create trigger module_guard before update of category_id on public.interactive_games for each row when (old.category_id is distinct from new.category_id) execute function public.game_module_guard();
create trigger module_guard before update of module on public.interactive_game_categories for each row when (old.module is distinct from new.module) execute function public.game_module_guard();
revoke execute on function public.game_module_guard() from public, anon, authenticated;

-- Hazır etkinliğin sayfası panelden değiştirilip sonra kaldırılabilsin.
create policy "staff delete" on public.interactive_game_data for delete to authenticated using ((select public.is_staff()));
-- Hazır etkinliğe sayfa eklenince ya da eklenen sayfa kaldırılınca onay düşer; eşleştirmenin kendisi korunur.
create or replace function public.game_data_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare gid uuid := coalesce(new.game_id, old.game_id); s text;
begin
  update public.interactive_games set revision = revision + 1, updated_at = now() where id = gid and engine = 'hazir' returning slug into s;
  if s is not null then
    update public.content_curriculum_sets set status = 'bekliyor', reviewed_by = null, reviewed_at = null, review_note = 'Etkinliğin sayfası değişti; eşleştirme yeniden incelenmeli.'
      where game_slug = s and status in ('onaylandi', 'incelemede');
  end if;
  return null;
end $$;
create trigger curriculum_data_change after insert or delete on public.interactive_game_data for each row execute function public.game_data_change();
revoke execute on function public.game_data_change() from public, anon, authenticated;
