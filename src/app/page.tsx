import { Suspense } from "react";
import { OneMoveApp } from "@/components/one-move-app";

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="arena">
          <p className="brand">One<span>Move</span></p>
        </main>
      }
    >
      <OneMoveApp />
    </Suspense>
  );
}
