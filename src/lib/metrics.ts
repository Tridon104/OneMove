import {isLocalPlay} from "./play-app";
import {hasPlayStats,playConsent,recordPlay} from "./play-acquisition";
import {campaign} from "./campaign";

const todayKey=()=>new Date().toISOString().slice(0,10);
const key="one-move-metrics";
export const consentKey="cf-choice-v1";
type Local={first:string;sent:string[];day:string;daily:string[];source:string;completedFirst?:boolean;dailyCohort?:boolean};

export function choice(){
  if(isLocalPlay())return null;
  try{
    const saved=JSON.parse(localStorage.getItem(consentKey)||"null") as {enabled:boolean;at:string;meta?:boolean;version?:number}|null;
    // A previous opt-in covered aggregate statistics only. Never upgrade it implicitly.
    return hasPlayStats()&&saved?.enabled&&saved.version!==3?null:saved;
  }
  catch{return null;}
}

export function consent(enabled:boolean,meta=false) {
  if(isLocalPlay())return;
  try {
    localStorage.setItem(consentKey,JSON.stringify({enabled,meta:enabled&&meta,at:new Date().toISOString(),version:hasPlayStats()?3:2}));
    const prior=localStorage.getItem(key);
    playConsent(enabled,!prior);
    if (!enabled) {
      if(localStorage.getItem(key))void fetch("/api/cup/account",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action:"forgetCampaign"}),keepalive:true}).catch(()=>{});
      return localStorage.removeItem(key);
    }
    if(localStorage.getItem(key)&&JSON.parse(localStorage.getItem(key)!).source)return;
    localStorage.setItem(key,JSON.stringify({ first:todayKey(),sent:[],day:todayKey(),daily:[],source:hasPlayStats()?"play/other/other":campaign(new URLSearchParams(location.search)) }));
    measure("joined");
    visit();
  } catch { /* Storage is optional. */ }
}

// Attribute only this reminder visit, preserving the original acquisition source.
export function reminderVisit(event:"returnLink"|"returnMove"|"returnFinish"){
  if(typeof location!=="undefined"&&campaign(new URLSearchParams(location.search))==="newsletter/email/daily/return-d1")
    measure(event);
}

export function checkoutSource():string|undefined{
  try{return choice()?.enabled?JSON.parse(localStorage.getItem(key)||"null")?.source:undefined;}catch{return;}
}
export function measure(event:string, once=false,repeat=false) {
  try {
    if(!choice()?.enabled)return;
    const raw = localStorage.getItem(key);
    if (!raw) return;
    const state:Local = JSON.parse(raw);
    const date = todayKey();
    if (state.day !== date) { state.day = date; state.daily = []; }
    const seen = once ? state.sent : state.daily;
    if (!repeat){
      if(seen.includes(event))return;
      seen.push(event);
    }
    const firstFinish=event==="dailyDone"&&date===state.first;
    if(firstFinish){state.completedFirst=true;state.dailyCohort=true;}
    localStorage.setItem(key,JSON.stringify(state));
    const meta=process.env.NEXT_PUBLIC_META_CONVERSIONS==="true"&&choice()?.meta===true;
    recordPlay(event,source=>{
      try{
        if(source){
          if(!choice()?.enabled)return;
          const current:Local=JSON.parse(localStorage.getItem(key)||"null");
          if(!current||current.first!==state.first)return;
          if(current.source!==source)localStorage.setItem(key,JSON.stringify({...current,source}));
        }
        void fetch("/api/metrics",{method:"POST",body:JSON.stringify({event,source:source??state.source,cohort:state.first,...(meta?{meta,page:location.pathname}:{})}),credentials:"omit",referrerPolicy:"no-referrer",
          headers:{"Content-Type":"application/json"},keepalive:true}).catch(()=>undefined);
      }catch{/* Optional telemetry. */}
    });
    if(firstFinish){
      measure("completedFirst",true);
      measure("dailyCohort",true);
    }
    if(event==="dailyDone"&&state.dailyCohort){
      const day=(Date.parse(date)-Date.parse(state.first))/86400000;
      if([1,7,30].includes(day))measure("dailyCompletedD"+day,true);
    }
    if(event==="dailyDone"){measure("firstDailyFinish",true);reminderVisit("returnFinish");}
    if(event==="share"||event==="whatsapp")measure("firstShare",true);
    if((event==="solved"||event==="mistake")&&state.completedFirst){
      const day=(Date.parse(date)-Date.parse(state.first))/86400000;
      if([1,7,30].includes(day)){
        // An open tab may cross midnight without another page load.
        visit();
        measure("playedD"+day,true);
      }
    }
    return true;
  } catch { /* Metrics never block play. */ }
}

export function visit() {
  try {
    if(!choice()?.enabled)return;
    const state = JSON.parse(localStorage.getItem(key) || "null");
    if (!state) return;
    measure("active");
    const day = (Date.parse(todayKey())-Date.parse(state.first))/86400000;
    if ([1,7,30].includes(day)){
      measure("d"+day,true);
      if(state.completedFirst)measure("completedD"+day,true);
    }
  } catch { /* Storage is optional. */ }
}

export function firstStart() {
  if (!measure("started",true)) return;
  if (performance.now()<10000) measure("fast",true);
}
