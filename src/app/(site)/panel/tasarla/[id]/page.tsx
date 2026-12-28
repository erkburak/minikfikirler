import { notFound } from "next/navigation";
import { Studyo } from "@/components/tasarim/studyo";
import { requireUser } from "@/server/auth";
import { cizimKatalogu } from "@/server/oyun-varlik";
import { db, must } from "@/server/supabase";
import { resimli, UCRETSIZ_CIZIM } from "@/scene/cizimler";
import { designScene, type DesignKind } from "@/scene/schema";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; if (!/^[0-9a-f-]{36}$/i.test(id)) notFound(); const v = await requireUser(`/panel/tasarla/${id}`), s = await db();
  const [r, liste, dosya] = await Promise.all([s.from("user_designs").select("id,kind,title,data").eq("id", id).maybeSingle().then((x) => must(x) as { id: string; kind: DesignKind; title: string; data: unknown } | null), cizimKatalogu(), s.storage.from("ogretmen-dosyalari").list(v.profile.id, { limit: 200, sortBy: { column: "created_at", order: "desc" } })]); if (!r) notFound();
  const sahne = designScene(r.kind, r.data, r.title), yollar = (dosya.data ?? []).filter((f) => /\.(png|jpg)$/.test(f.name)).map((f) => `${v.profile.id}/${f.name}`);
  // Eski kart, etiket ve çalışma kâğıtları da stüdyoda serbest sayfa olarak açılır.
  return <Studyo key={r.id} row={{ id: r.id, title: r.title }} ilk={r.kind === "serbest" ? sahne : resimli(sahne, (k) => v.premium || UCRETSIZ_CIZIM.has(k))} liste={liste} premium={v.premium} yollar={yollar} />;
}
