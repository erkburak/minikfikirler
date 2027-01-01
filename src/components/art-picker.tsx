"use client";
import { useState } from "react";
import { ART } from "@/scene/art";
import { fold } from "@/lib/utils";
import { ArtSvg } from "./art-svg";
const GROUPS: Record<string, string> = { hayvan: "Hayvanlar", oyun: "Oyun arkadaşları", deniz: "Deniz", bocek: "Böcekler", meyve: "Meyveler", sebze: "Sebzeler", tasit: "Taşıtlar", uzay: "Uzay", doga: "Doğa", meslek: "Meslekler", duygu: "Duygular", esya: "Eşyalar", muzik: "Müzik", mevsim: "Mevsim", atik: "Geri dönüşüm", saglik: "Sağlık", ozel: "Özel gün", hava: "Hava durumu", vucut: "Vücudumuz", sinif: "Sınıf" };
/** Oyun ve hikâye düzenleyicilerindeki çizim seçici */
export function ArtPicker({ onPick }: { onPick: (a: string) => void }) {
  const [q, setQ] = useState(""), hit = Object.entries(ART).filter(([, a]) => fold(a.name + " " + GROUPS[a.group]).includes(fold(q)));
  return <><input autoFocus className="input" placeholder="Çizim ara: kedi, meyve..." aria-label="Çizim ara" value={q} onChange={(e) => setQ(e.target.value)} />
    <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">{hit.map(([k, a]) => <button key={k} type="button" onClick={() => onPick(k)} className="rounded-xl border border-line p-2 text-xs font-bold hover:border-nar"><ArtSvg art={k} className="mx-auto h-14 w-14" />{a.name}</button>)}{!hit.length && <p className="col-span-full text-soft">Bu adla çizim yok. Başka bir sözcük deneyin.</p>}</div></>;
}
