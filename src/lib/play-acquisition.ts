import {campaign} from "./campaign";
import {isLocalPlay} from "./play-app";

type Port={postMessage:(command:string)=>void;onmessage:((message:MessageEvent<string>)=>void)|null};
function port(){
  if(typeof window==="undefined"||isLocalPlay())return;
  return (window as Window&{ChessFiveStats?:Port}).ChessFiveStats;
}
export function hasPlayStats(){return !!port();}

// Accept only our fixed campaign labels. Play supplies a query string, never a URL to visit.
export function playBucket(query:string){
  const params=new URLSearchParams(query);
  if(params.get("utm_source")==="google-play"&&params.get("utm_medium")==="organic")
    return "play/organic/other";
  if(!params.has("utm_source")&&params.has("gclid")){
    params.set("utm_source","google");
    params.set("utm_medium","cpc");
  }
  const bucket=campaign(params);
  return bucket.startsWith("direct/")||bucket.startsWith("play/")?"play/other/other":"play-"+bucket;
}
let waiting:Promise<string>|undefined;
let stop:(()=>void)|undefined;
export function playConsent(allow:boolean,first:boolean){
  const native=port();
  if(!native)return;
  stop?.();
  waiting=undefined;
  try{
    native.postMessage(allow?"allow":"deny");
    if(!allow||!first)return;
    const pending=new Promise<string>(resolve=>{
      const finish=(bucket:string)=>{
        clearTimeout(timer);
        native.onmessage=null;
        stop=undefined;
        resolve(bucket);
      };
      stop=()=>finish("");
      const timer=setTimeout(()=>finish("play/other/other"),3500);
      native.onmessage=({data})=>finish(playBucket(data));
      try{native.postMessage("source");}catch{finish("play/other/other");}
    });
    waiting=pending;
  }catch{/* An unavailable Play service cannot block the board. */}
}

export function recordPlay(event:string,send:(source?:string)=>void){
  const native=port();
  if(!native){send();return;}
  try{native.postMessage("event:"+event);}catch{/* Aggregate statistics still work. */}
  const pending=waiting;
  if(!pending){send();return;}
  void pending.then(source=>{
    if(pending!==waiting||!source)return;
    send(source);
  });
}
