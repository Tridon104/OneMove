import {annualById,practiceSet} from "./annual";
import {levelOf,type Course} from "./daily-level";
import { PUZZLES, type PuzzleTheme } from "./puzzles";
import { cupPuzzles, dailyPuzzles, pastPositions, RATED_CUP_START, todayKey, trainingPuzzles } from "./schedule";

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

type Side = "w" | "b" | "any";
export function ratedPractice(skills:Skills, date:string, side:Side, level:1|2|3, seed:string, course:Course=3) {
  return pastPositions(date, seed, course)
    .filter(p=>p.difficulty===level && (side==="any" || p.fen.split(" ")[1]===side))
    .sort((a,b)=>(skills[a.id]?.due??0)-(skills[b.id]?.due??0))
    .slice(0,5).sort((a,b)=>a.rating!-b.rating!);
}

function ratedReviews(skills:Skills, date:string, side:Side, course:Course) {
  const today = Date.parse(date);
  const pool = pastPositions(date,date,course);
  for (let i=1; i<=30; i++) {
    const day = todayKey(new Date(today-i*86400000));
    if (day<RATED_CUP_START) break;
    pool.push(...cupPuzzles(day));
  }
  return pool.filter(p=>skills[p.id]?.due<=today && (side==="any" || p.fen.split(" ")[1]===side))
    .sort((a,b)=>skills[a.id].interval-skills[b.id].interval || skills[a.id].due-skills[b.id].due);
}

export function smartCourse(skills: Skills, date: string, side: Side, course:Course=3) {
  const track=levelOf(course);
  if(track){
    const today=Date.parse(date);
    const skip=new Set(dailyPuzzles(date,course).map(p=>p.id));
    const review=Object.entries(skills).filter(([id,s])=>!skip.has(id)&&s.due<=today)
      .sort(([,a],[,b])=>a.interval-b.interval||a.due-b.due)
      .flatMap(([id])=>{
        const puzzle=annualById(id);
        return puzzle&&(side==="any"||puzzle.fen.split(" ")[1]===side)?[puzzle]:[];
      }).slice(0,5);
    const seed=Math.floor(today/86400000)+Object.keys(skills).length;
    const fresh=practiceSet(track,side,new Set([...skip,...Object.keys(skills)]),10,seed);
    const fallback=fresh.length<10?practiceSet(track,side,skip,20,seed):[];
    return [...new Map([...review,...fresh,...fallback].map(p=>[p.id,p])).values()].slice(0,10);
  }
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
  const basics = order.map(i => themes[i].pool.shift()!);
  const due = ratedReviews(skills,date,side,course);
  const priority = [...due,...basics.filter(p=>skills[p.id]?.due<=Date.parse(date))];
  const fresh = pastPositions(date,date + Object.keys(skills).length,course)
    .filter(p=>!skills[p.id] && (side==="any" || p.fen.split(" ")[1]===side))
    .slice(0,5).sort((a,b)=>a.rating!-b.rating!);
  return [...new Set([...priority,...fresh,...basics])].slice(0,10);
}
