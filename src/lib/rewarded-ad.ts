import {consentScript,permitsAd,type ConsentSignal} from "./advertising";

const unit=process.env.NEXT_PUBLIC_REWARDED_UNIT??"";
export const rewardedEnabled=!!consentScript&&/^\/[0-9]+\/[\w./-]+$/.test(unit);
type Slot={addService:(ads:Ads)=>void};
type Event={slot:Slot;isEmpty?:boolean;makeRewardedVisible?:()=>boolean};
type Listener=(e:Event)=>void;
type Ads={
  addEventListener:(name:string,cb:Listener)=>void;
  removeEventListener:(name:string,cb:Listener)=>void;
  setPrivacySettings:(opts:{nonPersonalizedAds:boolean})=>void;
};
type GPT={
  cmd:{push:(job:()=>void)=>void};
  pubads:()=>Ads;
  enums:{OutOfPageFormat:{REWARDED:unknown}};
  defineOutOfPageSlot:(path:string,format:unknown)=>Slot|null;
  enableServices:()=>void;
  display:(slot:Slot)=>void;
  destroySlots:(slots:Slot[])=>void;
};
type AdWindow=Window&{
  googletag?:GPT;
  googlefc?:{showRevocationMessage?:()=>void};
  __tcfapi?:(name:string,version:number,callback:(data:ConsentSignal,ok:boolean)=>void,id?:number)=>void;
};

// The user must press a fresh button for each impression. No autoplay or fallback ads.
export function watch(signal:AbortSignal):Promise<boolean>{
  const w=window as AdWindow;
  if(!rewardedEnabled||!w.__tcfapi||!w.googlefc?.showRevocationMessage||signal.aborted)return Promise.resolve(false);
  return new Promise(resolve=>{
    let done=false,started=false,granted=false,visible=false;
    let id:number|undefined,slot:Slot|null=null;
    const listeners=new Map<string,Listener>();
    let timer=setTimeout(finish,15000);
    function finish(){
      if(done)return;
      done=true;
      clearTimeout(timer);
      signal.removeEventListener("abort",finish);
      if(id!=null)w.__tcfapi?.("removeEventListener",2,()=>{},id);
      if(slot&&w.googletag){
        const ads=w.googletag.pubads();
        listeners.forEach((cb,name)=>ads.removeEventListener(name,cb));
        w.googletag.destroySlots([slot]);
      }
      resolve(granted);
    }
    function request(){
      if(done)return;
      try{
        const g=w.googletag!,ads=g.pubads();
        slot=g.defineOutOfPageSlot(unit,g.enums.OutOfPageFormat.REWARDED);
        if(!slot)return finish();
        slot.addService(ads);
        ads.setPrivacySettings({nonPersonalizedAds:true});
        function on(name:string,handler:Listener){
          const cb:Listener=e=>{if(!done&&slot===e.slot)handler(e);};
          listeners.set(name,cb);
          ads.addEventListener(name,cb);
        }
        on("slotRenderEnded",e=>{if(e.isEmpty)finish();});
        on("rewardedSlotReady",e=>{
          if(visible)return;
          if(document.hidden||!e.makeRewardedVisible?.())return finish();
          visible=true;
          clearTimeout(timer);
          timer=setTimeout(finish,180000);
        });
        on("rewardedSlotGranted",()=>{if(visible)granted=true;});
        on("rewardedSlotClosed",finish);
        g.enableServices();
        g.display(slot);
      }catch{finish();}
    }
    signal.addEventListener("abort",finish,{once:true});
    w.__tcfapi!("addEventListener",2,(data,ok)=>{
      id=data?.listenerId;
      if(done||!ok||!permitsAd(data))return finish();
      if(started)return;
      started=true;
      if(!w.googletag){
        w.googletag={cmd:[]} as unknown as GPT;
        const script=document.createElement("script");
        script.async=true;
        script.referrerPolicy="origin";
        script.crossOrigin="anonymous";
        script.src="https://securepubads.g.doubleclick.net/tag/js/gpt.js";
        script.onerror=()=>{delete w.googletag;finish();};
        document.head.appendChild(script);
      }
      w.googletag.cmd.push(request);
    });
  });
}
