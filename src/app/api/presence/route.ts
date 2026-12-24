import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { cupStore, playerId } from "@/server/cup-store";

const COOKIE = "one-move-presence";

export async function POST(request: NextRequest) {
  const site = request.headers.get("sec-fetch-site");
  if ((site && site !== "same-origin") || request.headers.get("x-onemove") !== "presence") {
    return new NextResponse(null, { status: 403 });
  }
  const cookie = request.cookies.get(COOKIE)?.value ?? "";
  const token = /^[a-f0-9-]{36}$/.test(cookie) ? cookie : randomUUID();
  try {
    const online = await (await cupStore()).presence(playerId(token), Date.now());
    const response = NextResponse.json({ online }, { headers: { "Cache-Control": "private, no-store" } });
    response.cookies.set(COOKIE, token, {
      httpOnly: true, secure: request.nextUrl.protocol === "https:", sameSite: "strict",
      path: "/api/presence", maxAge: 120,
    });
    return response;
  } catch {
    return new NextResponse(null, { status: 503 });
  }
}
