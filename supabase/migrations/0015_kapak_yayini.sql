/* Onaydan sonra çizilen kapaklar. Etkinlik kapaksız onaylanıp yayımlandıysa, sonradan çizilen kapağı uzman yayına alır.
   Onaylanan metinden bu yana yalnızca çizimler değiştiyse etkinlik yeniden "yayında" sayılır; metin değiştiyse yeni onay ister. */
create function public.activity_publish_cover(p_id uuid, p_image text, p_path text) returns text
language plpgsql security definer set search_path = '' as $$
declare a public.activities; c public.contents; o jsonb;
begin
  if not public.is_reviewer() then raise exception 'YETKISIZ' using errcode = '42501'; end if;
  select * into a from public.activities where id = p_id for update;
  if not found or a.content_id is null then raise exception 'ONAY_YOK'; end if;
  if p_path !~ '^etkinlik/[0-9a-f-]{36}\.(png|jpeg)$' or not exists (select 1 from jsonb_each_text(coalesce(a.data -> 'images', '{}'::jsonb)) e where e.value = p_image) then raise exception 'HEDEF_YOK'; end if;
  update public.contents set cover_path = p_path where id = a.content_id returning * into c;
  perform set_config('mf.etkinlik', '1', true);
  update public.visual_assets set status = 'onaylandi' where status = 'bekliyor' and path = p_image;
  select v.content_snapshot into o from public.expert_reviews r join public.activity_versions v on v.activity_id = r.activity_id and v.version_number = r.revision
    where r.activity_id = p_id and r.approval_status = 'onaylandi' order by r.created_at desc limit 1;
  if a.status in ('taslak', 'kontrol-gecti') and o is not null and (o -> 'data') - 'images' = a.data - 'images'
    and jsonb_build_array(o -> 'title', o -> 'age_group', o -> 'skill_area', o -> 'category') = jsonb_build_array(a.title, a.age_group, a.skill_area, a.category) then
    update public.activities set status = case c.status when 'yayinda' then 'yayinda' when 'arsivlendi' then 'arsiv' else 'onaylandi' end where id = p_id;
  end if;
  perform set_config('mf.etkinlik', '', true);
  return c.slug;
end $$;
revoke all on function public.activity_publish_cover(uuid, text, text) from public, anon;
grant execute on function public.activity_publish_cover(uuid, text, text) to authenticated;
