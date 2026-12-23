import { Suspense } from "react";
import { OneMoveApp } from "@/components/one-move-app";

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center bg-[#101820] text-[#f4f7fb]">
          <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#9bb0bc]">One Move</p>
        </main>
      }
    >
      <OneMoveApp />
    </Suspense>
  );
}
