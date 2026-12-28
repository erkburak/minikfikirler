// Çalışan yerel sunucuda Kavram ve Dikkat Laboratuvarı'nı yoklar. smoke ile aynı anda çalıştırmayın: hız sınırı sayacını sıfırlar.
const { APP, API } = hedef(), SVC = { apikey: "sb_secret_yerel", authorization: "Bearer sb_secret_yerel", "content-type": "application/json" }, bad = []; let n = 0;
const ok = (c, m) => { n++; if (!c) bad.push(m); };
const rest = async (p, o = {}) => { const r = await fetch(`${API}/rest/v1/${p}`, { ...o, headers: { ...SVC, prefer: "return=representation,resolution=merge-duplicates", ...o.headers } }); const j = await r.json().catch(() => null); if (!r.ok) throw new Error(p + " " + JSON.stringify(j)); return j; };
const login = async (u) => { const r = await fetch(`${API}/auth/v1/token?grant_type=password`, { method: "POST", body: JSON.stringify({ email: `${u}@yerel.test`, password: "yerel-deneme-1" }) }), s = await r.json(); const v = "base64-" + Buffer.from(JSON.stringify(s)).toString("base64url"), ch = v.match(/.{1,3180}/g); return { id: s.user.id, cookie: ch.length === 1 ? `sb-127-auth-token=${v}` : ch.map((c, i) => `sb-127-auth-token.${i}=${c}`).join("; ") }; };
const get = (p, u, o = {}) => fetch(APP + p, { redirect: "manual", ...o, headers: { ...(u ? { cookie: u.cookie } : {}), ...o.headers } });
const each = async (l, f, k = 6) => { const q = [...l]; await Promise.all(Array.from({ length: k }, async () => { while (q.length) { const x = q.shift(); try { await f(x); } catch (e) { bad.push(`${JSON.stringify(x)}: ${e.message}`); } } })); };
const [T, P, A] = await Promise.all(["ogretmen", "premium", "admin"].map(login));
const page = async (p, u, want = 200) => { const r = await get(p, u), t = await r.text(); ok(r.status === want, `${p} → ${r.status} (beklenen ${want})`); if (want === 200) { ok(!/NaN|Invalid Date|>undefined<|\[object Object\]/.test(t.replace(/<script[\s\S]*?<\/script>/g, "")), `${p} bozuk metin`); ok((t.match(/<h1/g) ?? []).length === 1, `${p} h1 sayısı ${(t.match(/<h1/g) ?? []).length}`); } return t; };
const t0 = Date.now(), B = "/kavram-ve-dikkat", AGES = ["36-48", "48-60", "60-72"], reset = () => rest("rate_limits?key=neq.-", { method: "DELETE" });
// Hazır etkinlikler Premium'dur, yalnızca ilk örnek sayfaları ücretsizdir. İki yolu da denetlemek için bir bölümü geçici olarak ücretsiz yapılır.
const paidIds = (await rest("interactive_games?select=id&engine=eq.hazir&is_premium=eq.true&order=slug")).filter((_, i) => i % 2).map((g) => g.id), paid = (on) => rest(`interactive_games?id=in.(${paidIds.join(",")})`, { method: "PATCH", body: JSON.stringify({ is_premium: !on }) }); await paid(true);
const cats = await rest("interactive_game_categories?select=id,slug&module=eq.laboratuvar"), rows = (await rest("interactive_games?select=id,slug,name,is_premium,category_id&engine=eq.hazir&status=eq.yayinda")).map((g) => ({ ...g, cat: cats.find((c) => c.id === g.category_id)?.slug })).filter((g) => g.cat); ok(cats.length === 6 && rows.length === 40, `kategori ${cats.length}, etkinlik ${rows.length}`);
const pdf = async (p, u) => { const r = await get(p, u), b = Buffer.from(await r.arrayBuffer()); return { s: r.status, ok: r.status === 200 && b.subarray(0, 5).toString() === "%PDF-" && b.length > 3000 }; };
// Liste, kategori ve süzgeçler
await each([B, ...cats.map((c) => `${B}/${c.slug}`), `${B}?yas=36-48&erisim=ucretsiz`, `${B}?q=yokboyleetkinlik`, `${B}?onay=onayli`, `${B}?kavram=örüntü&sure=kisa`], (p) => page(p));
{ const t = await page(`${B}/oruntu-etkinlikleri`); ok(t.includes("application/ld+json") && /rel="canonical"[^>]*kavram-ve-dikkat\/oruntu-etkinlikleri/.test(t), "kategori SEO"); const u = await page(`${B}?tur=${encodeURIComponent("kes-yapıştır")}`); ok(!u.includes("Bu aramaya uygun"), "etkinlik türü süzgeci boş"); const a = await page("/akilli-tahta"); ok(!rows.some((g) => a.includes(`/oyunlar/${g.slug}"`) || a.includes(`/${g.cat}/${g.slug}"`)), "laboratuvar etkinliği tahta listesinde"); }
for (const p of [`${B}/yok`, `${B}/oruntu-etkinlikleri/yok`, `${B}/oruntu-etkinlikleri/golgeyi-bul`]) ok((await get(p)).status === 404, p + " 404 değil");
{ const g = rows[0], r = await get(`/oyunlar/${g.slug}`), q = await get(`${B}/yanlis/${g.slug}`); ok(r.status === 308 && r.headers.get("location")?.endsWith(`/${g.cat}/${g.slug}`), "oyun adresi yönlenmiyor"); ok(q.status === 308, "yanlış kategori yönlenmiyor"); }
// Her etkinlik: üç yaş, rehber, erişim
await each(rows, async (g) => {
  const h = `${B}/${g.cat}/${g.slug}`, seen = new Set();
  for (const a of AGES) { const t = await page(`${h}?yas=${a}`, P); for (const s of ["Tahtada", "Kâğıtta", "Çocuklara yönerge", "Beklenen düşünme", "Etkinliğin amacı", "Hazırlık", "Birlikte konuşalım", "Gözlem önerileri", "Kolaylaştırmak için", "Zorlaştırmak için", "Günlük yaşamda", "Maarif Modeli ile İlişkisi", "Benzer etkinlikler", "PDF indir"]) ok(t.includes(s), `${g.slug} ${a}: ${s} yok`); ok(!t.includes("Maarif Modeli ile eşleştirilmiştir"), g.slug + " onaysız ama eşleşmiş"); seen.add(t.match(/Beklenen düşünme<\/p><p>([^<]*)/)?.[1]); }
  ok(seen.size === 3, g.slug + " yaşa göre değişmiyor"); const f = await (await get(h, T)).text(); ok(f.includes("Tahta oyunu Premium üyelere açık") === g.is_premium && f.includes("/api/laboratuvar/") && f.includes("Çalışma sayfası ön izlemesi"), g.slug + " ücretsiz üyede yanlış erişim"); const f2 = await (await get(h + "?sayfa=2", T)).text(); ok(f2.includes("Bu örnek Premium üyelere açık") === g.is_premium && f2.includes("Çalışma sayfası ön izlemesi") !== g.is_premium, g.slug + " ikinci örnek yanlış erişim"); await page(h);
});
// PDF: yetki ve bütünlük
let k = 0;
await each(rows.flatMap((g) => AGES.map((a) => [g, a])), async ([g, a]) => { if (k++ % 12 === 0) await reset(); const u = `/api/laboratuvar/${g.id}/pdf?yas=${a}`; ok((await pdf(u, P)).ok, `PDF ${g.slug} ${a}`); if (a === "48-60") { ok((await pdf(u)).s === 401, `anonim PDF ${g.slug}`); ok((await pdf(u, T)).ok, `ücretsiz üye ilk PDF ${g.slug}`); ok((await pdf(u + "&sayfa=2", T)).ok !== g.is_premium, `ücretsiz üye ikinci PDF ${g.slug}`); ok((await pdf(u + "&sb&sayfa=3", P)).ok, `siyah-beyaz PDF ${g.slug}`); } });
await reset(); { const g = rows[0]; ok((await pdf(`/api/laboratuvar/${g.id}/pdf?yas=48-60&gozlem`, P)).ok, "gözlem sayfası"); ok((await pdf(`/api/laboratuvar/${g.id}/pdf?yas=99`, P)).s === 404, "geçersiz yaş"); }
// Panelde hazırlanan premium etkinlik: veri yalnızca üyeye; taslak kimseye
{
  const tur = (s) => ({ aciklama: "", sorular: [], maarif: { surum: "", ciktilar: [], bilesenler: [] }, turlar: [{ id: "1", ask: s, items: [{ id: "a", label: "Bir", art: "kedi", ok: true }, { id: "b", label: "İki", art: "kopek" }], bins: [], sor: [] }] });
  const [g] = await rest("interactive_games", { method: "POST", body: JSON.stringify({ slug: "duman-lab-" + Date.now(), name: "Duman", summary: "Deneme", category_id: cats[0].id, engine: "ozel", is_premium: true, status: "yayinda", age_groups: ["36-48", "48-60"] }) }), h = `${B}/${cats[0].slug}/${g.slug}`;
  await rest("interactive_game_data?on_conflict=game_id", { method: "POST", body: JSON.stringify({ game_id: g.id, data: { tur: "secme", yaslar: { "36-48": tur("GIZLIKUCUK"), "48-60": tur("GIZLIBUYUK") }, sayfalar: {} } }) });
  for (const [u, can] of [[undefined, false], [T, false], [P, true]]) ok((await (await get(h + "?yas=48-60", u)).text()).includes("GIZLIBUYUK") === can, `premium etkinlik verisi ${can ? "açılmıyor" : "sızıyor"}`);
  ok((await pdf(`/api/laboratuvar/${g.id}/pdf?yas=48-60`, P)).ok, "hazırlanan etkinliğin PDF'i"); ok((await pdf(`/api/laboratuvar/${g.id}/pdf?yas=48-60`, T)).s === 403, "hazırlanan premium PDF sızıyor"); await page(`/yonetim/laboratuvar/${g.id}`, A);
  await rest(`interactive_games?id=eq.${g.id}`, { method: "PATCH", body: JSON.stringify({ status: "taslak" }) }); ok((await get(h, P)).status === 404 && (await pdf(`/api/laboratuvar/${g.id}/pdf?yas=48-60`, P)).s === 404, "taslak etkinlik açık"); await rest(`interactive_games?id=eq.${g.id}`, { method: "DELETE" });
}
// Yönetim
await each(["", "?q=örüntü&durum=yayinda", "/kategoriler", `/${rows[0].id}`].map((x) => "/yonetim/laboratuvar" + x).concat(`/yonetim/maarif/eslestir/oyun/${rows[0].slug}`), async (p) => { ok((await get(p)).status === 307, `${p} anonim açılıyor`); ok(!/Yaşa göre uyarlama|Yeni etkinlik/.test(await (await get(p, T)).text()), `${p} öğretmene açık`); await page(p, A); });
const sm = await (await get("/sitemap.xml")).text(); ok(sm.includes(`${B}/oruntu-etkinlikleri<`) && rows.every((g) => sm.includes(`${B}/${g.cat}/${g.slug}<`) && !sm.includes(`/oyunlar/${g.slug}<`)), "sitemap");
await paid(false);
console.log(`${n} denetim, ${bad.length} sorun, ${Math.round((Date.now() - t0) / 1000)} sn`); bad.slice(0, 40).forEach((b) => console.log("✗", b)); process.exitCode = bad.length ? 1 : 0;import { hedef } from "./smoke-hedef.mjs";

