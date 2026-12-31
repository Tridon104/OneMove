import {createCipheriv,createDecipheriv,createHash,randomBytes} from "node:crypto";
import type {Client} from "@libsql/client";
import {privateKey} from "./private-key";
import {collectPlay} from "./play-billing";
import {oauthToken,readAdMob,storeAdMob} from "./google-income";

function secret(){
  const cfg=privateKey("ADMOB_CLIENT");
  if(!cfg)throw Error("missing");
  return createHash("sha256").update("chessfive-report-v1:").update(cfg).digest();
}
export function lock(value:string){
  const iv=randomBytes(12),c=createCipheriv("aes-256-gcm",secret(),iv);
  const bytes=Buffer.concat([c.update(value),c.final()]);
  return Buffer.concat([iv,c.getAuthTag(),bytes]).toString("base64url");
}
export function unlock(value:string){
  const bytes=Buffer.from(value,"base64url");
  const c=createDecipheriv("aes-256-gcm",secret(),bytes.subarray(0,12));
  c.setAuthTag(bytes.subarray(12,28));
  return Buffer.concat([c.update(bytes.subarray(28)),c.final()]).toString();
}
export async function connectPublisher(db:Client,code:string,redirect_uri:string,code_verifier:string){
  const tokens=await oauthToken({code,code_verifier,redirect_uri,grant_type:"authorization_code"});
  if(!tokens.refresh_token)throw Error("offline");
  const rows=await readAdMob(tokens.access_token);
  const now=Date.now();
  await storeAdMob(db,rows);
  await db.batch([
    {sql:"INSERT OR REPLACE INTO google_auth VALUES ('admob',?)",args:[lock(tokens.refresh_token)]},
    {sql:"INSERT OR REPLACE INTO google_sync VALUES ('admob',?,?,'ok')",args:[now,now]}
  ],"write");
}
async function refresh(db:Client,provider:"admob"|"play",now:number){
  // SQLite lease works across Passenger workers and process restarts.
  const due=now-(provider==="play"?900000:3600000);
  const job=await db.execute({sql:`INSERT INTO google_sync VALUES (?, ?,0,'running')
    ON CONFLICT(provider) DO UPDATE SET attempt=excluded.attempt,status='running' WHERE attempt<?`,args:[provider,now,due]});
  if(!job.rowsAffected)return;
  let status="ok";
  try{
    if(provider==="play"){
      status=await collectPlay(db);
      await db.batch(["DELETE FROM play_scan WHERE player NOT IN (SELECT player FROM play_pass)",
        "DELETE FROM play_sales WHERE day<date('now','-180 days')","DELETE FROM play_orders WHERE day<date('now','-180 days')"],"write");
    }else{
      const row=(await db.execute("SELECT value FROM google_auth WHERE provider='admob'")).rows[0];
      if(!row)throw Error("missing");
      const auth=await oauthToken({grant_type:"refresh_token",refresh_token:unlock(String(row.value))});
      await storeAdMob(db,await readAdMob(auth.access_token));
    }
  }catch(e){status=e instanceof Error&&["missing","oauth"].includes(e.message)?e.message:"error"}
  await db.execute({sql:"UPDATE google_sync SET status=?,success=CASE WHEN ? IN ('ok','test') THEN ? ELSE success END WHERE provider=? AND attempt=?",
    args:[status,status,Date.now(),provider,now]});
}
export async function syncGoogle(db:Client,now=Date.now()){
  await Promise.allSettled([refresh(db,"play",now),refresh(db,"admob",now)]);
}
export async function googleDashboard(db:Client){
  const [sync,ads,admob,sales,active,pending]=await db.batch([
    "SELECT provider,success,status FROM google_sync",
    "SELECT * FROM google_cost WHERE day>=date('now','-89 days')",
    "SELECT * FROM google_admob WHERE day>=date('now','-89 days')",
    "SELECT day,currency,sum(micros) AS micros,sum(renewal) AS renewals,count(*) AS n,sum(refunded) AS refunds FROM play_sales WHERE day>=date('now','-89 days') AND checked>0 GROUP BY day,currency",
    {sql:"SELECT count(*) AS n FROM play_pass WHERE plan IN ('active','ending') AND expiry>?",args:[Date.now()]},
    "SELECT count(*) AS n FROM play_sales WHERE day>=date('now','-89 days') AND checked=0"
  ],"read");
  return {sync:sync.rows,ads:ads.rows,admob:admob.rows,sales:sales.rows,pending:pending.rows[0].n,active:active.rows[0].n};
}
