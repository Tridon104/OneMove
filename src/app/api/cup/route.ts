import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { todayKey } from "@/lib/schedule";
import { cupStore, playerId } from "@/server/cup-store";

const COOKIE = "one-move-player";

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

function player(request: NextRequest) {
  const token = request.cookies.get(COOKIE)?.value ?? "";
  return /^[a-f0-9-]{36}$/.test(token) ? token : "";
}

export async function GET(request: NextRequest) {
  const owner = player(request);
  try {
    return reply(await (await cupStore()).table(owner ? playerId(owner) : "", todayKey()));
  } catch {
    return reply({ error: "unavailable" }, 503);
  }
}

async function readBody(request: NextRequest) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  let length = 0;
  const decoder = new TextDecoder();
  let text = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) return JSON.parse(text + decoder.decode());
    length += value.byteLength;
    if (length > 2048) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

export async function POST(request: NextRequest) {
  const now = Date.now();
  const origin = request.headers.get("origin");
  if (origin && (!URL.canParse(origin) || new URL(origin).host !== request.headers.get("host"))) {
    return reply({ error: "origin" }, 403);
  }
  if (!request.headers.get("content-type")?.startsWith("application/json") ||
      Number(request.headers.get("content-length")) > 2048) return reply({ error: "format" }, 400);
  const input = await readBody(request).catch(() => null);
  const token = player(request);
  try {
    if (input?.action === "start") {
      if (input.date !== todayKey(new Date(now))) return reply({ error: "date" }, 409);
      const owner = token || randomUUID();
      const session = await (await cupStore()).start(playerId(owner), now);
      if (!session) return reply({ error: "wait" }, 429);
      const response = reply(session);
      response.cookies.set(COOKIE, owner, {
        httpOnly: true, secure: request.nextUrl.protocol === "https:", sameSite: "lax",
        path: "/api/cup", maxAge: 180 * 86400,
      });
      return response;
    }
    if (input?.action === "finish" && token && typeof input.id === "string" && input.id.length === 36) {
      const result = await (await cupStore()).finish(playerId(token), input.id, input.moves, now);
      if (result) return reply(result);
    }
    return reply({ error: "invalid" }, 400);
  } catch {
    return reply({ error: "unavailable" }, 503);
  }
}
