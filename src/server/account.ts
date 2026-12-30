import {isTestAddress,testCode} from "./play-test";
import {randomBytes,randomInt} from "node:crypto";
import type {NextRequest} from "next/server";
import type {Client} from "@libsql/client";
import {playerId, cupStore} from "./cup-store";

export const sessionCookie="cf_session";
export const authCookie="cf_challenge";
export const cookieFlags={path:"/api/cup",httpOnly:true,secure:true,sameSite:"lax" as const};
export const secret=()=>randomBytes(32).toString("hex");
export const lifetime=30*86400;
export async function limit(db:Client,bucket:string,max:number,seconds:number){
  const now=Date.now();
  const [,r]=await db.batch([
    {sql:"DELETE FROM request_limit WHERE expires<=?",args:[now]},
    {sql:"INSERT INTO request_limit VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET uses=uses+1 WHERE uses<?",args:[playerId(bucket),now+seconds*1000,max]},
  ],"write");
  return r.rowsAffected===1;
}

export async function current(req:NextRequest){
  const token=req.cookies.get(sessionCookie)?.value;
  if(!token)return;
  const db=(await cupStore()).db;
  const user=(await db.execute({sql:"SELECT account.* FROM account JOIN session USING(player) WHERE token=? AND expires>?",args:[playerId(token),Date.now()]})).rows[0];
  if(user && isTestAddress(String(user.email)) && !testCode(String(user.email)))return;
  return user;
}

export async function issueTicket(db:Client,email:string){
  const key=secret(),challenge=secret(),code=testCode(email)??String(randomInt(1000000)).padStart(6,"0");
  const now=Date.now();
  await db.batch([
    ...["magic","login_ticket","session"].map(table=>({sql:"DELETE FROM "+table+" WHERE expires<=?",args:[now]})),
    {sql:"INSERT INTO login_ticket(challenge,token,pin,email,expires) VALUES (?,?,?,?,?)",
      args:[playerId(challenge),playerId(key+challenge),playerId(code+challenge),email,now+900000]},
  ],"write");
  return {key,challenge,code};
}

export async function login(db:Client,token:string,challenge:string,guest:string){
  const pin=/^[0-9]{6}$/.test(token);
  if(!/^[a-f0-9]{64}$/.test(challenge)||(!pin&&!/^[a-f0-9]{64}$/.test(token)))return null;
  const now=Date.now();
  const id=playerId(challenge),digest=playerId(token+challenge);
  // One transaction serializes concurrent link/code submissions. Only an
  // unsuccessful request leaves a ticket whose attempt count can increase.
  const [ticket,,legacy]=await db.batch([
    {sql:"DELETE FROM login_ticket WHERE challenge=? AND "+(pin?"pin":"token")+"=? AND expires>? AND attempts<5 RETURNING email",args:[id,digest,now]},
    {sql:"UPDATE login_ticket SET attempts=attempts+1 WHERE challenge=? AND attempts<5",args:[id]},
    {sql:"DELETE FROM magic WHERE token=? AND expires>? AND ?=0 RETURNING email",args:[digest,now,Number(pin)]},
  ],"write");
  const found=ticket.rows[0]??legacy.rows[0];
  if(!found)return null;
  const email=String(found.email);
  const demo=isTestAddress(email);
  if(demo && (!pin || !testCode(email)))return null;
  const session=secret();
  // Rotate the guest identity at registration. A previously issued guest
  // cookie must never operate on an account after sign-in.
  const player=secret();
  const [created,,result]=await db.batch([
    {sql:"INSERT INTO account(player,email) VALUES (?,?) ON CONFLICT(email) DO NOTHING",args:[player,email]},
    {sql:"INSERT INTO session SELECT ?,player,? FROM account WHERE email=?",args:[playerId(session),now+lifetime*1000,email]},
    {sql:"SELECT player FROM account WHERE email=?",args:[email]},
    ...(guest&&!demo?["cup_group","cup_best","cup_points","cup_attempt","cup_hidden","cup_profile"].map(table=>({
      sql:"UPDATE "+table+" SET player=? WHERE player=? AND EXISTS (SELECT 1 FROM account WHERE email=? AND player=?)",
      args:[player,guest,email,player],
    })):[]),
  ],"write");
  return {session,demo,created:!!created.rowsAffected,player:String(result.rows[0].player)};
}

export async function exported(db:Client,player:string){
  const names=["cup_profile","cup_group","cup_best","cup_points","cup_attempt","cup_hidden"];
  const rows=await db.batch(names.map(name=>({sql:"SELECT "+(name==="cup_attempt"?"day,started":"*")+" FROM "+name+" WHERE player=?",args:[player]})),"read");
  return Object.fromEntries(rows.map((result,i)=>[names[i],result.rows]));
}
