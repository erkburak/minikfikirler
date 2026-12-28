-- Temaların yazdırılabilir sayfa setleri, gruplaması ve içerik etiketleri.
alter table public.theme_packages
  add column if not exists stil text,
  add column if not exists etiketler text[] not null default '{}',
  add column if not exists grup text check (grup in ('mevsim', 'doga', 'ben', 'kavram', 'dunya'));
comment on column public.theme_packages.stil is 'Tasarım stüdyosundaki tema: hazır sayfaların çizimlerini ve renklerini belirler.';
comment on column public.theme_packages.etiketler is 'Bu etiketlerden birini taşıyan yayındaki içerikler de temada listelenir.';

-- Var olan temalar. Yönetimin değiştirdiği kayıtlara dokunulmaz.
update public.theme_packages t set stil = v.stil, etiketler = v.etiketler, grup = v.grup from (values
  ('uzay', 'uzay', array['uzay','gezegen','yıldız','gece ve gündüz','gölge'], 'dunya'),
  ('hayvanlar', 'hayvan', array['hayvan','hayvanlar','hayvan sesleri','hayvan taklitleri','anne ve yavru','yaşam alanı','hayvanlari-koruma-gunu'], 'doga'),
  ('deniz-yasami', 'deniz', array['deniz','deniz canlıları','balık','yüzen-batan','su'], 'doga'),
  ('orman', 'orman', array['orman','ağaç','doğa sanatı','doğal malzemeler','orman-haftasi'], 'doga'),
  ('mevsimler', 'mevsim', array['mevsim','mevsimler','mevsim-etkinlikleri','hava','yağmur','rüzgâr','Rüzgâr','su döngüsü','doğa olayı'], 'mevsim'),
  ('duygular', 'duygu', array['duygular','duygu','empati'], 'ben'),
  ('vucudumuz', 'vucut', array['vücut','beden','beden farkındalığı','beden koordinasyonu','beden perküsyonu','duyu','dokular','Dokunma Duyusu'], 'ben'),
  ('meslekler', 'meslek', array['meslek','meslekler','doktor','iş'], 'dunya'),
  ('tasitlar', 'tasit', array['taşıt','trafik','trafik kuralları','güvenli geçiş','köprü'], 'dunya'),
  ('geri-donusum', 'donusum', array['geri dönüşüm','Geri Dönüşüm','Sürdürülebilirlik','israf'], 'dunya'),
  ('saglikli-yasam', 'saglik', array['sağlık','temizlik','beslenme','el yıkama','kişisel hijyen','öz bakım','sabah rutini','günlük rutinler'], 'ben'),
  ('doga-ve-cevre', 'doga', array['doğa','çevre','bitki','tohum','Fen ve Doğa','fen ve doğa'], 'doga'),
  ('renkler', 'renk', array['renkler','renk'], 'kavram'),
  ('geometrik-sekiller', 'sekil', array['şekil','şekiller','geometri','daire','üçgen','örüntü','Çift Kavramı'], 'kavram'),
  ('ailem', 'aile', array['aile','ev etkinliği','ev'], 'ben'),
  ('ulkemi-taniyorum', 'bayram', array['cumhuriyet-bayrami','23-nisan','bayrak','Demokrasi','ülkem'], 'dunya')
) v(slug, stil, etiketler, grup) where t.slug = v.slug and t.stil is null;
-- Oyunu bulunmayan tema
update public.theme_packages set game_slug = 'resimli-yapboz' where slug = 'ulkemi-taniyorum' and not exists (select 1 from public.interactive_games g where g.slug = game_slug);

-- Aşağıda yalnızca etiket ve tema bağı eklenir, içeriğin kendisi değişmez. Uzman onayı "içerik onaydan sonra değişti" sayılmasın diye son değişiklik tarihleri saklanıp geri konur.
create temporary table tema_oncesi on commit drop as select id, updated_at from public.contents;
-- Birden çok temaya yakışan içeriklere temanın etiketi eklenir.
update public.contents c set tags = c.tags || v.ek from (
  select slug, array_agg(etiket) ek from (values
    ('masa-isimlikleri', 'okula başlangıç'),
    ('dolap-isimlikleri', 'okula başlangıç'),
    ('sinif-kurallari-panosu', 'okula başlangıç'),
    ('gunun-ogrencisi-panosu', 'okula başlangıç'),
    ('ogrenme-merkezi-tabelalari', 'okula başlangıç'),
    ('sinif-gorev-kartlari', 'okula başlangıç'),
    ('dogum-gunu-panosu', 'okula başlangıç'),
    ('oyuncak-kutusu-etiketleri', 'okula başlangıç'),
    ('kitaplik-etiketleri', 'okula başlangıç'),
    ('yardimlasma-paylasma-panosu', 'okula başlangıç'),
    ('haftanin-gunleri-panosu', 'okula başlangıç'),
    ('ogrenci-sorumluluk-kartlari', 'okula başlangıç'),
    ('gunluk-plan-sonbahar', 'sonbahar'),
    ('ruzgar-ve-yapraklar', 'sonbahar'),
    ('yaprak-baski-agaci', 'sonbahar'),
    ('agaclari-siralayalim', 'sonbahar'),
    ('aylik-plan-ekim', 'sonbahar'),
    ('doga-yuruyusu-aile', 'sonbahar'),
    ('mevsim-kartlari', 'sonbahar'),
    ('mevsim-boyama', 'sonbahar'),
    ('kis-penceresi', 'kış'),
    ('hava-durumu-kartlari', 'kış'),
    ('hava-durumu-eslestirme', 'kış'),
    ('mevsim-kartlari', 'kış'),
    ('mevsim-boyama', 'kış'),
    ('el-izi-cicek-bahcesi', 'ilkbahar'),
    ('ari-cicege-ulasiyor', 'ilkbahar'),
    ('bes-kucuk-ari', 'ilkbahar'),
    ('bocekleri-sayalim', 'ilkbahar'),
    ('fasulye-can', 'ilkbahar'),
    ('yarisini-tamamla-kelebek', 'ilkbahar'),
    ('mevsim-kartlari', 'ilkbahar'),
    ('doga-kartlari', 'ilkbahar'),
    ('hava-durumu-kartlari', 'yaz'),
    ('mevsim-kartlari', 'yaz'),
    ('mevsim-boyama', 'yaz'),
    ('katlama-yelkenli', 'yaz'),
    ('parmak-boyasi-balik', 'yaz'),
    ('meyve-kartlari', 'yaz'),
    ('ciftlik-hayvanlari-golge-eslestirme', 'çiftlik'),
    ('gunluk-plan-ciftlik', 'çiftlik'),
    ('tavsani-havuca-ulastir', 'çiftlik'),
    ('hayvan-kartlari', 'çiftlik'),
    ('katlama-kopek', 'çiftlik'),
    ('kitaplik-etiketleri', 'masal'),
    ('evde-hikaye-saati', 'masal'),
    ('eksik-sayfa-hikayesi', 'masal'),
    ('kizgin-bulut', 'masal'),
    ('kabugunu-paylasan-kaplumbaga', 'masal'),
    ('yildizini-arayan-roket', 'masal'),
    ('fasulye-can', 'masal'),
    ('bilmece-bahcesi', 'masal'),
    ('aynisini-bul-meyveler', 'meyve'),
    ('meyve-kartlari', 'meyve'),
    ('sebze-kartlari', 'meyve'),
    ('meyve-mi-sebze-mi', 'meyve'),
    ('meyve-oruntuleri', 'meyve'),
    ('meyve-sepeti-sayma', 'meyve'),
    ('mutfakta-matematik', 'meyve'),
    ('yerli-mali-siniflandirma', 'meyve'),
    ('renkli-ve-cizgi-eslestirme', 'renkler'),
    ('parmak-boyasi-balik', 'renkler'),
    ('el-izi-cicek-bahcesi', 'renkler'),
    ('mevsim-boyama', 'renkler'),
    ('veteriner-klinigi-drama', 'meslek'),
    ('katlama-yelkenli', 'deniz')
  ) x(slug, etiket) group by slug
) v where c.slug = v.slug and c.is_demo and not c.tags && v.ek;

-- Onaylanan stüdyo etkinlikleri temasına bağlanır. Yeni temalar başlangıç verisiyle eklendiği için adı burada açılır.
insert into public.theme_packages (slug, name, summary, intro, goals, art, color, game_slug, stil, etiketler, grup, is_demo, sort) values
  ('okula-baslangic', 'Okula Başlangıç', 'Tanışma, sınıf kuralları ve arkadaşlıkla güvenli bir başlangıç.', 'Okula Başlangıç teması çocukların yeni ortamlarını, arkadaşlarını ve günlük akışı oyunla tanımasına yardım eder. Acele edilmez; her çocuğun kendi hızında katılması desteklenir, kurallar birlikte konuşularak belirlenir.', array['Kendini ve arkadaşlarını adıyla tanır','Sınıftaki alanları ve eşyaların yerini bulur','Sırasını bekler ve oyuncağını paylaşır','Duygusunu sözle ya da resimle anlatır'], 'kitap', '#FCE9A9', 'hafiza-kartlari', 'okul', array['okula başlangıç','arkadaşlık','sınıf düzeni','tanışma','Sınıf Kuralları','oyuncak'], 'ben', true, 16),
  ('sonbahar', 'Sonbahar', 'Dökülen yapraklar, rüzgâr ve hasat zamanıyla doğadaki değişim.', 'Sonbahar teması çocukları doğadaki değişimi yakından izlemeye çağırır. Yapraklar toplanır, renklerine ve biçimlerine göre ayrılır; rüzgâr, yağmur ve sonbahar meyveleri duyularla keşfedilir.', array['Sonbaharda doğada görülen değişimleri söyler','Yaprakları renk, biçim ve boya göre gruplar','Hava durumuna uygun giysi seçer','Doğal malzemelerle özgün ürün oluşturur'], 'yaprak', '#F8D7B4', 'gruplandir', 'sonbahar', array['sonbahar','yaprak','Doku İnceleme'], 'mevsim', true, 17),
  ('kis', 'Kış', 'Kar, buz ve sıcacık giysilerle kışı güvenle keşfetme.', 'Kış teması soğuk havayı, karı ve buzu gözlem yoluyla tanıtır. Mevsime uygun giyinme, bedenimizi sıcak tutma ve kışın hayvanlara yardım etme konuları oyun ve deneylerle işlenir.', array['Kış mevsiminin özelliklerini söyler','Kışlık ve yazlık giysileri ayırır','Buzun erimesini gözlemler ve anlatır','Kışın canlılara nasıl yardım edileceğine örnek verir'], 'kar', '#D8E7F4', 'sepete-koy', 'kis', array['kış','kar','kıyafetler'], 'mevsim', true, 18),
  ('ilkbahar', 'İlkbahar', 'Açan çiçekler, tohumlar ve böceklerle doğanın uyanışı.', 'İlkbahar teması canlanan doğayı izlemeyi, tohumun büyümesini takip etmeyi ve küçük canlılara özen göstermeyi öne çıkarır. Bahçe gözlemi, ekim çalışması ve renkli sanat etkinlikleri birlikte yürütülür.', array['İlkbaharda doğada görülen değişimleri anlatır','Tohumun büyüme aşamalarını sıralar','Bitkilerin gereksinimlerini söyler','Küçük canlılara zarar vermeden gözlem yapar'], 'cicek', '#E2F0CF', 'hikaye-siralama', 'ilkbahar', array['ilkbahar','tohum','çiçek'], 'mevsim', true, 19),
  ('yaz', 'Yaz', 'Güneş, su ve açık hava oyunlarıyla neşeli yaz keşifleri.', 'Yaz teması açık hava oyunlarını, su ve gölge deneylerini, güneşten korunmayı bir araya getirir. Tatil öncesi yıl boyunca öğrenilenler hatırlanır ve yaz için birlikte plan yapılır.', array['Yaz mevsiminin özelliklerini söyler','Güneşten korunma yollarını açıklar','Gölgenin nasıl oluştuğunu dener','Açık havada güvenli oyun kurallarına uyar'], 'gunes', '#FFE9A8', 'sepete-koy', 'yaz', array['yaz','piknik','güneş ışığı','güneşli'], 'mevsim', true, 20),
  ('ciftlik', 'Çiftlik', 'Çiftlik hayvanları, yavruları ve yiyeceklerin sofraya yolculuğu.', 'Çiftlik teması çocuklara çiftlik hayvanlarını, yavrularını ve çiftçinin emeğini tanıtır. Yediğimiz besinlerin nereden geldiği konuşulur; hayvanların bakımı ve sevgisi canlandırmalarla işlenir.', array['Çiftlik hayvanlarını ve yavrularını eşleştirir','Besinlerin kaynağını söyler','Hayvan seslerini ayırt eder','Çiftçinin emeğine saygı gösterir'], 'inek', '#DDEBC8', 'hayvanlari-siniflandir', 'ciftlik', array['çiftlik','çiftlik hayvanları','anne ve yavru'], 'doga', true, 21),
  ('kitaplar-ve-masallar', 'Kitaplar ve Masallar', 'Masallar, kuklalar ve kitaplarla dinleme ve anlatma sevinci.', 'Kitaplar ve Masallar teması dinleme, sıralama, tahmin etme ve anlatma becerilerini besler. Çocuklar kitaba özen göstermeyi öğrenir, kahramanların yerine geçer ve kendi masallarını kurar.', array['Dinlediği hikâyeyi oluş sırasıyla anlatır','Resimlere bakarak tahminde bulunur','Hikâyeye yeni bir son önerir','Kitapları özenle kullanır'], 'kitap', '#E8DDF2', 'hikaye-siralama', 'kitap', array['masal','hikâye','hikaye anlatımı','hikâye oluşturma','kukla','Hafıza','ses farkındalığı','Ses Farkındalığı','bilmece'], 'kavram', true, 22),
  ('meyve-ve-sebzeler', 'Meyve ve Sebzeler', 'Renkli tatlar, yerli ürünler ve israf etmemeyi konuşma.', 'Meyve ve Sebzeler teması besinleri rengi, kokusu, dokusu ve büyüdüğü yerle tanıtır. Yerli ürünlerimiz ve israf etmeme konuşulur. Tadım yapılacaksa önce alerjiler ailelerden öğrenilir.', array['Meyve ve sebzeleri adlandırır ve gruplar','Besinlerin nerede yetiştiğini söyler','Sayma ve karşılaştırma yapar','Yiyecekleri israf etmemek için öneri sunar'], 'cilek', '#FBD9D3', 'sepete-koy', 'meyve', array['meyve','sebze','meyve ve sebze','yerli-mali'], 'ben', true, 23)
on conflict (slug) do nothing;
update public.contents c set theme_id = t.id from (values
  ('saglam-kopru-tasarliyorum', 'tasitlar'),
  ('gizemli-torbadaki-dokular', 'vucudumuz'),
  ('uyuyan-tohum-uyaniyor', 'doga-ve-cevre'),
  ('adim-adim-oruntu-koprusu', 'geometrik-sekiller'),
  ('icimizin-gokyuzu-bugun-hava-nasil', 'duygular'),
  ('uykucu-ayicigin-sabah-rutini', 'saglikli-yasam'),
  ('buyulu-tohumun-yarim-kalan-masali', 'kitaplar-ve-masallar'),
  ('buyuk-ve-kucuk-kahvalti-masasi', 'saglikli-yasam'),
  ('ilk-seslerin-pesinde', 'kitaplar-ve-masallar'),
  ('bedenimizdeki-yagmur-ormani', 'vucudumuz'),
  ('suda-yuzenler-ve-dibe-dalanlar', 'deniz-yasami'),
  ('orman-parkurunda-neseli-adimlar', 'orman'),
  ('karisik-kasabanin-ustalari', 'meslekler'),
  ('buyuk-bloklarin-dedektifleri', 'okula-baslangic'),
  ('kagidin-altindaki-gizli-yaprak', 'sonbahar'),
  ('piknik-sepetinde-saymaca', 'yaz'),
  ('yavrular-annelerini-ariyor', 'ciftlik'),
  ('kucuk-adimlar-guvenli-yollar', 'tasitlar'),
  ('kucuk-damla-nin-gokyuzu-yolculugu', 'mevsimler'),
  ('beyaz-tozlarin-pesinde-temiz-eller', 'saglikli-yasam'),
  ('gunesin-pesinde-golgeler', 'uzay'),
  ('uc-arkadas-ve-bir-top', 'okula-baslangic'),
  ('bahcede-ve-sinifta-sekil-avcilari', 'geometrik-sekiller'),
  ('torbadan-cikan-kahramanlar', 'kitaplar-ve-masallar'),
  ('kim-saklandi-gizemli-ipuclari', 'okula-baslangic'),
  ('ayicigin-sifa-cantasi', 'meslekler'),
  ('neseli-ciftler-sepeti', 'ailem'),
  ('ruzgarin-pesinde-kipirdayan-nesneler-ve-minik-yelkenliler', 'sonbahar'),
  ('topragin-ustunde-yasayan-heykeller', 'orman'),
  ('ayicigin-karisik-giysi-sepeti', 'kis'),
  ('donusum-dedektifleri-is-basinda', 'geri-donusum'),
  ('meyve-sepetimizin-renkli-grafigi', 'meyve-ve-sebzeler'),
  ('ortak-karar-sandigi-yeni-kosemizi-belirliyoruz', 'ulkemi-taniyorum'),
  ('bedenimizin-neseli-ritimleri', 'vucudumuz'),
  ('havada-ucusan-neseli-kumaslar', 'vucudumuz'),
  ('duygularin-dunyasi-ve-mantik-yolu', 'duygular')
) v(slug, tema) join public.theme_packages t on t.slug = v.tema where c.slug = v.slug and c.origin = 'studyo' and c.theme_id is null;

alter table public.contents disable trigger contents_write;
update public.contents c set updated_at = o.updated_at from tema_oncesi o where o.id = c.id and c.updated_at is distinct from o.updated_at;
alter table public.contents enable trigger contents_write;
