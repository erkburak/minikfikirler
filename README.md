# minikfikirler.com

Okul öncesi öğretmenleri için dijital çalışma alanı: içerik kütüphanesi, plan hazırlama, materyal tasarımı, interaktif oyunlar, evraklar ve tema paketleri.

Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Supabase (Postgres, Auth, Storage), Vercel.

## Hesap açmadan yerelde deneyin

```powershell
npm install
npm run dev:yerel
```

http://localhost:3100 adresini açın. Bu komut Docker istemez: gerçek migration dosyalarını gömülü bir Postgres'e kurar ve Supabase'in ihtiyaç duyulan bölümünü taklit eder. Deneme hesapları `ogretmen@yerel.test`, `premium@yerel.test` ve `admin@yerel.test`; şifreleri `scripts/dev-local.mjs` içindedir. Veriyi sıfırlamak için `.local-db` klasörünü silin.

## Supabase kurulumu

1. `.env.example` dosyasını `.env.local` olarak kopyalayıp doldurun.

   | Değişken | Nereden |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API |
   | `SUPABASE_SECRET_KEY` | Aynı sayfadaki secret key. Yalnızca sunucuda kullanılır. |
   | `DATABASE_URL` | Connect → **Session pooler** adresi. Doğrudan adres (`db.<proje>.supabase.co`) yalnızca IPv6 destekler. Şifreyi köşeli ayraçsız yazın; `+`, `@`, `#` gibi karakterleri URL kodlayın. |
   | `APP_ENCRYPTION_KEY` | `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Kaybolursa panele girilen API anahtarları yeniden girilmelidir. |
   | `CRON_SECRET` | Aynı komutla ikinci bir değer |
   | `NEXT_PUBLIC_SITE_URL` | `https://minikfikirler.com` |

2. Tabloları, güvenlik kurallarını ve örnek içerikleri kurun: `npm run db:push`
3. Supabase → Authentication → URL Configuration:
   - Site URL: `https://minikfikirler.com`
   - Redirect URLs: `https://minikfikirler.com/**`, `https://minikfikirler.vercel.app/**`, `http://localhost:3000/**`
   - Google ile giriş: Authentication → Sign In / Providers → Google. Adımlar ve kopyalanacak adresler Yönetim → Ayarlar sayfasındadır. Sağlayıcı açılınca düğme giriş ve kayıt sayfalarında kendiliğinden görünür.
4. Supabase → Authentication → Emails:
   - Confirm signup şablonuna `supabase/templates/dogrulama.html`
   - Reset password şablonuna `supabase/templates/sifre-sifirlama.html`
   - Kendi SMTP hesabınızı tanımlayın. Supabase'in varsayılan e-posta servisi canlı kullanım için uygun değildir.
5. Siteden kayıt olun, sonra kendinizi yönetici yapın: `npm run admin:yap -- siz@ornek.com`

## Yayına alma (Vercel)

1. Depoyu Vercel'e bağlayın, `.env.local` içindeki değişkenleri (`DATABASE_URL` hariç) ekleyin.
2. `vercel.json` üyelik süre sonu görevini her gün 06.00 UTC'de çalıştırır. Vercel, `CRON_SECRET` değerini isteğe kendisi ekler.
3. Yönetim panelinden (`/yonetim`) tamamlayın:
   - **Ayarlar:** iletişim adresi, SMTP. Şablon düğmeleriyle kendinize deneme gönderin.
   - **Üyelik ve ödeme:** PayTR bilgileri. PayTR panelindeki bildirim adresini sayfada gösterilen adresle eşleyin. Önce test modunda gerçek bir akış deneyin.
   - **Yapay zekâ:** sağlayıcı anahtarı, model, birim fiyatlar ve sınırlar.

## Komutlar

| Komut | İş |
|---|---|
| `npm run dev` | `.env.local` içindeki Supabase projesiyle geliştirme |
| `npm run dev:yerel` | Gömülü veritabanıyla geliştirme |
| `npm run typecheck`, `npm run lint`, `npm test` | Denetimler ve testler |
| `npm run smoke` | `dev:yerel` açıkken bütün sayfaları, PDF'leri, yetkileri ve ödeme bildirimini yoklar |
| `npm run smoke:studyo` | `dev:yerel` açıkken Etkinlik Stüdyosu'nun gizlilik, onay ve yayın akışını yoklar |
| `npm run smoke:lab` | `dev:yerel` açıkken Kavram ve Dikkat Laboratuvarı'nı yoklar (`smoke` ile aynı anda çalıştırmayın) |
| `npm run seed:build` | `src/content` içindeki kaynaktan `supabase/seed.sql` üretir |

`smoke` testleri veri yazar; günlük çalıştığınız `.local-db` üzerinde değil, ayrı bir sunucuda çalıştırın. Hedef verilmezse durur:

```powershell
$env:LOCAL_DB_DIR=".test-db"; $env:APP_PORT="3210"; $env:API_PORT="54341"; npm run dev:yerel
```

Aynı `APP_PORT` ve `API_PORT` değerleriyle ikinci bir terminalde `npm run smoke` çalıştırın.

## Mimari

- `src/app/(site)` herkese açık sayfalar ve öğretmen alanı (`/panel`), `src/app/yonetim` ayrı yönetim paneli, `src/app/api` PDF, dosya, ödeme bildirimi ve zamanlanmış görev.
- `src/scene` sayfa modeli. Aynı veri ekranda SVG, çıktıda PDF olur; bu yüzden ön izleme ile baskı aynıdır. Çizimler bu proje için kodla üretilmiştir.
- `src/games/engine.ts` hazır oyunların turları, `custom.ts` öğretmenin hazırladığı oyunlar, `player.tsx` sınıf modu. `catalog.ts` yalnızca ilk kurulum verisidir; yayındaki oyunlar `interactive_games` tablosundan gelir ve `/yonetim/oyunlar` ekranından yönetilir. Keşif ve sahne oyunlarının (deney, harita, oylama, ebru, kukla, orkestra, el yıkama) turları `kesif.ts`, ekranları `kesif-turlar.tsx` ve `sahne-turlar.tsx`, ebrunun hesabı `ebru.ts` içindedir.
- Sınıf panosu ve yazdırılabilir materyaller ayrı tablo değildir; `contents` kayıtlarıdır. Sayfaları `src/scene/sheets.ts` üretir, şablonlar `src/content/design-templates.ts` içindedir. Yönetici `/yonetim/icerikler` ekranında bir şablondan, Tasarla'daki çalışmasından veya PDF yükleyerek yeni materyal ekler.
- Tasarla stüdyosu `src/components/tasarim` altındadır: `studyo.tsx` düzenleyici, `baslangic.tsx` hızlı kurucu, `islem.ts` taşıma, hizalama ve boy hesapları. Hazır düzenler ve temalar `src/scene/duzen.ts` ile `src/scene/cizimler.ts` içindedir. Yeni yazı tipi eklerken `yazilar.ts`, `globals.css` ve `node scripts/font-widths.mjs` birlikte güncellenir. Tasarımlar `user_designs` tablosunda `serbest` türüyle tutulur; ekranda SVG, çıktıda PDF aynı sahneden çizilir.
- Temalar: metinler ve seçimler `src/content/tema-setleri.ts`, her temanın 19 hazır sayfası `src/scene/tema-seti.ts`, beş günlük akış `src/content/tema-haftasi.ts` içindedir. PDF `/api/tema/<adres>/pdf?sayfa=<sayfa>` adresinden, önizlemeyle aynı düzenle anlık üretilir. Hazır sayfa düzenleri değişince önizlemeleri `node --experimental-strip-types scripts/tema-onizleme.mjs https://minikfikirler.vercel.app` ile, kapakları `scripts/tema-kapak.mjs` ile yenileyin. Yönetimden eklenen tema da seçilen çizim temasıyla aynı seti otomatik alır.
- Ana sayfa, Tasarla ve hediye kutusu tanıtımındaki örnekler hazır resimdir (`public/tasarim`): liste `src/content/tasarim-ornek.ts`, üretim `node --experimental-transform-types scripts/tasarim-onizleme.mjs`. Kutu şablonu, biçim ya da çalışma kâğıdı düzeni değişince yeniden çalıştırın.
- Hediye kutusu (kodda “kılıf”): kalıp, ölçü hesabı ve şablonlar `src/scene/kilif.ts` içindedir; seçim ekranı `/panel/tasarla?bicim=hediye-kutusu` (`kilif-kurucu.tsx`), tanıtım `/tasarla/karne-hediye-kutusu`. Kutu gerçek ölçüsünde basılır; PDF'i “sayfaya sığdır” ayarıyla basılmamalıdır.
- Hafiflik: bağlantılar `src/components/link.tsx` üzerinden verilir (sayfayı önceden yüklemez). zod şemaları `*-sema.ts` dosyalarındadır, tarayıcıya giden bileşenler onları içe aktarmaz. Oyun ekranları `src/games/ekranlar.ts` ile yalnızca gerektiğinde iner.
- Fotoğraflı takvim: yeni takvim oluşturma kaldırıldı, daha önce kaydedilmiş takvimler stüdyoda açılıp düzenlenir. Şablonlar `src/scene/takvim-sablon.ts`, ay çizimi ve özel günler `src/scene/takvim.ts` içindedir. Dinî bayram tarihleri yalnızca `DINI` listesindeki yıllar için işaretlenir; yeni yıl gelince Diyanet takvimine bakılarak oraya eklenir. Arka plan silme `public/arka-plan` altında, tamamen kullanıcının cihazında çalışır; fotoğraf hiçbir yere gönderilmez.
- Ücretsiz ve Premium ayrımı: hazır oyunlar Premium'dur; yalnızca `ACIK_OYUNLAR` listesindekiler (`src/games/catalog.ts`) üye olmadan açılır. Masalların adı, kapağı ve özeti herkese, metni ve sesi en az ücretsiz üyelere açıktır (`can_open_content`). Laboratuvar etkinliklerinin yalnızca ilk örnek sayfası ücretsizdir (`sayfaAcik`). Tasarla'da ücretsiz çizimler `UCRETSIZ_CIZIM` listesindedir ve kaydederken sunucuda denetlenir. Sayı sınırları `ucretsiz_limitler` ayarındadır.
- `npx vitest run tests/atolye.test.ts` baskı denetimini yapar ve örnek çıktıları `tmp/atolye-*.pdf` olarak yazar.
- `src/server` yalnızca sunucuda çalışan kod. `ai/providers.ts` ve `payments/` yeni sağlayıcı eklenecek yerlerdir.

### Güvenlik

- Yetki kaynağı veritabanıdır: her tabloda RLS açıktır. `contents` herkese açık tanıtım bilgisini, `content_details` ve `content_files` yalnızca hakkı olanın okuyabildiği asıl içeriği tutar.
- Kullanıcı kendi rolünü değiştiremez. Yönetim işlemleri rolü veritabanında yeniden denetler ve tetikleyicilerle `audit_logs` tablosuna yazılır.
- API, ödeme ve SMTP anahtarları AES-256-GCM ile şifreli saklanır, tarayıcıya yalnızca son dört hanesi gider.
- Üyelik yalnızca imzası ve tutarı doğrulanan ödeme bildirimiyle ya da yöneticinin tanımlamasıyla açılır.

## Maarif Modeli müfredat verisi

Resmî program `supabase/curriculum/okul-oncesi-2026.json` dosyasında, belge adresi, SHA-256 özeti, erişim tarihi ve her kaydın sayfa numarasıyla durur. `npm run db:push` bu veriyi **taslak sürüm** ve **doğrulama bekliyor** olarak yükler; öğretmenler hiçbirini görmez.

1. `/yonetim/maarif/dogrulama`: her sayfayı resmî PDF ile karşılaştırıp doğrulayın.
2. `/yonetim/maarif`: sürümü etkinleştirin. Yalnızca doğrulanmış kayıtlar görünür.
3. `/yonetim/maarif/eslestirmeler`: içerik, tema ve oyunları eşleştirip incelemeye gönderin. Yönetici veya **Uzman** rolü onaylar; editör onaylayamaz.

- Doğrulanmış bir kaydın metni değişirse kayıt yeniden doğrulama ister. Eşleştirme veya içeriğin yaş grubu değişirse uzman onayı düşer.
- Yeni program çıktığında yeni sürüm ekleyip CSV ya da JSON aktarın, eski sürümle karşılaştırın ve etkinleştirin. Eski veri ve eşleştirmeler silinmez, onaylar da taşınmaz; “Güncellenmesi gerekenler” listesinden yeniden incelenir.
- Akışın uçtan uca denetimi, taslak sürüm isteyen ayrı bir veri klasöründe çalışır: `LOCAL_DB_DIR` değişkenini boş bir klasöre ayarlayıp yerel sunucuyu açın, sonra `npm run smoke:maarif`.

## İçerik kuralları

- Başlangıçtaki 135 içerik **örnek** olarak işaretlidir ve uzman incelemesinden geçmemiştir. İnceleme yapıldıkça yönetim panelinde “Kontrol eden uzman” alanını doldurup örnek işaretini kaldırın.
- Maarif Modeli eşleştirmesi örnek içeriklerin hiçbirinde yapılmamıştır; `/yonetim/maarif/eslestirmeler` ekranından yapılır ve uzman onayıyla yayımlanır.
- Gizlilik, kullanım ve lisans metinleri taslaktır; yayından önce hukukçuya inceletin.

## Yapay Zekâ Etkinlik Stüdyosu

Öğretmen `/panel/etkinlik-studyosu`, yönetim `/yonetim/studyo` adresinden etkinlik hazırlar; uzman onaylayınca `/okul-oncesi-etkinlikleri` altında yayımlanır. Üretim için yönetim panelindeki **Yapay zekâ** sayfasından veya `GEMINI_API_KEY` ve `GEMINI_MODEL` (ya da `OPENAI_API_KEY` ve `OPENAI_MODEL`) değişkenleriyle anahtar ve model tanımlayın. Anahtar yokken elle hazırlama, onay ve yayın çalışır. Mimari kararlar: [docs/etkinlik-studyosu.md](docs/etkinlik-studyosu.md).

## Kavram ve Dikkat Laboratuvarı

- Etkinlikler `interactive_games` tablosunda, `module = 'laboratuvar'` olan kategorilerde durur; favori, plan, eşleştirme ve yetki kuralları oyunlarla ortaktır.
- Hazır 40 etkinliğin yaşa göre oyunu ve sayfası `src/games/lab.ts`, metinleri `src/games/lab-catalog.ts` içindedir. Metni değiştirince `npm run seed:build` çalıştırın.
- Panelden eklenen etkinlikte her yaşın oyunu, sayfası, yönergesi ve beklenen düşünmesi ayrı hazırlanır (`/yonetim/laboratuvar`).
- Yazdırılabilir sayfayı değiştirmek uzman onayını düşürür; eşleştirme silinmez, yeniden inceleme bekler.
- Renge dayanan sayfalarda siyah-beyaz çıktı sunulmaz (`renkGerek`).

## Minik Atölye (kalıplı sanat etkinlikleri)
- Kalıplar `src/scene/atolye.ts` içinde kodla çizilir; her setin renkli, boyamalı ve boş sürümü aynı kalıptan çıkar. Tanıtım `src/content/minik-atolye.ts`, öğretmen metinleri `src/content/seed-minik-atolye.ts` içindedir.
- Setler veritabanına “yayına hazır” durumunda eklenir; siteye yalnızca yönetici `/yonetim/atolye` ekranından yayına alınca çıkar. `npm run db:push` yayındaki ya da düzenlenmiş seti değiştirmez.
- Kapak, adım ve sayfa resimleri kalıbın kendisinden üretilir, yapay zekâ kullanılmaz: `node --experimental-strip-types scripts/atolye-resim.mjs [set]`. Kalıp değişince yeniden çalıştırın.
- Minik'in sitedeki hâlleri yayındaki oyun çizimlerinden hazırlanır: `node --experimental-strip-types scripts/minik-resim.mjs`. Boyutları değişirse `src/components/minik.tsx` içindeki ölçüleri güncelleyin.

## Boyama sayfaları

`/boyama` altında yaşa, türe ve konuya göre 134 sayfa vardır. Çizgiler yapay zekâ çağrısı yapılmadan, sitenin kendi çizimlerinden ve vektör parçalardan üretilir.

- Metinler `src/content/seed-boyama.ts`, sayfa tarifleri `scripts/boyama/sayfalar.mjs` içindedir. Üretim: `node --experimental-strip-types scripts/boyama/uret.mjs <çizim klasörü> [kod…]`. Çizgiyi `src/assets/boyama/<kod>.json`, tanıtım kartını `public/boyama/<kod>.jpg` olarak yazar.
- Premium sayfanın büyük resmi `public` klasörüne yazılmaz; `/api/boyama/<id>` yetkiyi denetleyerek gösterir. Ücretsiz sayfanın `<kod>-s.webp` dosyası herkese açıktır.
- Yeni sayfalar `yayina-hazir` eklenir; yönetici `/yonetim/boyama` ekranında resimlerine bakıp yayına alır.
- PDF seçenekleri: tam sayfa, bir kâğıda iki, dört kâğıtlık dev boy, tek kâğıtlık öğretmen yönergesi. `/api/boyama/kitap` seçilen sayfalardan kapaklı kitap yapar.

## İngilizce oyunlar

`/okul-oncesi-ingilizce-oyunlar` sayfasında sekiz oyun ve dinlenebilir sözcük kartları vardır. Yönerge Türkçe, öğretilen sözler İngilizcedir.

- Sözcükler, turlar ve sözcük kartları `src/games/ingilizce.ts`, ekranlar `ingilizce-turlar.tsx`, hareket eden çocuk ve parmaklar `figur.tsx`, şarkıların sözleri ve ezgileri `sarkilar.ts` içindedir. Sözler bu proje için yazıldı, ezgiler anonimdir.
- İngilizce söz her yerde `en("…")` ile işaretlenir; seslendirmede ve cihaz sesinde dil bu işaretten anlaşılır. Kaydı olmayan söz cihazın İngilizce sesiyle okunur, o da yoksa ekranda “öğretmenimiz okusun” notu çıkar.
- Şarkılar `/yonetim/oyun-varliklari` sayfasındaki “İngilizce şarkılar” bölümünden ElevenLabs Müzik'e söyletilir ya da başka yerde hazırlanan MP3 eklenir. Her hecenin anı `src/games/sarki-zaman.ts` ile hesaplanıp kayıtla saklanır; yayında kaydı olmayan şarkının yalnızca ezgisi çalar.
- Sayfanın metinleri ve haftalık kullanım örneği `src/content/ingilizce.ts` içindedir. Yayında İngilizce oyun yoksa sayfa, ana sayfa ve panel bölümleri görünmez.

## Öğretmen hareketleri

`/yonetim/hareketler` öğretmenlerin siteyi kullanıp kullanmadığını gösterir: ziyaret, başlatılan oyun ve masal, alınan PDF, hazırlanan çalışma sayısı.

- Kayıtlar `usage_visits` ve `usage_events` tablolarında, yalnızca veritabanı işlevleriyle yazılır; yönetici dışında kimse okuyamaz. Yönetim ekibinin hareketi yazılmaz, çalışmaların adı ve içeriği kayda girmez, bir yıldan eskiler silinir.
- Üye olmayan ziyaretçide yalnızca günün toplam sayısı artar (`usage_daily`); çerez ya da cihaz kimliği kullanılmaz.

## Oyun çizim ve sesleri

Akıllı tahta oyunlarındaki çizimler, sahneler ve seslendirmeler `/yonetim/oyun-varliklari` sayfasında üretilir. Üretilen parça yönetici yayına alana kadar yalnızca yönetimde görünür; eski hâli silinmez, arşive geçer. Yayında çizim yoksa elle çizilmiş yedeği, yayında ses yoksa cihazın Türkçe sesi kullanılır.

- Çizim için **Yapay zekâ** sayfasındaki çizim modeli, ses için Gemini veya aynı sayfadan anahtarı girilen ElevenLabs kullanılır. Toplam harcama, sayfadaki bütçeye yaklaşınca üretim durur.
- ElevenLabs üyelikteki harfle çalışır; TL bütçesine yazılmaz. Her söz ayrı okutulur: toplu okutulup zaman bilgisiyle bölününce kısa sözler kayabiliyor. Türkçe ve İngilizce sözler ayrı ayrı, istenirse farklı sesle okutulabilir. Hesapta 2.000 harf kalınca üretim durur. Hayvan ve araç sesleri ayrı düğmeyle üretilir. Denemek için `node scripts/sahte-elevenlabs.mjs` ve `ELEVENLABS_BASE_URL`.
- Oyunlardaki cümleler değişirse `npm run soz:liste` ile `src/games/sozler.json` yenilenir; panel eksik sesleri gösterir.
- Para harcamadan denemek için `node scripts/sahte-gemini.mjs` çalıştırılır ve yerel sunucu `GEMINI_BASE_URL=http://127.0.0.1:54401` ile açılır.

Tek bir sesi düzeltmek için aynı sayfada sesi arayıp **Düzenle**'ye basın: başka bir yazılışla yeniden okutabilir (oyunda görünen yazı değişmez), kendi sesinizi kaydedebilir, dosya yükleyebilir, kırpabilir ya da eski kayda dönebilirsiniz. Hep yanlış okunan sözcükler **Okunuş sözlüğü**'ne yazılır (`system_settings.oyun_okunus`). Yönetimin kendi eklediği sesler `voice = 'elle'` ile tutulur; toplu seslendirme onlara dokunmaz. Mikrofon izni yalnızca `/yonetim` altında açıktır.
