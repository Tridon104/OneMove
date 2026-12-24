import { todayKey } from "./schedule";

const key = "one-move-metrics";
type Local = { first:string; sent:string[]; day:string; daily:string[] };

export function consent(enabled:boolean) {
  try {
    if (!enabled) return localStorage.removeItem(key);
    localStorage.setItem(key,JSON.stringify({ first:todayKey(),sent:[],day:todayKey(),daily:[] }));
    measure("joined");
    visit();
  } catch { /* Storage is optional. */ }
}

export function measure(event:string, once=false) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return;
    const state:Local = JSON.parse(raw);
    const date = todayKey();
    if (state.day !== date) { state.day = date; state.daily = []; }
    const seen = once ? state.sent : state.daily;
    if (seen.includes(event)) return;
    seen.push(event);
    localStorage.setItem(key,JSON.stringify(state));
    void fetch("/api/metrics",{method:"POST",body:JSON.stringify(event),credentials:"omit",referrerPolicy:"no-referrer",
      headers:{"Content-Type":"application/json"},keepalive:true}).catch(()=>undefined);
    return true;
  } catch { /* Metrics never block play. */ }
}

export function visit() {
  try {
    const state = JSON.parse(localStorage.getItem(key) || "null");
    if (!state) return;
    measure("active");
    const day = (Date.parse(todayKey())-Date.parse(state.first))/86400000;
    if ([1,7,30].includes(day)) measure("d"+day,true);
  } catch { /* Storage is optional. */ }
}

export function firstStart() {
  if (!measure("started",true)) return;
  if (performance.now()<10000) measure("fast",true);
}
