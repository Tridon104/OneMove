import {closeSync, constants, fstatSync, openSync, readFileSync} from "node:fs";
import {isAbsolute} from "node:path";

// Read only operator-configured paths, never a request parameter. Reopen on
// each use so rotating a key doesn't require a redeploy or restarting Node.
export function privateKey(name: "ADMOB_CLIENT" | "PLAY_SERVICE_ACCOUNT" | "PLAY_TOKEN_KEY" | "PLAY_TEST_KEY" | "STRIPE_SECRET_KEY" | "ADMIN_SECRET" | "CRON_SECRET" | "MAIL_API_TOKEN" | "META_ACCESS_TOKEN") {
  const path = process.env[name + "_FILE"];
  if (path === undefined) {
    const key = process.env[name];
    return key && key.length >= 32 ? key : undefined;
  }
  if (!isAbsolute(path)) return;
  try {
    const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const file = fstatSync(fd);
      if (!file.isFile() || (file.mode & 0o077) || file.size > (name==="PLAY_SERVICE_ACCOUNT"?16384:4096)) return;
      const raw = readFileSync(fd, "utf8").trim();
      // Google's service account export is a multi-line JSON document.
      // Keep the printable-token rule unchanged for every other secret.
      if(name==="PLAY_SERVICE_ACCOUNT"){
        const value=JSON.parse(raw);
        if(value?.type==="service_account"&&typeof value.client_email==="string"&&typeof value.private_key==="string")return raw;
        return;
      }
      if(name==="ADMOB_CLIENT")return raw;
      const key = name === "MAIL_API_TOKEN" ? raw.replace(/^MAIL_API_TOKEN=/, "") : raw;
      if (/^[!-~]{32,4096}$/.test(key)) return key;
    } finally {
      closeSync(fd);
    }
  } catch {
    // A configured but inaccessible key file must never enable a fallback key.
    return;
  }
}
