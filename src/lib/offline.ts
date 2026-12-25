export async function prepareOffline() {
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.register("/sw.js", {updateViaCache:"none"});
  void registration.update().catch(()=>undefined);
  const worker = await navigator.serviceWorker.ready;
  const assets = performance.getEntriesByType("resource").map(entry => entry.name)
    .filter(url=>url.startsWith(location.origin + "/_next/static/"));
  worker.active?.postMessage([...new Set(assets)]);
}
