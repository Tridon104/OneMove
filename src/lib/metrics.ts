import {campaign} from "./campaign";

const todayKey=()=>new Date().toISOString().slice(0,10);
const key="one-move-metrics";
export const consentKey="cf-choice-v1";
type Local={first:string;sent:string[];day:string;daily:string[];source:string;completedFirst?:boolean};

export function choice(){
  try{return JSON.parse(localStorage.getItem(consentKey)||"null") as {enabled:boolean;at:string}|null;}
  catch{return null;}
}

export function consent(enabled:boolean) {
  try {
    localStorage.setItem(consentKey,JSON.stringify({enabled,at:new Date().toISOString(),version:1}));
    if (!enabled) return localStorage.removeItem(key);
    if(localStorage.getItem(key)&&JSON.parse(localStorage.getItem(key)!).source)return;
    localStorage.setItem(key,JSON.stringify({ first:todayKey(),sent:[],day:todayKey(),daily:[],source:campaign(new URLSearchParams(location.search)) }));
    measure("joined");
    visit();
  } catch { /* Storage is optional. */ }
}

export function measure(event:string, once=false) {
  try {
    if(!choice()?.enabled)return;
    const raw = localStorage.getItem(key);
    if (!raw) return;
    const state:Local = JSON.parse(raw);
    const date = todayKey();
    if (state.day !== date) { state.day = date; state.daily = []; }
    const seen = once ? state.sent : state.daily;
    if (seen.includes(event)) return;
    seen.push(event);
    const firstFinish=event==="dailyDone"&&date===state.first;
    if(firstFinish)state.completedFirst=true;
    localStorage.setItem(key,JSON.stringify(state));
    void fetch("/api/metrics",{method:"POST",body:JSON.stringify({event,source:state.source,cohort:state.first}),credentials:"omit",referrerPolicy:"no-referrer",
      headers:{"Content-Type":"application/json"},keepalive:true}).catch(()=>undefined);
    if(firstFinish)measure("completedFirst",true);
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
