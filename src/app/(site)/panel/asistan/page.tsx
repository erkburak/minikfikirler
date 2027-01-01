import Link from "@/components/link";
import { AiParent, AiPlan } from "@/components/ai-tools";
import { Grid } from "@/components/content";
import { PageHead } from "@/components/ui";
import { SKILL_AREAS } from "@/content/types";
import { aiReady } from "@/server/ai/run";
import { requireUser } from "@/server/auth";
import { favoriteIds, getThemes, listContents } from "@/server/contents";
import { AGES } from "@/lib/utils";
export const metadata = { title: "Yardımcı" };
export default async function Page({ searchParams }: { searchParams: Promise<{ yas?: string; tema?: string; alan?: string }> }) {
  const q = await searchParams, [v, themes, on, favs] = await Promise.all([requireUser(), getThemes(), aiReady(), favoriteIds()]), asked = q.yas || q.tema || q.alan, res = asked ? await listContents({ yas: q.yas || undefined, tema: q.tema || undefined, alan: q.alan || undefined, limit: 8 }) : null;
  const sel = (n: "yas" | "tema" | "alan", l: string, o: [string, string][]) => <label><span className="label">{l}</span><select name={n} defaultValue={q[n] ?? ""} className="input"><option value="">Fark etmez</option>{o.map(([k, x]) => <option key={k} value={k}>{x}</option>)}</select></label>;
  return <div className="wrap py-8"><PageHead minik="dusun" title="Yardımcı" desc="Takıldığınız yerde kısa bir başlangıç noktası." />
    <section className="card p-5"><h2 className="text-xl">Etkinlik öner</h2><p className="text-soft">Öneriler yapay zekâdan değil, içerik kütüphanemizden gelir.</p><form className="mt-3 grid items-end gap-3 sm:grid-cols-4">{sel("yas", "Yaş grubu", Object.entries(AGES))}{sel("tema", "Tema", themes.map((t) => [t.slug, t.name]))}{sel("alan", "Beceri alanı", SKILL_AREAS.map((a) => [a, a]))}<button className="btn btn-1">Öneri getir</button></form></section>
    {res && <div className="mt-6">{res.items.length ? <Grid items={res.items} favs={favs} signedIn /> : <p className="rounded-xl bg-gunes-l p-4 font-bold">Bu üç ölçüte birden uyan içerik yok. Birini “Fark etmez” yapın.</p>}</div>}
    <div className="mt-6">{!v.premium ? <p className="rounded-xl bg-gunes-l p-5">Plan yardımcısı ve veli mesajı yardımcısı Premium üyelere açık. <Link href="/panel/uyelik" className="font-extrabold text-nar underline">Premium&apos;u incele</Link></p> : !on ? <p className="rounded-xl bg-gunes-l p-5">Yapay zekâ yardımcısı henüz etkin değil. Etkinleştirildiğinde plan ve veli mesajı taslaklarını burada hazırlayabileceksiniz.</p> : <><AiPlan themes={themes.map((t) => t.name)} /><AiParent /></>}</div></div>;
}
