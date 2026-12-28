"use client";
import { useEffect, useState } from "react";
import * as A from "@/server/actions/admin";
import type { ModelInfo, ModelList } from "@/server/ai/catalog";
import type { Result } from "@/lib/utils";
import { ActButton, Field, SecretInput } from "./admin";
import { useAction } from "./client";
type P = { provider: string; image_model?: string; image_price_usd?: number; model: string; is_active: boolean; input_price_usd: number; output_price_usd: number };
/** Bir etkinliğin yaklaşık boyu. Gerçek ortalama, kullanım başladıkça sayfanın altındaki Maliyet bölümünde görünür. */
const TOKENS = 6000;
const usd = (n: number, d = 3) => `${n.toLocaleString("tr-TR", { maximumFractionDigits: d })} $`;
const perActivity = (i: number, o: number) => ((i + o) * TOKENS) / 1e6;
const label = (m: ModelInfo) => [`${m.oneri ? "Önerilen: " : ""}${m.ad === m.id ? m.id : `${m.ad} (${m.id})`}`, m.image !== undefined ? `çizim başına ~${usd(m.image)}` : m.input !== undefined && m.output !== undefined ? `etkinlik başına ~${usd(perActivity(m.input, m.output))}` : "fiyatı listemizde yok", m.not].filter(Boolean).join(" · ");
function Models({ l, empty, list, v, on }: { l: string; empty: string; list: ModelInfo[]; v: string; on: (id: string) => void }) {
  return <label className="block"><span className="label">{l}</span><select className="input" value={v} onChange={(e) => on(e.target.value)}><option value="">{empty}</option>{v && !list.some((m) => m.id === v) && <option value={v}>{v} (bu anahtarın listesinde yok)</option>}{list.map((m) => <option key={m.id} value={m.id}>{label(m)}</option>)}</select></label>;
}
export function AiForm({ p, name, hint, ready }: { p: P; name: string; hint?: string; ready: boolean }) {
  const [v, setV] = useState({ ...p, input_price_usd: String(p.input_price_usd), output_price_usd: String(p.output_price_usd), image_model: p.image_model ?? "", image_price_usd: String(p.image_price_usd ?? 0) });
  const [run, busy] = useAction(), [turn, setTurn] = useState(0), [got, setGot] = useState<{ k: string; r: Result<ModelList> } | null>(null), k = `${hint ?? ""}:${turn}`;
  useEffect(() => {
    if (!ready) return; let live = true;
    A.listAiModels(p.provider).catch((): Result<ModelList> => ({ ok: false, error: "Modeller alınamadı. Bağlantınızı kontrol edin." })).then((r) => {
      if (!live) return; setGot({ k, r }); const best = r.ok ? r.data.text.find((m) => m.oneri) : undefined;
      if (best) setV((o) => (o.model ? o : { ...o, model: best.id, input_price_usd: String(best.input ?? 0), output_price_usd: String(best.output ?? 0) }));
    });
    return () => { live = false; };
  }, [ready, k, p.provider]);
  const loading = ready && got?.k !== k, list = !loading && got?.r.ok ? got.r.data : null, fail = !loading && got && !got.r.ok ? got.r.error : null;
  const t = list?.text.find((m) => m.id === v.model), im = list?.image.find((m) => m.id === v.image_model), pickT = (id: string) => { const m = list?.text.find((x) => x.id === id); setV({ ...v, model: id, input_price_usd: String(m?.input ?? 0), output_price_usd: String(m?.output ?? 0) }); }, pickI = (id: string) => setV({ ...v, image_model: id, image_price_usd: String(list?.image.find((x) => x.id === id)?.image ?? 0) });
  const i = Number(v.input_price_usd), o = Number(v.output_price_usd), g = v.image_model ? Number(v.image_price_usd) : 0, one = perActivity(i, o), stale = (t?.input !== undefined && (t.input !== i || t.output !== o)) || (im?.image !== undefined && im.image !== Number(v.image_price_usd));
  const cheap = list?.image.find((m) => m.oneri && m.image), dear = !!cheap && g > cheap.image! * 1.5 && cheap.id !== v.image_model;
  const zero = (v.model && !(i > 0 && o > 0)) || (v.image_model && !(g > 0));
  return <section className="card space-y-4 p-5"><h2 className="text-xl">{name}</h2><SecretInput name={`ai:${p.provider}`} label="API anahtarı" hint={hint} />
    {!ready ? <p className="rounded-xl bg-paper p-3 text-soft">Anahtarınızı kaydedince kullanabileceğiniz modeller burada listelenir.</p> : <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => A.saveAi(v), { ok: "Sağlayıcı kaydedildi." }); }}>
      {loading && <p role="status" className="text-soft">Anahtarınızla kullanılabilen modeller alınıyor...</p>}
      {fail && <div role="alert" className="rounded-xl bg-nar-l p-3"><p>{fail}</p><button type="button" className="btn btn-2 btn-s mt-2" onClick={() => setTurn(turn + 1)}>Yeniden dene</button></div>}
      {list ? <><Models l="Metin modeli" empty="Model seçin" list={list.text} v={v.model} on={pickT} />{p.provider !== "anthropic" && <Models l="Çizim modeli" empty="Kapalı (çizim üretilmez)" list={list.image} v={v.image_model} on={pickI} />}</> : fail && p.model && <Field f={{ k: "model", l: "Metin modeli", h: "Liste alınamadığı için kayıtlı model gösteriliyor" }} v={v.model} on={(x) => setV({ ...v, model: String(x) })} />}
      {v.model && one > 0 && <p className="rounded-xl bg-yaprak-l p-3">Bir etkinlik metni yaklaşık <b>{usd(one)}</b>{g > 0 && <>, bir çizim yaklaşık <b>{usd(g)}</b></>}. 5 dolarla yaklaşık <b>{Math.floor(5 / one).toLocaleString("tr-TR")} etkinlik metni</b>{g > 0 && <> veya <b>{Math.floor(5 / g).toLocaleString("tr-TR")} çizim</b></>} üretilir.<span className="mt-1 block text-sm text-soft">Tahmindir; etkinliğin uzunluğuna göre değişir. Gerçek ortalama aşağıdaki Maliyet bölümünde oluşur.</span></p>}
      {dear && <p className="flex flex-wrap items-center gap-2 rounded-xl bg-gunes-l p-3">Seçtiğiniz çizim modeli önerilenden yaklaşık {Math.round(g / cheap!.image!)} kat pahalı. Çizgi çizimler için önerilen model yeterlidir.<button type="button" className="btn btn-2 btn-s" onClick={() => pickI(cheap!.id)}>Önerilene geç</button></p>}
      {zero && !loading && <p className="rounded-xl bg-gunes-l p-3">Seçtiğiniz modelin fiyatı listemizde yok. Sağlayıcının fiyat sayfasından bakıp aşağıya yazın; yoksa maliyet 0 görünür.</p>}
      {stale && <p className="flex flex-wrap items-center gap-2 rounded-xl bg-gunes-l p-3">Birim fiyatlar listemizdekinden farklı.<button type="button" className="btn btn-2 btn-s" onClick={() => setV({ ...v, ...(t?.input !== undefined ? { input_price_usd: String(t.input), output_price_usd: String(t.output) } : {}), ...(im?.image !== undefined ? { image_price_usd: String(im.image) } : {}) })}>Listedeki fiyatı kullan</button></p>}
      <details open={!!zero || undefined}><summary className="cursor-pointer font-bold">Birim fiyatlar</summary><div className="mt-3 grid grid-cols-2 gap-3"><Field f={{ k: "i", l: "Girdi ($/1M token)", t: "num" }} v={v.input_price_usd} on={(x) => setV({ ...v, input_price_usd: String(x) })} /><Field f={{ k: "o", l: "Çıktı ($/1M token)", t: "num" }} v={v.output_price_usd} on={(x) => setV({ ...v, output_price_usd: String(x) })} />{p.provider !== "anthropic" && <Field f={{ k: "ip", l: "Çizim başına ($)", t: "num" }} v={v.image_price_usd} on={(x) => setV({ ...v, image_price_usd: String(x) })} />}</div>{list && <p className="mt-2 text-sm text-soft">Model seçince kendiliğinden dolar. Fiyat listesi {list.fiyatTarihi} tarihlidir; kesin ücret için sağlayıcının sayfasına bakın.</p>}</details>
      <Field f={{ k: "a", l: "Bu sağlayıcıyı kullan", t: "bool" }} v={v.is_active} on={(x) => setV({ ...v, is_active: !!x })} />
      <div className="flex flex-wrap gap-2"><button className="btn btn-1" disabled={busy || loading}>Kaydet</button><ActButton act={() => A.testAi(p.provider)} ok="Bağlantı çalışıyor.">Kayıtlı modeli test et</ActButton></div></form>}
  </section>;
}
