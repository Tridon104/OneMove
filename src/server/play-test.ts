import {createHmac} from "node:crypto";
import {privateKey} from "./private-key";

// The reserved .invalid domain has no mailbox. No real address can be configured.
export const isTestAddress=(email:string)=>email.endsWith("@play.chessfive.invalid");

export function testCredentials(){
  const seed=privateKey("PLAY_TEST_KEY");
  if(!seed || !/^[0-9a-f]{64}$/.test(seed))return;
  const derive=(label:string)=>createHmac("sha256",seed).update(label).digest();
  return {
    email:derive("ChessFive Play demo account").toString("hex").slice(0,32)+"@play.chessfive.invalid",
    code:String(derive("ChessFive Play demo code").readUInt32BE(0)%1000000).padStart(6,"0")
  };
}

export function testCode(email:string){
  if(!isTestAddress(email))return;
  const creds=testCredentials();
  return creds?.email===email?creds.code:undefined;
}
