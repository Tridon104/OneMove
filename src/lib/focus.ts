import {annualById,practiceSet} from "./annual";
import {levelOf,type Track} from "./daily-level";
import {dailyBank} from "./daily-bank";
import {cupBank} from "./cup-bank";
import {tacticPuzzle,type Motif} from "./tactics";
import {PUZZLES,type Puzzle} from "./puzzles";
import {cupPuzzles,dailyPuzzles,pastPositions,todayKey} from "./schedule";
import {dailyTrack} from "./daily-level";
import type {Progress} from "./progress";
import type {Skills} from "./training";

export const names:Record<Motif,[string,string]>={
  mateIn1:["Matto in una","Mate in one"],mateIn2:["Matto in due","Mate in two"],
  mateIn3:["Matto in tre","Mate in three"],mateIn4:["Matto in quattro","Mate in four"],
  fork:["Attacco doppio","Fork"],pin:["Inchiodatura","Pin"],skewer:["Infilata","Skewer"],
  deflection:["Deviazione","Deflection"],discoveredAttack:["Attacco di scoperta","Discovered attack"],
  attraction:["Adescamento","Attraction"],trappedPiece:["Pezzo intrappolato","Trapped piece"],
  sacrifice:["Sacrificio","Sacrifice"],clearance:["Sgombero","Clearance"],
  intermezzo:["Mossa intermedia","In-between move"],quietMove:["Mossa tranquilla","Quiet move"],
  capturingDefender:["Elimina il difensore","Remove the defender"],
  advancedPawn:["Pedone avanzato","Advanced pawn"],hangingPiece:["Pezzo indifeso","Hanging piece"]
};

export function motif(p:Puzzle):Motif{
  return p.tactic?.motif ?? (p.theme==="mate"?"mateIn1":p.theme==="fork"?"fork":"hangingPiece");
}

// Index only on opening training. Keep unseen Cup positions out of practice.
const classic=new Map(PUZZLES.map(p=>[p.id,p]));
let index:Map<string,typeof dailyBank[number]>|undefined;
export function byPuzzleId(id:string){
  if(!id.startsWith("lichess-"))return classic.get(id);
  index??=new Map([...dailyBank,...cupBank].map(row=>["lichess-"+row[0],row]));
  const row=index.get(id);
  return row?tacticPuzzle(row):annualById(id);
}

export function strengths(skills:Skills){
  const stats=new Map<Motif,{key:Motif;clean:number;total:number}>();
  for(const [id,s] of Object.entries(skills)){
    const puzzle=byPuzzleId(id);
    if(!puzzle||!s.attempts)continue;
    const key=motif(puzzle);
    const row=stats.get(key)??{key,clean:0,total:0};
    row.clean+=s.clean;
    row.total+=s.attempts;
    stats.set(key,row);
  }
  // Smooth very small samples so one miss does not eclipse repeated struggles.
  return Array.from(stats.values()).sort((a,b)=>
    (a.clean+1)/(a.total+2)-(b.clean+1)/(b.total+2)||b.total-a.total);
}

export function protectedIds(progress:Progress,date:string){
  return new Set([...dailyPuzzles(date,dailyTrack(progress,date)),...cupPuzzles(date)].map(p=>p.id));
}

export function playableFavourites(progress:Progress,date:string){
  const blocked=new Set([
    ...progress.daily[date]?.completed?[]:dailyPuzzles(date,dailyTrack(progress,date)).map(p=>p.id),
    ...progress.cup[date]?[]:cupPuzzles(date).map(p=>p.id),
  ]);
  return (progress.favourites??[]).map(byPuzzleId).filter((p):p is Puzzle=>!!p&&!blocked.has(p.id));
}

export function focusPlan(progress:Progress,date:string,side:"w"|"b"|"any"){
  const {skills}=progress;
  const stats=strengths(skills);
  const excluded=protectedIds(progress,date);
  const eligible=(p:Puzzle)=>!excluded.has(p.id)&&(side==="any"||p.fen.split(" ")[1]===side);
  const known=Object.keys(skills).map(byPuzzleId).filter((p):p is Puzzle=>!!p&&eligible(p));
  const recent=pastPositions(date,date,dailyTrack(progress,date)).filter(eligible);
  const today=Date.parse(date);
  for(const row of stats){
    if(row.clean===row.total)continue;
    const same=(p:Puzzle)=>motif(p)===row.key;
    const missed=known.filter(p=>same(p)&&skills[p.id].interval===1&&skills[p.id].due<=today)
      .sort((a,b)=>skills[a.id].due-skills[b.id].due);
    const target=missed[0]?.rating??known.find(same)?.rating??recent.find(same)?.rating;
    const distance=(p:Puzzle)=>Math.abs((p.rating??800)-(target??800));
    const fresh=[...recent,...PUZZLES.filter(eligible)].filter(p=>same(p)&&!skills[p.id]&&distance(p)<=400)
      .sort((a,b)=>distance(a)-distance(b));
    const due=known.filter(p=>same(p)&&skills[p.id].due<=today);
    const extras=practiceSet(progress.dailyTrack??4,side,new Set([...excluded,...Object.keys(skills)]),3,Math.floor(today/86400000),row.key);
    const unique=new Map([...missed.slice(0,1),...extras,...fresh,...missed,...due].map(p=>[p.id,p]));
    if(unique.size)return {stats,focus:row,puzzles:[...unique.values()].slice(0,3)};
  }
  return {stats,focus:null,puzzles:[]};
}

export function comeback(progress:Progress,date:string){
  if(!progress.daily[date]?.completed||progress.rematchDay===date)return;
  const previous=todayKey(new Date(Date.parse(date)-86400000));
  const record=progress.daily[previous];
  if(!record?.completed)return;
  const pos=record.marks.findIndex(mark=>mark!=="first");
  if(pos<0)return;
  const puzzle=dailyPuzzles(previous,record.course??1)[pos];
  if(!puzzle||protectedIds(progress,date).has(puzzle.id))return;
  const skill=progress.skills[puzzle.id];
  if(skill&&skill.due-skill.interval*86400000>=Date.parse(date))return;
  return puzzle;
}

// Keep the daily recap independent of later retries in practice.
export function dailySkills(progress:Progress,days:string[]){
  const rows=new Map<Motif,{key:Motif;clean:number;total:number}>();
  for(const date of days){
    const record=progress.daily[date];
    if(!record?.completed)continue;
    dailyPuzzles(date,record.course??1).forEach((p,i)=>{
      const key=motif(p);
      const row=rows.get(key)??{key,clean:0,total:0};
      row.total++;
      if(record.marks[i]==="first")row.clean++;
      rows.set(key,row);
    });
  }
  return [...rows.values()].filter(r=>r.total>=2).sort((a,b)=>b.clean/b.total-a.clean/a.total||b.total-a.total);
}

export function dailyAdvice(progress:Progress,date:string){
  const today=progress.daily[date];
  if(!today?.completed)return;
  const level=levelOf(today.course);
  if(!level||level!==progress.dailyTrack)return;
  const score=today.marks.filter(m=>m==="first").length;
  if(score<=2)return "train";
  if(score===3)return "stay";
  const yesterday=progress.daily[todayKey(new Date(Date.parse(date)-86400000))];
  if(score===5&&yesterday?.completed&&levelOf(yesterday.course)===level&&yesterday.marks.every(m=>m==="first"))return "extra";
}
export function bonusPractice(progress:Progress,date:string,source?:Puzzle){
  const exclude=protectedIds(progress,date);
  if(source)exclude.add(source.id);
  const level=progress.dailyTrack??4;
  const target=source?level:Math.min(8,level+1) as Track;
  const choices=practiceSet(target,"any",exclude,32,Math.floor(Date.parse(date)/86400000),source?motif(source):undefined);
  if(!source&&level===8)choices.sort((a,b)=>b.rating!-a.rating!);
  return choices.find(p=>!progress.skills[p.id])??choices[0];
}

export function collections(progress:Progress,date:string,side:"w"|"b"|"any"){
  const blocked=protectedIds(progress,date);
  const fits=(p:Puzzle)=>side==="any"||p.fen.split(" ")[1]===side;
  const saved=playableFavourites(progress,date).filter(fits);
  const known=Object.entries(progress.skills).sort((a,b)=>b[1].due-a[1].due).flatMap(([id,skill])=>{
    if(blocked.has(id)&&!progress.daily[date]?.completed)return [];
    const puzzle=byPuzzleId(id);
    return puzzle&&fits(puzzle)?[{puzzle,skill}]:[];
  });
  const retry=known.filter(({skill:s})=>s.attempts>s.clean&&s.interval===1).map(x=>x.puzzle);
  const gems=known.filter(({skill:s,puzzle:p})=>s.clean>0&&["mateIn2","mateIn3","mateIn4","sacrifice","discoveredAttack","skewer","fork"].includes(motif(p))).map(x=>x.puzzle);
  const recovered=new Map<string,Puzzle>();
  for(const [key,record] of Object.entries(progress.daily).sort().reverse().slice(0,90)){
    if(!record.completed||!record.marks.includes("retry"))continue;
    dailyPuzzles(key,record.course??1).forEach((p,i)=>{
      if(record.marks[i]==="retry"&&fits(p))recovered.set(p.id,p);
    });
  }
  for(const {puzzle,skill} of known)if(skill.clean>0&&skill.clean<skill.attempts&&skill.interval>1)recovered.set(puzzle.id,puzzle);
  return [saved,retry,gems,[...recovered.values()]];
}
