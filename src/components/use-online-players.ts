import { useEffect, useState } from "react";

export const livePresence = process.env.NEXT_PUBLIC_LIVE_PRESENCE === "true";

export function useOnlinePlayers() {
  const [online, setOnline] = useState<number>();
  useEffect(() => {
    if (!livePresence) return;
    const controller = new AbortController();
    let pending = false;
    async function refresh() {
      if (document.hidden || pending || !navigator.cookieEnabled) return;
      pending = true;
      try {
        const response = await fetch("/api/presence", {
          method: "POST", headers: { "X-OneMove": "presence" },
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(7000)]),
        });
        const count = response.ok && (await response.json()).online;
        setOnline(Number.isSafeInteger(count) && count > 0 ? count : undefined);
      } catch {
        if (!controller.signal.aborted) setOnline(undefined);
      } finally {
        pending = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 45000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, []);
  return online;
}
