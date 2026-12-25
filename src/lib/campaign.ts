export const events=new Set(["joined","active","started","fast","firstSolve","daily","training","rush","cup",
  "dailyDone","share","collection","install","duel","d1","d7","d30","retry-mate","retry-fork","retry-hanging","retry-tactic",
  "landing","firstMove","solved","mistake","hint","account","reminder","whatsapp","group_create","group_join","archive_share","completedFirst","completedD1","completedD7","completedD30","cupDone"]);

export function campaign(params:URLSearchParams){
  // Only pre-approved campaign labels. Never forward arbitrary URLs, click IDs or search terms.
  const allowed=(key:string,options:string[],fallback:string)=>{
    const value=params.get("utm_"+key)?.toLowerCase();
    return value&&options.includes(value)?value:fallback;
  };
  return [allowed("source",["meta","instagram","facebook","tiktok","google","whatsapp","reddit","youtube","newsletter"],"direct"),
    allowed("medium",["cpc","social","paid","organic","video","referral","email"],"other"),
    allowed("campaign",["beta","daily","friends","onemove","five","unique","search"],"other")].join("/");
}

export function validBucket(value:string){
  const [source,medium,slug]=value.split("/");
  return value===campaign(new URLSearchParams({utm_source:source,utm_medium:medium,utm_campaign:slug}));
}
