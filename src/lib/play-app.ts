// Display context only. Membership and rewards are always checked independently.
// Session storage follows this tab through the guide and back, never another device.
export function isPlayApp() {
  if (typeof window === "undefined") return false;
  if (new URLSearchParams(location.search).get("app") === "android" ||
      document.referrer.startsWith("android-app://com.chessfive.app/")) return true;
  try { return sessionStorage.getItem("cf-android") === "1"; }
  catch { return false; }
}

export function rememberPlayApp() {
  if (!isPlayApp()) return;
  try { sessionStorage.setItem("cf-android","1"); }
  catch { /* The launch parameter also survives the in-game history. */ }
}
