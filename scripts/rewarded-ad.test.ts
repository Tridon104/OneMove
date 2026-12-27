import {test} from "node:test";
import assert from "node:assert/strict";

test("rewarded ads require consent, visibility and the grant for this exact slot",async()=>{
  process.env.NEXT_PUBLIC_ADSENSE_CMP="true";
  process.env.NEXT_PUBLIC_REWARDED_UNIT="/123/reward";
  const {watch}=await import("../src/lib/rewarded-ad");
  let consent=false,grant=false,shown=0,destroyed=0;
  const handlers:Record<string,(evt:object)=>void>={};
  const slot={addService(){}};
  const ads={
    setPrivacySettings(){},
    addEventListener(name:string,cb:(evt:object)=>void){handlers[name]=cb;},
    removeEventListener(name:string){delete handlers[name];}
  };
  Object.assign(globalThis,{document:{hidden:false},window:{
    googlefc:{showRevocationMessage(){}},
    __tcfapi(name:string,v:number,cb:(d:object,ok:boolean)=>void){
      if(name==="addEventListener")cb({cmpStatus:"loaded",gdprApplies:true,cmpId:1,tcString:"test",eventStatus:"tcloaded",
        purpose:{consents:{1:consent,2:consent}},vendor:{consents:{755:consent}}},true);
    },
    googletag:{cmd:{push:(job:()=>void)=>job()},pubads:()=>ads,enums:{OutOfPageFormat:{REWARDED:1}},
      enableServices(){},destroySlots(){destroyed++;},defineOutOfPageSlot:()=>slot,
      display(){
        handlers.rewardedSlotReady({slot,makeRewardedVisible(){shown++;return true;}});
        handlers.rewardedSlotGranted({slot:{}});
        if(grant)handlers.rewardedSlotGranted({slot});
        handlers.rewardedSlotClosed({slot});
      }}
  }});
  const signal=new AbortController().signal;
  assert.equal(await watch(signal),false);
  assert.equal(shown,0);
  consent=true;
  assert.equal(await watch(signal),false);
  grant=true;
  assert.equal(await watch(signal),true);
  assert.equal(shown,2);
  assert.equal(destroyed,2);
  assert.deepEqual(handlers,{});
});
