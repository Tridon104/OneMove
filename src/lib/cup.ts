import { CUP_SIZE, cupPuzzles, todayKey, RATED_CUP_START } from "./schedule";
import { isWinningMove } from "./rules";

export function validUsername(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_]{3,16}$/.test(value);
}

export type CupScore = { hits: number; ms: number; points?: number };
export type CupEntry = CupScore & { name: string; rank: number; mine: boolean; days: number };
export type Standings = { total: number; rows: CupEntry[] };
export type CupTable = { date: string; today: Standings; week: Standings; season: Standings; friends: Standings | null; played: boolean; groupName?: string };
export type CupRound = CupScore & { marks: boolean[] };
export type CupTicket = { id: string; date: string };
export const CUP_ADVANCE_MS = 600;
export const CUP_MAX_MS = 60 * 60 * 1000;

export function weekDates(date: string) {
  const day = new Date(date + "T00:00:00Z");
  const monday = day.valueOf() - ((day.getUTCDay() + 6) % 7) * 86400000;
  return Array.from({ length: 7 }, (_, i) => todayKey(new Date(monday + i * 86400000)));
}

// One point per 100 rating in the target band. A perfect round always earns 120.
export const CUP_POINTS = [8, 10, 12, 14, 16, 18, 20, 22] as const;
export const CUP_TOTAL = CUP_POINTS.reduce((sum, value) => sum + value, 0);
export const LEGACY_WEIGHT = CUP_TOTAL / CUP_SIZE;

export function cupPoints(marks: boolean[]) {
  return marks.reduce((score, hit, i) => score + (hit ? CUP_POINTS[i] : 0), 0);
}

export function compareScores(a: CupRound, b: CupRound, date: string) {
  const difference = date >= RATED_CUP_START ? cupPoints(a.marks) - cupPoints(b.marks) : a.hits - b.hits;
  return difference || b.ms - a.ms;
}

export function clock(ms: number) {
  const tenths = Math.floor(ms / 100);
  const seconds = Math.floor(tenths / 10);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") + "." + tenths % 10;
}

// Only the one move actually played per puzzle is sent. Never trust a client
// total, its clock, its choice of puzzles, or a score received in a share link.
export function scoreMoves(date: string, moves: unknown) {
  if (!Array.isArray(moves) || moves.length !== CUP_SIZE) return null;
  const puzzles = cupPuzzles(date);
  const marks = Array<boolean>(CUP_SIZE).fill(false);
  for (const [i, move] of moves.entries()) {
    if (move === "-") continue;
    if (typeof move !== "string" || !/^[a-h][1-8][a-h][1-8]$/.test(move)) return null;
    const verdict = isWinningMove(puzzles[i], { from: move.slice(0, 2), to: move.slice(2), promotion: "q" });
    if (verdict.reason === "illegal") return null;
    marks[i] = verdict.ok;
  }
  const hits = marks.filter(Boolean).length;
  return date >= RATED_CUP_START ? { hits, points: cupPoints(marks) } : { hits };
}

// Display only. Never merge these examples into CupTable or player statistics.
export function exampleRankings(date: string): CupEntry[] {
  const day = Date.parse(date + "T00:00:00Z") / 86400000;
  const colors = ["Sky", "Mint", "Velvet", "Coral", "Blue", "Gold", "Silver", "Amber", "Ruby", "Lime", "Polar"];
  const animals = ["Lynx", "Fox", "Falcon", "Otter", "Wolf", "Orca", "Tiger", "Panda", "Owl", "Seal", "Hawk", "Koala", "Finch"];
  return Array.from({ length: 5 + day % 6 }, (_, i) => ({
    name: colors[(day + 3*i) % colors.length] + animals[(day + 5*i) % animals.length],
    mine: false, rank: i + 1, days: 1,
    hits: CUP_SIZE - Math.floor(i / 2),
    points: cupPoints(CUP_POINTS.map((_, n) => n >= Math.floor(i / 2))),
    ms: 17500 + i * 4200 + ((day + i * 17) % 40) * 100,
  }));
}
