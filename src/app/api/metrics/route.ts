import { cupStore } from "@/server/cup-store";
import { todayKey } from "@/lib/schedule";

const events = new Set(["joined","active","started","fast","firstSolve","daily","training","rush","cup",
  "dailyDone","share","collection","install","duel","d1","d7","d30","retry-mate","retry-fork","retry-hanging","retry-tactic"]);

export async function POST(request:Request) {
  const size = Number(request.headers.get("content-length"));
  if (size < 3 || size > 40 || request.headers.get("sec-fetch-site") !== "same-origin" ||
      request.headers.get("content-type") !== "application/json") return new Response(null,{status:400});
  const event = await request.json().catch(()=>null);
  if (!events.has(event)) return new Response(null,{status:400});
  try {
    await (await cupStore()).increment(todayKey(),event);
    return new Response(null,{status:204});
  } catch { return new Response(null,{status:503}); }
}
