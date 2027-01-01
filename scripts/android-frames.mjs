// Run with the test device connected and the game open. Reads only ChessFive
// frame timestamps; no screenshots, account data, navigation or network calls.
import {execFileSync} from "node:child_process";
import {pathToFileURL} from "node:url";
import {setTimeout as wait} from "node:timers/promises";

export function frames(raw,seen=new Set()){
  let columns;
  const values=[];
  for(const row of raw.split(/\r?\n/)){
    const parts=row.trim().split(",");
    if(parts[0]==="Flags"){columns=parts;continue;}
    if(!columns||parts[0]!=="0")continue;
    const field=k=>Number(parts[columns.indexOf(k)]);
    const start=field("IntendedVsync"),end=field("FrameCompleted"),deadline=field("FrameDeadline");
    // Omit incomplete buffers and duplicate frames from overlapping reads.
    if(!Number.isSafeInteger(start)||start<1||!Number.isSafeInteger(end)||end<=start||seen.has(start))continue;
    seen.add(start);
    const valid=Number.isSafeInteger(deadline)&&deadline>start;
    values.push({ms:(end-start)/1e6,late:valid?end>deadline:null});
  }
  return values;
}
export function summary(data){
  if(!data.length)throw Error("Nessun fotogramma disponibile. Apri ChessFive in primo piano e riprova.");
  const times=data.map(v=>v.ms).sort((a,b)=>a-b);
  const known=data.filter(v=>v.late!==null);
  const percentile=p=>+times[Math.ceil(p*times.length)-1].toFixed(1);
  return {frames:times.length,medianMs:percentile(.5),p95Ms:percentile(.95),worstMs:percentile(1),
    over50ms:times.filter(t=>t>50).length,deadlines:known.length,
    missedPercent:known.length?+(100*known.filter(v=>v.late).length/known.length).toFixed(1):null};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const read=()=>execFileSync("adb",["shell","dumpsys","gfxinfo","com.chessfive.daily","framestats"],{encoding:"utf8",timeout:5000,maxBuffer:4e6});
  const seen=new Set(),data=[];
  frames(read(),seen);
  console.log("Per 20 secondi cambia scheda, scorri il profilo e muovi i pezzi.");
  const until=Date.now()+20000;
  while(Date.now()<until){await wait(700);data.push(...frames(read(),seen));}
  console.table(summary(data));
}
