import { Brand } from "@/components/brand";
import { Suspense } from "react";
import { OneMoveApp } from "@/components/one-move-app";

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="loading-shell" aria-busy="true"><div className="loading-brand"><Brand/></div><div className="loading-placeholder" aria-hidden="true"/><p role="status">Loading · Caricamento…</p></main>
      }
    >
      <noscript><a href="/gioca">ChessFive · Come si gioca</a></noscript>
      <OneMoveApp />
    </Suspense>
  );
}
