import {randomBytes} from "node:crypto";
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
  return (await db.execute({sql:"SELECT account.* FROM account JOIN session USING(player) WHERE token=? AND expires>?",args:[playerId(token),Date.now()]})).rows[0];
}

export async function login(db:Client,token:string,challenge:string,guest:string){
  const now=Date.now();
  const found=(await db.execute({sql:"DELETE FROM magic WHERE token=? AND expires>? RETURNING email",args:[playerId(token+challenge),now]})).rows[0];
  if(!found)return null;
  const email=String(found.email);
  const session=secret();
  // Rotate the guest identity at registration. A previously issued guest
  // cookie must never operate on an account after sign-in.
  const player=secret();
  const [created,,result]=await db.batch([
    {sql:"INSERT INTO account(player,email) VALUES (?,?) ON CONFLICT(email) DO NOTHING",args:[player,email]},
    {sql:"INSERT INTO session SELECT ?,player,? FROM account WHERE email=?",args:[playerId(session),now+lifetime*1000,email]},
    {sql:"SELECT player FROM account WHERE email=?",args:[email]},
    ...(guest?["cup_group","cup_best","cup_points","cup_attempt","cup_hidden","cup_profile"].map(table=>({
      sql:"UPDATE "+table+" SET player=? WHERE player=? AND EXISTS (SELECT 1 FROM account WHERE email=? AND player=?)",
      args:[player,guest,email,player],
    })):[]),
  ],"write");
  return {session,created:!!created.rowsAffected,player:String(result.rows[0].player)};
}

export async function exported(db:Client,player:string){
  const names=["cup_profile","cup_group","cup_best","cup_points","cup_attempt","cup_hidden"];
  const rows=await db.batch(names.map(name=>({sql:"SELECT "+(name==="cup_attempt"?"day,started":"*")+" FROM "+name+" WHERE player=?",args:[player]})),"read");
  return Object.fromEntries(rows.map((result,i)=>[names[i],result.rows]));
}
