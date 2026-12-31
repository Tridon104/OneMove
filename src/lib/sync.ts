import {tracks,seasons} from "./daily-level";
import {weeklyXP} from "./daily-summary";
import {kinds,mergeVideos} from "./video-rewards";
import { z } from "zod";
import { welcomeItems,welcomeDays,welcomeXP,defaultProgress, type Progress } from "./progress";
import { WELCOME_BOARDS,LEVEL_BOARDS, THEMES } from "./rewards";

const n=z.int().nonnegative();
const id=z.string().max(100);
const date=z.iso.date();
const track=z.literal(tracks);
const course=z.union([z.literal(2),z.literal(3),track,z.literal(seasons)]).optional();
const round=z.object({hits:n,ms:n,points:n.optional(),marks:z.array(z.boolean()).max(8)});
const review=z.object({due:n, interval:n});
const theme=z.enum([...THEMES,...LEVEL_BOARDS,...WELCOME_BOARDS].map(t=>t.id));
const day=z.object({
  welcome:z.boolean().optional(),usedReserve:z.boolean().optional(),weeklyBonus:z.boolean().optional(),course, marks:z.array(z.enum(["first","retry","miss","study"])).max(5),completed:z.boolean(),chestOpened:z.boolean(),chestXP:z.union([z.literal(50),z.literal(80)]).optional(),
  assisted:z.boolean().optional(),xp:n.optional(),started:n.optional(),ms:n.optional()
}).refine(row=>!row.completed||row.marks.length===5);

// Device permissions, consent, live runs and authentication are never imported.
const color=z.string().regex(/^#[0-9a-f]{6}$/i);
const time=n.max(8640000000000000);
const schema=z.object({
  videos:z.object({
    updated:time,parts:n.max(2),studio:z.object({light:color,dark:color,rim:color}).optional(),royal:n.max(2).optional(),equipped:z.enum(["royal","trial","custom","studio"]).optional(),
    claims:z.array(z.object({at:time,kind:z.enum(kinds),match:n.optional(),spent:z.boolean().optional(),included:z.boolean().optional()})).max(24),
    draft:z.object({light:color,dark:color,rim:color}).optional(),
    custom:z.object({light:color,dark:color,rim:color,until:time}).optional(),
    trial:z.object({id:theme,until:time}).optional()
  }).optional(),
  xp:n,streak:n,bestStreak:n,lastDailyDate:date.nullable(),freezeAvailable:z.boolean(),
  coaching:z.object({date,count:n}).optional(),rematchDay:date.optional(),
  favourites:z.array(id).max(100).optional(),
  dailyTrack:track.optional(),daily:z.record(date,day),archiveDone:z.record(date,z.boolean()).optional(),cup:z.record(date,round),
  bestCombo:n,cleanSolves:n,bestCupWeek:n,bestCup:n,bestRush:n,chestsOpened:n,solves:n,mates:n,forks:n,
  hanging:n,perfectDailies:n,rushesPlayed:n,seenTutorial:z.boolean(),
  lessons:z.array(id).optional(),lessonReviews:z.record(id,review).optional(),
  unitResults:z.record(id,z.union([z.literal(1),z.literal(2)])).optional(),
  badges:z.array(id),unlockedThemes:z.array(theme),unlockedTitles:z.array(id),
  activeTheme:theme,activeTitle:id,featured:id.nullable(),scarf:z.enum(["red","mint","violet","polar","solar","ocean"]).optional(),
  skills:z.record(id,review.extend({attempts:n,clean:n})),
  duels:z.array(z.object({course,date,mine:round,friend:round})).max(30),
  journal:z.object({date,claimed:z.array(z.enum(["mates","clean","solved"])),solved:n,mates:n,clean:n}).nullable(),
});

export function portable(input:unknown) {
  return schema.parse(input);
}

export function readBackup(raw:string){
  const file=JSON.parse(raw);
  if(!["OneMove-progress-v1","ChessFive-progress-v1"].includes(file.format)) throw Error("format");
  return portable({...defaultProgress(),...file.progress,xp:file.progress.xp});
}

type Save=ReturnType<typeof portable>;
const union=<T,>(a:T[]=[],b:T[]=[])=>Array.from(new Set([...a,...b]));
function dailyXP(s:Pick<Progress,"daily">){return welcomeXP(welcomeDays(s).length)+Object.values(s.daily).reduce((sum,d)=>sum+(d.xp??0)+(d.weeklyBonus?weeklyXP:0),0);}

// Concurrent edits reconcile by day. Older clients lack a full XP ledger,
// so preserve the larger non-daily balance instead of counting it twice.
export function mergeProgress(local:Progress, other:Save):Progress {
  const own=portable(local);
  const merged:Progress={...local,...(local.xp===0?other:{}),daily:{...other.daily,...own.daily},
    coaching:[own.coaching,other.coaching].filter(v=>v!==undefined).sort((a,b)=>b.date.localeCompare(a.date)||b.count-a.count)[0],
    rematchDay:[own.rematchDay,other.rematchDay].sort().reverse().find(Boolean),
    favourites:own.favourites??other.favourites,
    dailyTrack:own.dailyTrack??other.dailyTrack,
    videos:mergeVideos(own.videos,other.videos),
    cup:{...other.cup,...own.cup},archiveDone:{...other.archiveDone,...own.archiveDone},
    badges:union(own.badges,other.badges),unlockedThemes:union(own.unlockedThemes,other.unlockedThemes),
    unlockedTitles:union(own.unlockedTitles,other.unlockedTitles),lessons:union(own.lessons,other.lessons),
    lessonReviews:{...other.lessonReviews,...own.lessonReviews},skills:{...other.skills,...own.skills},
    unitResults:{...other.unitResults,...own.unitResults},
    duels:union(own.duels.map(d=>JSON.stringify(d)),other.duels.map(d=>JSON.stringify(d))).slice(0,30).map(s=>JSON.parse(s)),
    seenTutorial:own.seenTutorial||other.seenTutorial};
  for(const key of ["bestCupWeek","bestCup","bestRush","bestCombo","bestStreak","cleanSolves","solves","mates","forks","hanging","perfectDailies","rushesPlayed","chestsOpened"] as const)
    merged[key]=Math.max(own[key],other[key]);
  for(const [key,d] of Object.entries(other.daily)){
    const a=own.daily[key];
    if(!a)continue;
    const strength=(v:typeof d)=>Number(v.completed)*100+v.marks.length*10+v.marks.filter(m=>m==="first"||m==="retry").length;
    merged.daily[key]={...(strength(d)>strength(a)?d:a),welcome:a.welcome||d.welcome,usedReserve:a.usedReserve||d.usedReserve,weeklyBonus:a.weeklyBonus||d.weeklyBonus,chestOpened:a.chestOpened||d.chestOpened,chestXP:a.chestXP??d.chestXP,xp:Math.max(a.xp??0,d.xp??0)};
  }
  for(const [key,d] of Object.entries(other.skills))if(d.attempts>(own.skills[key]?.attempts??0))merged.skills[key]=d;
  for(const [key,d] of Object.entries(other.lessonReviews??{}))if(d.due>(own.lessonReviews?.[key]?.due??0))merged.lessonReviews![key]=d;
  for(const [key,score] of Object.entries(other.unitResults??{}))if(score===2)merged.unitResults![key]=2;
  if((other.lastDailyDate??"")>(own.lastDailyDate??"")||(other.lastDailyDate===own.lastDailyDate&&other.streak>own.streak)){
    merged.streak=other.streak;merged.lastDailyDate=other.lastDailyDate;merged.freezeAvailable=other.freezeAvailable;
  }
  const a=own.journal,b=other.journal;
  if(b&&(!a||b.date>a.date))merged.journal=b;
  else if(a&&b&&a.date===b.date)merged.journal={...a,claimed:union(a.claimed,b.claimed),clean:Math.max(a.clean,b.clean),solved:Math.max(a.solved,b.solved),mates:Math.max(a.mates,b.mates)};
  welcomeItems(merged);
  merged.xp=Math.max(own.xp-dailyXP(own),other.xp-dailyXP(other),0)+dailyXP(merged);
  if(merged.resume?.run.mode==="daily"){
    const run=merged.resume.run,day=merged.daily[run.date];
    if(day && (day.marks.length>run.index || day.course!==own.daily[run.date]?.course))delete merged.resume;
  }
  return merged;
}
