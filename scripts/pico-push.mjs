// Run in Google Cloud Shell with a principal allowed to send Firebase Cloud Messages.
// Uses only short-lived Google credentials. No key files, user IDs, addresses or tokens in the repo.
import {execFileSync} from "node:child_process";
import {pathToFileURL} from "node:url";

export function message(args){
  if(!["internal","live"].includes(args[0])||args.length>2||
     (args.length===2&&args[1]!=="--send-"+args[0]))throw Error("Expected internal or live, optional matching --send-CHANNEL");
  return {validate_only:args.length===1,message:{
    topic:args[0]==="internal"?"chessfive_internal":"chessfive_news",
    android:{priority:"normal",ttl:"14400s",collapse_key:"pico-coach"},
    data:{kind:"coach"}
  }};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const payload=message(process.argv.slice(2));
  const token=execFileSync("gcloud",["auth","print-access-token"],{encoding:"utf8"}).trim();
  const response=await fetch("https://fcm.googleapis.com/v1/projects/chessfive-81a84/messages:send",{
    method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
    body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)
  });
  if(!response.ok)throw Error("FCM HTTP "+response.status);
  console.log(payload.validate_only?"FCM payload validated. Nothing sent.":"FCM accepted the message.");
}
