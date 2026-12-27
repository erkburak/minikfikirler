-- Sınıf Panosu ve Yazdırılabilir Materyal Atölyesi.
-- Materyaller contents tablosunda durur: yetki, Premium, favori, indirme ve Maarif eşleştirmesi oradan gelir; ayrı tablo açılmadı.

alter table public.user_designs drop constraint user_designs_kind_check;
alter table public.user_designs add constraint user_designs_kind_check check (kind in ('calisma-kagidi', 'kart', 'pano', 'etiket'));
-- Tasarımın hangi kütüphane materyalinden çoğaltıldığı. Materyal silinirse öğretmenin tasarımı kalır.
alter table public.user_designs add column content_id uuid references public.contents(id) on delete set null;
create index user_designs_content_idx on public.user_designs (content_id) where content_id is not null;

-- Öğretmen onaysız eşleştirmenin içeriğini göremez; yalnızca hangi aşamada olduğunu öğrenir ("taslak" ibaresi için).
create function public.mapping_state(p_kind text, p_ref text) returns text
language sql stable security definer set search_path = '' as $$
  select s.status from public.content_curriculum_sets s join public.curriculum_versions v on v.id = s.curriculum_version_id and v.status = 'aktif'
  where case p_kind
    when 'icerik' then s.content_id::text = p_ref and exists (select 1 from public.contents c where c.id = s.content_id and c.status = 'yayinda')
    when 'oyun' then s.game_slug = p_ref and exists (select 1 from public.interactive_games g where g.slug = s.game_slug and g.status = 'yayinda')
    else false end
  limit 1
$$;
revoke execute on function public.mapping_state(text, text) from public;
grant execute on function public.mapping_state(text, text) to anon, authenticated, service_role;

-- Onay, incelenen hâl içindir: sayfanın kendisi değişirse onay düşer (yaş grubu değişikliğini 0003 izliyor).
create function public.content_sheet_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.content_curriculum_sets set status = 'bekliyor', reviewed_by = null, reviewed_at = null,
    review_note = 'Materyalin sayfası değişti; eşleştirme yeniden incelenmeli.'
    where content_id = new.content_id and status in ('onaylandi', 'incelemede');
  return null;
end $$;
revoke execute on function public.content_sheet_changed() from public, anon, authenticated;
create trigger curriculum_sheet after update of sheet on public.content_details
  for each row when (old.sheet is distinct from new.sheet) execute function public.content_sheet_changed();

-- ───────────── Kategoriler ─────────────
-- Var olan kategoriler korunur, yalnızca yerleri değişir. Eski /materyaller adresleri uygulamada yönlendirilir.
alter table public.content_categories drop constraint content_categories_section_check;
update public.content_categories set section = 'yazdirilabilir-materyaller' where section = 'materyaller';
update public.content_categories set parent_id = null, section = 'yazdirilabilir-materyaller', sort = 3 where slug = 'kavram-kartlari';
update public.content_categories set parent_id = null, section = 'sinif-panosu', name = case when name = 'Sınıf Panosu Materyalleri' then 'Sınıf Panosu' else name end, sort = 2 where slug = 'sinif-panosu';
update public.content_categories c set parent_id = p.id, section = p.section from public.content_categories p
  where (p.slug = 'sinif-panosu' and c.slug in ('sinif-kurallari', 'takvim-panolari')) or (p.slug = 'kavram-kartlari' and c.slug in ('duygu-kartlari', 'meslek-kartlari', 'hayvan-kartlari', 'sayi-sekil-kartlari'));
update public.content_categories set name = 'Rutin ve Sıralama Kartları', description = 'Günlük akış, hava durumu ve hikâye sıralama kartları.' where slug = 'sinif-materyalleri' and name = 'Sınıf Materyalleri';
alter table public.content_categories add constraint content_categories_section_check check (section in ('etkinlikler', 'sinif-panosu', 'yazdirilabilir-materyaller', 'planlar'));
insert into public.content_categories (parent_id, slug, name, section, description, sort)
  select p.id, n.slug, n.name, p.section, n.d, n.sort from public.content_categories p join (values
    ('kavram-kartlari', 0, 'renk-kartlari', 'Renk Kartları', 'Temel renkler için kart setleri.'),
    ('kavram-kartlari', 6, 'tasit-kartlari', 'Taşıt Kartları', 'Kara, hava ve deniz taşıtları için kart setleri.'),
    ('kavram-kartlari', 7, 'meyve-sebze-kartlari', 'Meyve ve Sebze Kartları', 'Mutfaktan tanıdığımız meyve ve sebzeler.'),
    ('sinif-panosu', 0, 'mevsimler-panosu', 'Mevsimler Panosu', 'Dört mevsimi ve doğadaki değişimleri gösteren panolar.'),
    ('sinif-panosu', 6, 'duygu-panosu', 'Duygu Panosu', 'Güne başlarken duyguları konuşmak için panolar.')
  ) n(ust, sort, slug, name, d) on n.ust = p.slug on conflict (slug) do nothing;
-- Başlangıç kütüphanesinin kayıtları, yönetim başka yere taşımadıysa yeni kategorisine geçer.
update public.contents t set category_id = y.id from (values ('renk-kartlari', 'kavram-kartlari', 'renk-kartlari'), ('tasit-kartlari', 'kavram-kartlari', 'tasit-kartlari'), ('meyve-kartlari', 'kavram-kartlari', 'meyve-sebze-kartlari'),
    ('sebze-kartlari', 'kavram-kartlari', 'meyve-sebze-kartlari'), ('duygu-panosu', 'sinif-panosu', 'duygu-panosu'), ('mevsimler-panosu', 'takvim-panolari', 'mevsimler-panosu')) m(slug, eski, yeni)
  join public.content_categories e on e.slug = m.eski join public.content_categories y on y.slug = m.yeni
  where t.slug = m.slug and t.category_id = e.id;
