import {test} from "node:test";
import assert from "node:assert/strict";
import {playBucket,playConsent,recordPlay} from "../src/lib/play-acquisition";
import {validBucket} from "../src/lib/campaign";
import {consent,choice,measure} from "../src/lib/metrics";

test("Play attribution never accepts personal or arbitrary campaign data",()=>{
  for(const [input,expected] of [
    ["utm_source=google-play&utm_medium=organic","play/organic/other"],
    ["utm_source=google&utm_medium=cpc&utm_campaign=launch&utm_content=a&gclid=discard","play-google/cpc/launch/a"],
    ["gclid=discard","play-google/cpc/other"],
    ["utm_source=unknown&email=x&token=y&utm_content=x","play/other/other"],
    ["","play/other/other"]
  ]){
    assert.equal(playBucket(input),expected);
    assert.ok(validBucket(expected));
  }
});
test("first events stay together, no inherited permission, no collection on refusal or local mode",async t=>{
  const storage=new Map<string,string>();
  const calls:string[]=[],sent:string[]=[];
  const bridge={postMessage:(s:string)=>calls.push(s),onmessage:null as null|((m:{data:string})=>void)};
  const location={origin:"https://chessfive.com",search:""};
  Object.assign(globalThis,{window:{ChessFiveStats:bridge},location,localStorage:{
    getItem:(s:string)=>storage.get(s)??null,setItem:(k:string,v:string)=>storage.set(k,v),removeItem:(k:string)=>storage.delete(k)
  }});
  t.after(()=>{for(const n of ["window","location","localStorage"])Reflect.deleteProperty(globalThis,n);});
  t.mock.method(globalThis,"fetch",async(path:string,init:RequestInit)=>{
    if(path==="/api/metrics")sent.push(JSON.parse(String(init.body)).source);
    return new Response();
  });
  storage.set("cf-choice-v1",JSON.stringify({enabled:true,version:2}));
  assert.equal(choice(),null);
  measure("active");assert.deepEqual(calls,[]);
  consent(true);measure("firstMove",true);
  assert.equal(sent.length,0);
  assert.deepEqual(calls.slice(0,2),["allow","source"]);
  bridge.onmessage!({data:"utm_source=google&utm_medium=cpc&utm_campaign=launch"});
  await Promise.resolve();
  assert.deepEqual(sent,Array(3).fill("play-google/cpc/launch"));
  consent(false);measure("solved");
  assert.equal(calls.at(-1),"deny");
  playConsent(true,true);
  recordPlay("firstMove",()=>assert.fail("revoked while waiting"));
  playConsent(false,false);await Promise.resolve();
  const before=calls.length;
  location.origin="https://local.chessfive.invalid";
  consent(true);measure("active");assert.equal(calls.length,before);
});
