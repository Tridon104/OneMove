import {conversion} from "@/server/conversions";
import {cupStore} from "@/server/cup-store";
import {jsonBody} from "@/server/http";
import {events,validBucket} from "@/lib/campaign";
import {todayKey} from "@/lib/schedule";

export async function POST(request:Request) {
  const input=await jsonBody(request,256).catch(()=>null);
  const day=todayKey(),cohort=input?.cohort;
  const age=(Date.parse(day)-Date.parse(typeof cohort==="string"?cohort:""))/86400000;
  if(request.headers.get("sec-fetch-site")!=="same-origin"||!events.has(input?.event)||typeof input?.source!=="string"||
    !validBucket(input.source)||typeof cohort!=="string"||!/^\d{4}-\d\d-\d\d$/.test(cohort)||!Number.isInteger(age)||age<0||age>3650)
    return new Response(null,{status:400});
  try {
    const db=(await cupStore()).db;
    await db.batch([
      {sql:"INSERT INTO daily_metric VALUES (?,?,1) ON CONFLICT(day,event) DO UPDATE SET total=total+1",args:[day,input.event]},
      {sql:"INSERT INTO funnel VALUES (?,?,?,?,1) ON CONFLICT(day,cohort,source,event) DO UPDATE SET total=total+1",args:[day,cohort,input.source,input.event]},
    ],"write");
    if(input.meta===true)await conversion(request,input.event,true,input.page).catch(()=>console.warn("Meta conversion unavailable"));
    return new Response(null,{status:204});
  } catch {return new Response(null,{status:503});}
}
