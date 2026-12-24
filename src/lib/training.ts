import { PUZZLES, type PuzzleTheme } from "./puzzles";
import { trainingPuzzles } from "./schedule";

export type Skills = Record<string, { attempts: number; clean: number; due: number; interval: number }>;

export function noteAttempt(skills: Skills, id: string, clean: boolean, date: string) {
  const prior = skills[id];
  const interval = clean ? Math.min(28, (prior?.interval ?? 1) * 2) : 1;
  skills[id] = { attempts: (prior?.attempts ?? 0) + 1, clean: (prior?.clean ?? 0) + Number(clean),
    interval, due: Date.parse(date) + interval * 86400000 };
}

export function accuracy(skills: Skills, theme: PuzzleTheme) {
  let total = 0, clean = 0;
  for (const p of PUZZLES) {
    if (p.theme !== theme || !skills[p.id]) continue;
    total += skills[p.id].attempts;
    clean += skills[p.id].clean;
  }
  return total ? Math.round(clean / total * 100) : null;
}

export function smartCourse(skills: Skills, date: string, side: "w" | "b" | "any") {
  const themes = (["hanging", "mate", "fork"] as const).map(theme => {
    const score = accuracy(skills, theme) ?? 50;
    const due = PUZZLES.filter(p => p.theme === theme && skills[p.id]?.due <= Date.parse(date) &&
      (side === "any" || p.fen.split(" ")[1] === side))
      .sort((a,b) => skills[a.id].interval - skills[b.id].interval || skills[a.id].due - skills[b.id].due);
    const fresh = trainingPuzzles(theme, side, date + theme + Object.keys(skills).length)
      .sort((a,b) => (skills[a.id]?.due ?? 0) - (skills[b.id]?.due ?? 0));
    return { score, due, pool: [...new Set([...due, ...fresh])] };
  }).sort((a,b) => a.score - b.score || b.due.length - a.due.length);
  const order = themes[0].score >= 80 ? [0,1,2,2,1,0,2,1,0,2] : [0,1,0,2,0,1,0,2,1,0];
  return order.map(i => themes[i].pool.shift()!);
}
