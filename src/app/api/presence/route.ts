import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

// Recent browser sessions on this server instance, not a global player count.
const active = new Map<string, number>();
export async function POST(request: NextRequest) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return NextResponse.json({error:"origin"}, {status:403});
  const now = Date.now();
  const previous = request.cookies.get("om-presence")?.value;
  const id = previous && /^[a-f0-9-]{36}$/.test(previous) ? previous : randomUUID();
  for (const [key, seen] of active) if (now - seen > 90000) active.delete(key);
  if (active.size >= 10000 && !active.has(id)) active.delete(active.keys().next().value!);
  active.set(id, now);
  const response = NextResponse.json({online:active.size}, {headers:{"Cache-Control":"no-store"}});
  response.cookies.set("om-presence", id, {httpOnly:true, sameSite:"lax", secure:request.nextUrl.protocol === "https:", path:"/api/presence", maxAge:86400});
  return response;
}
