import type {Progress} from "./progress";

export const weeklyXP=100;
export function period(progress:Progress,date:string,length:number,offset=0){
  const first=Date.parse(date)-(offset+length-1)*86400000;
  const days=Array.from({length},(_,i)=>{
    const day=new Date(first+i*86400000).toISOString().slice(0,10);
    const record=progress.daily[day];
    return {day,record,clean:record?.marks.filter(m=>m==="first").length??0};
  });
  const finished=days.filter(d=>d.record?.completed);
  const clean=finished.reduce((sum,d)=>sum+d.clean,0);
  const timed=finished.map(d=>d.record?.ms??0).filter(ms=>ms>0);
  const levels=Array.from({length:5},(_,i)=>finished.filter(d=>d.record?.marks[i]==="first").length);
  return {days,finished:finished.length,perfect:finished.filter(d=>d.clean===5).length,clean,levels,
    mean:timed.length?Math.round(timed.reduce((a,b)=>a+b)/timed.length/1000):null};
}
