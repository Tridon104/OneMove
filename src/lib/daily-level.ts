import type {Progress,DailyRecord} from "./progress";

// Courses 1–3 are historical mixed sets. These IDs are permanent in saves,
// shared challenges and the archive. The order matches the CC0 bank columns.
export const tracks=[4,5,6,7,8] as const;
export type Track=typeof tracks[number];
export const seasons=[9,10,11,12,13] as const;
export type Season=typeof seasons[number];
export type Course=1|2|3|Track|Season;
export function isSeason(value:unknown):value is Season{
  return seasons.some(v=>v===value);
}
export function levelOf(course?:Course):Track|undefined{
  return isSeason(course)?tracks[course-9]:isTrack(course)?course:undefined;
}
export function yearCourse(track:Track){return seasons[track-4];}
export function isTrack(value:unknown):value is Track{
  return tracks.some(track=>track===value);
}
export function dailyTrack(progress:Progress,day:string):Course{
  const saved=progress.daily[day];
  return saved?saved.course??1:isTrack(progress.dailyTrack)?yearCourse(progress.dailyTrack):3;
}
export function lockedDaily(record?:DailyRecord){
  return !!(record?.marks.length||record?.completed||record?.assisted);
}
export function pickTrack(progress:Progress,date:string,track:Track){
  progress.dailyTrack=track;
  const today=progress.daily[date];
  if(today && today.course!==yearCourse(track)&&!lockedDaily(today)){
    delete progress.daily[date];
    if(progress.resume?.run.mode==="daily"&&progress.resume.run.date===date)delete progress.resume;
  }
}

// A streak freeze can protect the regular streak, but is not a win here.
export function suggestedTrack(progress:Progress,date:string):Track|undefined{
  const current=progress.dailyTrack;
  if(!isTrack(current)||current===8)return;
  const last=Date.parse(date)-(progress.daily[date]?.completed?0:86400000);
  for(let i=0;i<3;i++){
    const day=new Date(last-i*86400000).toISOString().slice(0,10);
    const record=progress.daily[day];
    if(!record?.completed||levelOf(record.course)!==current||record.marks.filter(m=>m==="first").length<4)return;
  }
  return tracks[tracks.indexOf(current)+1];
}

// A gentler level is always optional. Ignore days off and unfinished runs.
export function easierTrack(progress:Progress,date:string):Track|undefined{
  const current=progress.dailyTrack;
  if(!isTrack(current)||current===4)return;
  const last=Date.parse(date)-(progress.daily[date]?.completed?0:86400000);
  for(let i=0;i<3;i++){
    const record=progress.daily[new Date(last-i*86400000).toISOString().slice(0,10)];
    if(!record?.completed||levelOf(record.course)!==current||record.marks.filter(m=>m==="first").length>1)return;
  }
  return tracks[tracks.indexOf(current)-1];
}
