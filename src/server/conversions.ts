import {isIP} from "node:net";
import {privateKey} from "./private-key";

const conversions=new Map([
  ["demoWin","DemoSolved"],["firstDailyFinish","FirstDailyComplete"],
  ["account","CompleteRegistration"],["playedD1","ReturnedToPlayD1"],
  ["dailyCompletedD1","DailyCompletedD1"],["dailyCompletedD7","DailyCompletedD7"],
]);

// The proxy must overwrite the configured header with ONE verified client IP.
// Never assume the first entry in a caller-supplied forwarding chain is genuine.
export async function conversion(request:Request,event:string,optedIn:boolean,path:unknown,purchase?:{eventId:string;cents:number}){
  if(!optedIn||process.env.NEXT_PUBLIC_META_CONVERSIONS!=="true")return;
  const name=purchase&&event==="purchase"?"Purchase":conversions.get(event);
  const dataset=process.env.META_DATASET_ID,header=process.env.META_IP_HEADER;
  if(!name||!dataset||!/^\d{5,24}$/.test(dataset)||!header||!/^[-a-z0-9]+$/i.test(header))return;
  if(path!=="/"&&path!=="/gioca"&&path!=="/play")return;
  const origin=process.env.APP_ORIGIN;
  if(origin!=="https://chessfive.com"||request.headers.get("origin")!==origin)return;
  const token=privateKey("META_ACCESS_TOKEN");
  const ip=request.headers.get(header),agent=request.headers.get("user-agent");
  if(!token||!ip||!isIP(ip)||!agent||agent.length>1024)return;
  const response=await fetch("https://graph.facebook.com/v25.0/"+dataset+"/events",{
    method:"POST",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(3000),
    headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
    body:JSON.stringify({
      data:[{event_name:name,...(purchase?{event_id:purchase.eventId,custom_data:{currency:"EUR",value:purchase.cents/100}}:{}),event_time:Math.floor(Date.now()/1000),action_source:"website",
        event_source_url:origin+path,user_data:{client_ip_address:ip,client_user_agent:agent}}],
      test_event_code:process.env.META_TEST_EVENT_CODE||undefined
    })
  });
  if(!response.ok)throw Error("Meta delivery failed");
}
