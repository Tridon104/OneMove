import type {Progress} from "./progress";
import type {Run} from "./session";
import {todayKey} from "./schedule";
import {LEVEL_BOARDS,THEMES,type BoardTheme} from "./rewards";

export const kinds=["life","freeze","extra","double","hint","trial","custom"] as const;
export type Kind=typeof kinds[number];
export type Colors=Pick<BoardTheme,"light"|"dark"|"rim">;
export type Videos={
  claims:{at:number;kind:Kind;match?:number;spent?:boolean;included?:boolean}[];
  parts:number;
  draft?:Colors;
  updated:number;
  custom?:Colors&{until:number};
  trial?:{id:string;until:number};
  studio?:Colors;
  royal?:number;
  equipped?:"royal"|"trial"|"custom"|"studio";
};
export type Offer={kind:Kind;colors?:Colors;board?:string;run?:Run};
export const dayMs=86400000;
export function todays(v:Videos|undefined,date:string){
  return v?.claims.filter(c=>!c.included&&todayKey(new Date(c.at))===date)??[];
}
export function available(p:Progress,o:Offer,now:number,member=false){
  const v=p.videos,date=todayKey(new Date(now)),used=todays(v,date);
  if(used.length>=3&&!(member&&o.kind==="freeze"))return false;
  const count=used.filter(c=>c.kind===o.kind).length;
  switch(o.kind){
    case "life":return !!o.run&&o.run.mode==="rush"&&!o.run.revived&&o.run.lives===0&&o.run.marks.length<o.run.puzzles.length
      &&!v?.claims.some(c=>c.match===o.run!.started);
    case "freeze":return !p.freezeAvailable&&!v?.claims.some(c=>c.kind==="freeze"&&now-c.at<7*dayMs);
    case "hint":return count<2;
    case "double":return !count&&!!p.daily[date]?.chestOpened&&!!p.daily[date].chestXP;
    case "extra":return !count&&!!p.daily[date]?.chestOpened;
    case "trial":return !count&&(!v?.trial||v.trial.until<=now)&&[...LEVEL_BOARDS,...THEMES].some(b=>b.id===o.board&&!p.unlockedThemes.includes(b.id));
    case "custom":return (!v?.custom||v.custom.until<=now)&&!!o.colors&&o.colors.light!==o.colors.dark&&
      [o.colors.light,o.colors.dark,o.colors.rim].every(x=>/^#[0-9a-f]{6}$/i.test(x));
  }
}

export function grantVideo(p:Progress,o:Offer,now:number,member=false){
  if(!available(p,o,now,member))return false;
  const v:Videos=p.videos??{claims:[],updated:now,parts:0};
  p.videos=v;
  v.updated=now;
  const date=todayKey(new Date(now));
  v.claims=v.claims.filter(c=>c.at>now-dayMs*7);
  v.claims.push({kind:o.kind,at:now,...(member&&o.kind==="freeze"?{included:true}:{}),match:o.run?.started});
  switch(o.kind){
    case "life":{
      const run=o.run!;
      p.resume={run:{...run,index:run.marks.length,revived:true,lives:1,assisted:false},target:null,review:false};
      break;
    }
    case "extra":p.xp+=50;break;
    case "double":p.xp+=p.daily[date].chestXP!;break;
    case "freeze":p.freezeAvailable=true;break;
    case "trial":v.trial={id:o.board!,until:now+dayMs};v.equipped="trial";break;
    case "custom":
      v.draft=o.colors;
      if(++v.parts===3){delete v.draft;v.parts=0;v.custom={...o.colors!,until:now+dayMs};v.equipped="custom";}
      break;
  }
  return true;
}

export function mergeVideos(a?:Videos,b?:Videos):Videos|undefined{
  if(!a||!b)return a??b;
  const latest=a.updated>=b.updated?a:b;
  const byTime=new Map<number,Videos["claims"][number]>();
  for(const item of [...a.claims,...b.claims]){
    if(latest.updated-item.at<dayMs*7&&!byTime.get(item.at)?.spent)byTime.set(item.at,item);
  }
  return {...latest,claims:[...byTime.values()].sort((x,y)=>x.at-y.at).slice(-24)};
}
