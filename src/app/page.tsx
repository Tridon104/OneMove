import { Suspense } from "react";
import { OneMoveApp } from "@/components/one-move-app";

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center bg-[#14110e] text-amber-50">
          <p className="text-sm uppercase tracking-[0.2em] text-amber-200/70">One Move</p>
        </main>
      }
    >
      <OneMoveApp />
    </Suspense>
  );
}
