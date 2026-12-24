import { useEffect, useState } from "react";

export const livePresence = process.env.NEXT_PUBLIC_LIVE_PRESENCE === "true";

// Interpolate the local hourly curve. All visits in the same minute see the same demo.
export function demoPlayers(date: Date) {
  const hourly = [42, 31, 23, 16, 12, 14, 21, 33, 48, 54, 59, 65, 81,
    90, 76, 69, 74, 86, 97, 105, 118, 127, 98, 68, 42];
  const hour = date.getHours();
  const minute = date.getMinutes();
  const base = hourly[hour] + (hourly[hour + 1] - hourly[hour]) * minute / 60;
  return Math.round(base + 3 * Math.sin(date.getDate() + hour * 60 + minute));
}

export function useOnlinePlayers() {
  const [online, setOnline] = useState<number>();
  useEffect(() => {
    if (!livePresence) {
      const update = () => setOnline(demoPlayers(new Date()));
      update();
      const timer = window.setInterval(update, 60000);
      document.addEventListener("visibilitychange", update);
      return () => {
        window.clearInterval(timer);
        document.removeEventListener("visibilitychange", update);
      };
    }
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
