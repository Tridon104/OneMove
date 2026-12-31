import {slots} from "./economics";
export const events=new Set(["premiumView","playCheckout","playActivated","checkout",...slots.map(s=>"ad_"+s),"joined","active","started","fast","firstSolve","daily","training","rush","cup",
  "dailyDone","share","collection","install","installPrompt","duel","d1","d7","d30","retry-mate","retry-fork","retry-hanging","retry-tactic",
  "landing","demoMove","demoWin","demoHint","demoContinue","demoSkip","firstMove","solved","mistake","hint","account","reminder","whatsapp","group_create","group_join","archive_share","completedFirst","dailyCohort","dailyCompletedD1","dailyCompletedD7","dailyCompletedD30","completedD1","completedD7","completedD30","playedD1","playedD7","playedD30","firstDailyFinish","firstShare","cupDone","returnLink","returnMove","returnFinish"]);

export function campaign(params:URLSearchParams){
  // Only pre-approved campaign labels. Never forward arbitrary URLs, click IDs or search terms.
  const allowed=(key:string,options:string[],fallback:string)=>{
    const value=params.get("utm_"+key)?.toLowerCase();
    return value&&options.includes(value)?value:fallback;
  };
  const base=[allowed("source",["play","meta","instagram","facebook","tiktok","google","whatsapp","reddit","youtube","newsletter"],"direct"),
    allowed("medium",["cpc","social","paid","organic","video","referral","email"],"other"),
    allowed("campaign",["beta","daily","friends","onemove","five","unique","search","launch","reels"],"other")].join("/");
  const creative=allowed("content",["a","b","c","challenge","habit","friends","reel-a","reel-b","reel-c","return-d1","reminder"],"");
  return creative?base+"/"+creative:base;
}

export function campaignQuery(params:URLSearchParams){
  const query=new URLSearchParams();
  campaign(params).split("/").forEach((value,i)=>{
    if(value!=="direct"&&value!=="other")query.set(["utm_source","utm_medium","utm_campaign","utm_content"][i],value);
  });
  return query;
}

export function validBucket(value:string){
  const tagged=value.startsWith("play-");
  const raw=tagged?value.slice(5):value;
  const [source,medium,slug,content=""]=raw.split("/");
  if(tagged&&(source==="direct"||source==="play"))return false;
  return raw===campaign(new URLSearchParams({utm_source:source,utm_medium:medium,utm_campaign:slug,utm_content:content}));
}
