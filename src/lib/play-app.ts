// Display context only. Membership and rewards are always checked independently.
// Session storage follows this tab through the guide and back, never another device.
export function isPlayApp() {
  if (typeof window === "undefined") return false;
  if (new URLSearchParams(location.search).get("app") === "android" ||
      document.referrer.startsWith("android-app://com.chessfive.app/") ||
      document.referrer.startsWith("android-app://com.chessfive.daily/")) return true;
  try { return sessionStorage.getItem("cf-android") === "1"; }
  catch { return false; }
}

export function rememberPlayApp() {
  if (!isPlayApp()) return;
  try { sessionStorage.setItem("cf-android","1"); }
  catch { /* The launch parameter also survives the in-game history. */ }
}

// This origin is served exclusively by the native asset handler. Never enable
// network services from a query parameter or an imported backup.
export function isLocalPlay(){
  return typeof location!=="undefined" && location.origin==="https://local.chessfive.invalid";
}
