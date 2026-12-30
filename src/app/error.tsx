"use client";
import { useEffect } from "react";
import { Empty } from "@/components/ui";
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return <main className="wrap grid min-h-[70dvh] place-items-center"><Empty minik="uzgun" title="Sayfa yüklenemedi" desc="Bağlantıda bir sorun oluştu. Kaydettiğiniz çalışmalar güvende; sayfayı yeniden deneyin."><button className="btn btn-1" onClick={reset}>Yeniden dene</button></Empty></main>;
}
