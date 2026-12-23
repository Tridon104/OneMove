import { createHash, randomUUID } from "node:crypto";
import { createClient, type Client } from "@libsql/client";
import { CUP_ADVANCE_MS, CUP_MAX_MS, scoreMoves, weekDates, type CupTable, type Standings } from "@/lib/cup";
import { CUP_SIZE, todayKey } from "@/lib/schedule";

export function playerId(cookie: string) {
  return createHash("sha256").update(cookie).digest("hex");
}

function nickname(player: string) {
  const tones = ["Mint", "Snow", "Ruby", "Sunny", "Icy", "Sky", "Lime", "Pink",
    "Amber", "Blue", "Jade", "Aqua", "Coral", "Gold", "Swift", "Teal"];
  const animals = ["Fox", "Owl", "Bear", "Puffin", "Seal", "Otter", "Lynx", "Wolf",
    "Fawn", "Swan", "Hawk", "Whale", "Finch", "Panda", "Tiger", "Orca"];
  return tones[parseInt(player[0], 16)] + animals[parseInt(player[1], 16)] + " " + player.slice(2, 6).toUpperCase();
}

export class CupStore {
  constructor(private readonly db: Client) {}

  async initialize() {
    await this.db.batch([
      `CREATE TABLE IF NOT EXISTS cup_attempt (
        player TEXT PRIMARY KEY, ticket TEXT NOT NULL, day TEXT NOT NULL, started INTEGER NOT NULL
      )`,
      "CREATE INDEX IF NOT EXISTS attempt_expiry ON cup_attempt(started)",
      `CREATE TABLE IF NOT EXISTS cup_best (
        day TEXT NOT NULL, player TEXT NOT NULL, hits INTEGER NOT NULL, ms INTEGER NOT NULL,
        PRIMARY KEY(day, player)
      )`,
    ], "write");
    return this;
  }

  async start(player: string, now: number) {
    const id = randomUUID();
    const date = todayKey(new Date(now));
    const [, , attempt] = await this.db.batch([
      { sql: "DELETE FROM cup_attempt WHERE started < ?", args: [now - CUP_MAX_MS] },
      { sql: "DELETE FROM cup_best WHERE day < ?", args: [todayKey(new Date(now - 31 * 86400000))] },
      { sql: `INSERT INTO cup_attempt VALUES (?,?,?,?)
          ON CONFLICT(player) DO UPDATE SET ticket=excluded.ticket, day=excluded.day, started=excluded.started
          WHERE excluded.started - cup_attempt.started >= 1500`, args: [player, id, date, now] },
    ], "write");
    return attempt.rowsAffected ? { id, date } : null;
  }

  async finish(player: string, ticket: string, moves: unknown, now: number) {
    const attempt = (await this.db.execute({
      sql: "SELECT day, started FROM cup_attempt WHERE player=? AND ticket=?", args: [player, ticket],
    })).rows[0];
    if (!attempt) return null;
    const date = String(attempt.day);
    const elapsed = now - Number(attempt.started);
    if (elapsed < (CUP_SIZE - 1) * (CUP_ADVANCE_MS - 50) || elapsed > CUP_MAX_MS) return null;
    const hits = scoreMoves(date, moves);
    if (hits === null) return null;
    const ms = Math.floor(elapsed / 100) * 100;
    // The predicate on the ticket also covers concurrent submissions. Consume it
    // in the same transaction, including attempts that did not improve a best.
    const [, used] = await this.db.batch([
      { sql: `INSERT INTO cup_best(day, player, hits, ms)
          SELECT day, player, ?, ? FROM cup_attempt WHERE player=? AND ticket=? AND ?>0
          ON CONFLICT(day, player) DO UPDATE SET hits=excluded.hits, ms=excluded.ms
          WHERE excluded.hits > cup_best.hits OR (excluded.hits=cup_best.hits AND excluded.ms<cup_best.ms)`,
        args: [hits, ms, player, ticket, hits] },
      { sql: "DELETE FROM cup_attempt WHERE player=? AND ticket=?", args: [player, ticket] },
    ], "write");
    return used.rowsAffected ? { hits, ms } : null;
  }

  private async standings(player: string, from: string, to: string): Promise<Standings> {
    const data = await this.db.execute({
      sql: `WITH totals AS (
          SELECT player, SUM(hits) AS hits, SUM(ms) AS ms, COUNT(*) AS days
          FROM cup_best WHERE day BETWEEN ? AND ? GROUP BY player
        ), ranked AS (
          SELECT *, RANK() OVER (ORDER BY hits DESC, ms ASC) AS place,
            ROW_NUMBER() OVER (ORDER BY hits DESC, ms ASC, player) AS pos, COUNT(*) OVER () AS total
          FROM totals
        )
        SELECT * FROM ranked WHERE pos<=10 OR ABS(pos-(SELECT pos FROM ranked WHERE player=?))<=1 ORDER BY pos`,
      args: [from, to, player],
    });
    return { total: Number(data.rows[0]?.total ?? 0), rows: data.rows.map(row => ({
      name: nickname(String(row.player)), mine: row.player === player, rank: Number(row.place),
      hits: Number(row.hits), ms: Number(row.ms), days: Number(row.days),
    })) };
  }

  async table(player: string, date: string): Promise<CupTable> {
    const [today, week] = await Promise.all([
      this.standings(player, date, date), this.standings(player, weekDates(date)[0], date),
    ]);
    return { date, today, week };
  }
}

let ready: Promise<CupStore> | undefined;
export function cupStore() {
  if (!ready) {
    const url = process.env.TURSO_DATABASE_URL;
    if (!url && (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NETLIFY)) {
      throw new Error("Shared cup storage is not configured");
    }
    const client = createClient({
      url: url || "file:onemove-cup.db",
      authToken: url ? process.env.TURSO_AUTH_TOKEN : undefined,
    });
    ready = new CupStore(client).initialize().catch(error => {
      client.close();
      ready = undefined;
      throw error;
    });
  }
  return ready;
}
