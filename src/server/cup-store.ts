import {databaseUrl} from "./hostinger";
import { schema } from "./schema";
import { createHash, randomUUID } from "node:crypto";
import { createClient, type Client } from "@libsql/client";
import { CUP_ADVANCE_MS, CUP_MAX_MS, LEGACY_WEIGHT, scoreMoves, weekDates, type CupTable, type Standings } from "@/lib/cup";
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
  constructor(readonly db: Client) {}

  async initialize() {
    await this.db.batch([
      ...schema,
      `CREATE TABLE IF NOT EXISTS cup_attempt (
        player TEXT PRIMARY KEY, ticket TEXT NOT NULL, day TEXT NOT NULL, started INTEGER NOT NULL
      )`,
      "CREATE TABLE IF NOT EXISTS cup_profile (player TEXT PRIMARY KEY, name TEXT UNIQUE COLLATE NOCASE NOT NULL)",
      "CREATE TABLE IF NOT EXISTS cup_hidden (player TEXT PRIMARY KEY)",
      "CREATE TABLE IF NOT EXISTS presence (visitor TEXT PRIMARY KEY, seen INTEGER NOT NULL)",
      "CREATE INDEX IF NOT EXISTS presence_expiry ON presence(seen)",
      "CREATE TABLE IF NOT EXISTS daily_metric (day TEXT, event TEXT, total INTEGER, PRIMARY KEY(day,event))",
      "CREATE TABLE IF NOT EXISTS cup_group (player TEXT PRIMARY KEY, club TEXT NOT NULL, joined TEXT NOT NULL)",
      "CREATE TABLE IF NOT EXISTS cup_club (club TEXT PRIMARY KEY, name TEXT NOT NULL)",
      "CREATE INDEX IF NOT EXISTS attempt_expiry ON cup_attempt(started)",
      `CREATE TABLE IF NOT EXISTS cup_points (
        day TEXT NOT NULL, player TEXT NOT NULL, points INTEGER NOT NULL,
        PRIMARY KEY(day, player)
      )`,
      `CREATE TABLE IF NOT EXISTS cup_best (
        day TEXT NOT NULL, player TEXT NOT NULL, hits INTEGER NOT NULL, ms INTEGER NOT NULL,
        PRIMARY KEY(day, player)
      )`,
    ], "write");
    return this;
  }

  async presence(visitor: string, now: number) {
    const [, , count] = await this.db.batch([
      { sql: "DELETE FROM presence WHERE seen <= ?", args: [now - 120000] },
      { sql: "INSERT OR REPLACE INTO presence VALUES (?, ?)", args: [visitor, now] },
      "SELECT COUNT(*) AS online FROM presence",
    ], "write");
    return Number(count.rows[0].online);
  }

  async increment(day:string, event:string) {
    await this.db.execute({sql:"INSERT INTO daily_metric VALUES (?,?,1) ON CONFLICT(day,event) DO UPDATE SET total=total+1",
      args:[day,event]});
  }

  async start(player: string, now: number, name = nickname(player)) {
    const id = randomUUID();
    const date = todayKey(new Date(now));
    const expiry = todayKey(new Date(now - 31 * 86400000));
    const [, , , attempt] = await this.db.batch([
      { sql: "DELETE FROM cup_attempt WHERE started < ?", args: [now - 86400000] },
      { sql: "DELETE FROM cup_best WHERE day < ?", args: [expiry] },
      { sql: "DELETE FROM cup_points WHERE day < ?", args: [expiry] },
      { sql: `INSERT INTO cup_attempt SELECT ?,?,?,?
          WHERE NOT EXISTS (SELECT 1 FROM cup_best WHERE player=? AND day=?) AND NOT EXISTS(SELECT 1 FROM rejected_name WHERE name=?)
          ON CONFLICT(player) DO UPDATE SET ticket=excluded.ticket, day=excluded.day, started=excluded.started
          WHERE excluded.day > cup_attempt.day`, args: [player, id, date, now, player, date,name] },
      { sql: `INSERT INTO cup_profile SELECT ?,? WHERE EXISTS
          (SELECT 1 FROM cup_attempt WHERE player=? AND ticket=?)
          ON CONFLICT(player) DO UPDATE SET name=excluded.name`, args:[player,name,player,id] },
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
    const score = scoreMoves(date, moves);
    if (!score) return null;
    const ms = Math.floor(elapsed / 100) * 100;
    // Consume once, including a zero score. An abandoned start stays reserved for the day.
    const [, , used] = await this.db.batch([
      { sql: `INSERT INTO cup_best(day, player, hits, ms)
          SELECT day, player, ?, ? FROM cup_attempt WHERE player=? AND ticket=?
          ON CONFLICT(day, player) DO NOTHING`,
        args: [score.hits, ms, player, ticket] },
      { sql: `INSERT INTO cup_points(day, player, points)
          SELECT day, player, ? FROM cup_attempt WHERE player=? AND ticket=?
          ON CONFLICT(day, player) DO NOTHING`,
        args: [score.points ?? score.hits * LEGACY_WEIGHT, player, ticket] },
      { sql: "DELETE FROM cup_attempt WHERE player=? AND ticket=?", args: [player, ticket] },
    ], "write");
    return used.rowsAffected ? { ...score, ms } : null;
  }

  async join(player: string, code: string, date: string) {
    await this.db.execute(code ? {
      sql:"INSERT OR REPLACE INTO cup_group VALUES (?,?,?)", args:[player,playerId(code),date]
    } : {sql:"DELETE FROM cup_group WHERE player=?",args:[player]});
  }

  async deletePlayer(player:string, account=false) {
    await this.db.batch([
      ...(account?[{sql:"UPDATE revenue SET player=NULL WHERE player=?",args:[player]}]:[]),
      ...(account?["cash_source","cash_check","play_scan","play_pass","billing","session","account"].map(table=>({sql:"DELETE FROM "+table+" WHERE player=?",args:[player]})):[]),
      {sql:"DELETE FROM cup_hidden WHERE player=?",args:[player]},
      {sql:"DELETE FROM cup_attempt WHERE player=?",args:[player]},
      {sql:"DELETE FROM cup_points WHERE player=?",args:[player]},
      {sql:"DELETE FROM cup_best WHERE player=?",args:[player]},
      {sql:"DELETE FROM cup_group WHERE player=?",args:[player]},
      {sql:"DELETE FROM cup_profile WHERE player=?",args:[player]},
    ],"write");
  }

  async createClub(player: string, code: string, date: string, name: string) {
    await this.db.batch([
      {sql:"INSERT INTO cup_club VALUES (?,?)",args:[playerId(code),name]},
      {sql:"INSERT OR REPLACE INTO cup_group VALUES (?,?,?)",args:[player,playerId(code),date]},
    ],"write");
  }

  async clubInfo(code: string) {
    const key = playerId(code);
    const result = await this.db.execute({sql:"SELECT (SELECT name FROM cup_club WHERE club=?) AS name, EXISTS(SELECT 1 FROM cup_group WHERE club=?) AS active",args:[key,key]});
    const row = result.rows[0];
    return {exists:!!row?.name || !!row?.active,name:typeof row?.name==="string"?row.name:undefined};
  }

  private async standings(player: string, from: string, to: string, club = ""): Promise<Standings> {
    const data = await this.db.execute({
      sql: `WITH totals AS (
          SELECT player, SUM(hits) AS hits, SUM(ms) AS ms, COUNT(*) AS days,
            SUM(COALESCE(points, hits * ${LEGACY_WEIGHT})) AS points
          FROM cup_best LEFT JOIN cup_points USING (day, player) WHERE day BETWEEN ? AND ? AND hits>0
            AND (?<>'' OR player NOT IN (SELECT player FROM cup_hidden)) AND (?='' OR player IN (SELECT player FROM cup_group WHERE club=?)) GROUP BY player
        ), ranked AS (
          SELECT *, RANK() OVER (ORDER BY points DESC, ms ASC) AS place,
            ROW_NUMBER() OVER (ORDER BY points DESC, ms ASC, player) AS pos, COUNT(*) OVER () AS total
          FROM totals
        )
        SELECT *, (SELECT name FROM cup_profile WHERE player=ranked.player) AS username FROM ranked WHERE pos<=10 OR ABS(pos-(SELECT pos FROM ranked WHERE player=?))<=1 ORDER BY pos`,
      args: [from, to, club, club, club, player],
    });
    return { total: Number(data.rows[0]?.total ?? 0), rows: data.rows.map(row => ({
      name: String(row.username ?? nickname(String(row.player))), mine: row.player === player, rank: Number(row.place),
      hits: Number(row.hits), points: Number(row.points), ms: Number(row.ms), days: Number(row.days),
    })) };
  }

  async table(player: string, date: string): Promise<CupTable> {
    const status = (await this.db.execute({
      sql:`SELECT EXISTS(SELECT 1 FROM cup_attempt WHERE player=? AND day=?
        UNION ALL SELECT 1 FROM cup_best WHERE player=? AND day=?) AS played,
        (SELECT club FROM cup_group WHERE player=?) AS club`,
      args:[player,date,player,date,player]
    })).rows[0];
    const [today, week, season, friends] = await Promise.all([
      this.standings(player, date, date), this.standings(player, weekDates(date)[0], date),
      this.standings(player, date.slice(0,8)+"01", date),
      status.club ? this.standings(player,weekDates(date)[0],date,String(status.club)) : null,
    ]);
    const group = status.club ? (await this.db.execute({sql:"SELECT name FROM cup_club WHERE club=?",args:[String(status.club)]})).rows[0] : undefined;
    return { date, today, week, season, friends, played: !!status.played, ...(typeof group?.name==="string"?{groupName:group.name}:{}) };
  }
}

let ready: Promise<CupStore> | undefined;
export function cupStore() {
  if (!ready) {
    const url = databaseUrl();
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
