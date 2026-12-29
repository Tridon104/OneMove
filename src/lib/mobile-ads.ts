import {isPlayApp} from "./play-app";

type Port={
  postMessage:(value:string)=>void;
  onmessage:((event:MessageEvent<string>)=>void)|null;
};

// Only the new Android shell injects this restricted, top-frame message port.
// Neither the Android query parameter nor the older TWA enables ad delivery.
export function mobilePort():Port|undefined {
  if(!isPlayApp())return;
  return (window as Window & {ChessFiveMobile?:Port}).ChessFiveMobile;
}

export function watchMobile(signal:AbortSignal):Promise<boolean> {
  const port=mobilePort();
  if(!port||signal.aborted||port.onmessage)return Promise.resolve(false);
  return new Promise(resolve=>{
    const id=crypto.randomUUID();
    let done=false;
    const finish=(earned:boolean)=>{
      if(done)return;
      done=true;
      clearTimeout(timer);
      signal.removeEventListener("abort",cancel);
      port.onmessage=null;
      resolve(earned);
    };
    const cancel=()=>{
      finish(false);
      port.postMessage("cancel:"+id);
    };
    const timer=setTimeout(cancel,180000);
    port.onmessage=({data})=>{
      if(data==="earned:"+id)finish(true);
      else if(data==="closed:"+id)finish(false);
    };
    signal.addEventListener("abort",cancel,{once:true});
    try{port.postMessage("reward:"+id);}catch{finish(false);}
  });
}

export function saveMobile(blob:Blob){
  const port=mobilePort();
  if(!port)return false;
  const reader=new FileReader();
  reader.onload=()=>port.postMessage("save:"+reader.result);
  reader.readAsDataURL(blob);
  return true;
}
