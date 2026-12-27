"use client";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { Heart } from "lucide-react";
import { toggleGameFavorite } from "@/server/actions/games";
import { cx } from "@/lib/utils";
import { useAction } from "./client";
export function GameFav({ id, name, fav, signedIn, label }: { id: string; name: string; fav: boolean; signedIn: boolean; label?: boolean }) {
  const [on, setOn] = useOptimistic(fav), [, start] = useTransition(), [run] = useAction(), router = useRouter(), t = on ? "Favorilerden çıkar" : "Favorilere ekle";
  return <button type="button" aria-pressed={on} aria-label={`${name}: ${t}`} title={t} className={cx("btn", label ? "btn-2" : "btn-3 btn-s", on && "!text-nar")} onClick={() => { if (!signedIn) return router.push("/giris"); start(() => setOn(!on)); run(() => toggleGameFavorite(id, !on), { ok: on ? "Favorilerden çıkarıldı." : "Favorilere eklendi." }); }}><Heart size={20} fill={on ? "currentColor" : "none"} />{label && (on ? "Favorilerimde" : "Favorilere ekle")}</button>;
}
