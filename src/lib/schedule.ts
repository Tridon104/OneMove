import { cupBank } from "./cup-bank";
import { dailyBank } from "./daily-bank";
import { ratedSet } from "./tactics";
import { advanced } from "./daily-positions";
import { PUZZLES, type Puzzle, type PuzzleTheme } from "@/lib/puzzles";

function hashString(input: string) {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number) {
  return function next() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], random: () => number) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function todayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function yesterdayKey(date = new Date()) {
  const copy = new Date(date);
  copy.setUTCDate(copy.getUTCDate() - 1);
  return copy.toISOString().slice(0, 10);
}

function byTheme(theme: PuzzleTheme) {
  return PUZZLES.filter((puzzle) => puzzle.theme === theme);
}

const DAILY_RATINGS = [300,500,1000,1500,2000] as const;

export function dailyPuzzles(dateKey = todayKey(), course: 1 | 2 | 3 = 3): Puzzle[] {
  if (course === 3) return ratedSet(dailyBank, dateKey, 5);
  const random = mulberry32(hashString(`one-move:${dateKey}`));
  const hanging = shuffle(byTheme("hanging"), random);
  const mates = shuffle(byTheme("mate"), random);
  const forks = shuffle(byTheme("fork"), random);
  // Keep the five original IDs so existing Cup courses stay unchanged.
  if (course === 1) return dateKey >= "2026-12-25" ?
    [hanging[0], hanging[1], mates[0], mates[1], forks[0]] :
    [hanging[0], mates[0], hanging[1], mates[1], forks[0]];
  return [hanging[0],hanging[1],mates[0],mates[1],forks[0]].map((p,i)=>({
    ...p, rating: DAILY_RATINGS[i], fen: i===0 || i===2 ? p.fen : advanced[p.id],
  }));
}

export function rushPuzzles(seedKey: string): Puzzle[] {
  const random = mulberry32(hashString(`rush:${seedKey}`));
  const hanging = shuffle(byTheme("hanging"), random);
  const mates = shuffle(byTheme("mate"), random);
  const forks = shuffle(byTheme("fork"), random);
  const queue: Puzzle[] = [];
  for (let i = 0; i < 40; i++) {
    if (i < 4) queue.push(hanging[i % hanging.length]);
    else if (i < 8) queue.push(mates[(i - 4) % mates.length]);
    else if (i % 5 === 0) queue.push(forks[i % forks.length]);
    else if (i % 2 === 0) queue.push(mates[i % mates.length]);
    else queue.push(hanging[i % hanging.length]);
  }
  return queue;
}

export function formatDayLabel(dateKey: string) {
  const date = new Date(`${dateKey}T00:00:00Z`);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function trainingPuzzles(theme: PuzzleTheme, side: "w" | "b" | "any", seed: string) {
  const pool = byTheme(theme).filter(puzzle => side === "any" || puzzle.fen.split(" ")[1] === side);
  return shuffle(pool, mulberry32(hashString(seed))).slice(0, 5);
}

// A shared course separate from Daily Five. Different orientations give the
// same tactic a fresh look while preserving legal moves for both colours.
export function orientPuzzle(puzzle: Puzzle, mirror: boolean, switchSides: boolean): Puzzle {
  if (!mirror && !switchSides) return puzzle;
  const [board, turn, ...rest] = puzzle.fen.split(" ");
  let rows = board.split("/");
  if (mirror) rows = rows.map(row => [...row].reverse().join(""));
  if (switchSides) {
    rows = rows.reverse().map(row => row.replace(/[a-z]/gi,
      man => man === man.toLowerCase() ? man.toUpperCase() : man.toLowerCase()));
  }
  const solution = puzzle.solution.replace(/([a-h])([1-8])/g, (_, file, rank) =>
    (mirror ? "hgfedcba"[file.charCodeAt(0) - 97] : file) + (switchSides ? 9 - Number(rank) : rank));
  return { ...puzzle, solution,
    fen: [rows.join("/"), switchSides ? turn === "w" ? "b" : "w" : turn, ...rest].join(" ") };
}

const cupCourse: PuzzleTheme[] = ["hanging", "mate", "hanging", "fork", "mate", "hanging", "mate", "fork"];
export const CUP_SIZE = cupCourse.length;

// Switch at a UTC boundary so existing tickets and shared scores keep their course.
export const RATED_CUP_START = "2026-12-25";

export function cupPuzzles(date: string) {
  if (date >= RATED_CUP_START) return ratedSet(cupBank, date, CUP_SIZE);
  const random = mulberry32(hashString("cup:v1:" + date));
  const excluded = new Set(dailyPuzzles(date, 2).map(p => p.id));
  const bank = shuffle(PUZZLES.filter(p => !excluded.has(p.id)), random);
  return cupCourse.map(theme => {
    const index = bank.findIndex(p => p.theme === theme);
    return orientPuzzle(bank.splice(index, 1)[0], random() < .5, random() < .5);
  });
}
