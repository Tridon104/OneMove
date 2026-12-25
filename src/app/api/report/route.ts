import {privateKey} from "@/server/private-key";
import {randomUUID} from "node:crypto";
import {z} from "zod";
import {jsonBody} from "@/server/http";
import {cupStore} from "@/server/cup-store";
import {limit} from "@/server/account";
import {RELEASE} from "@/lib/release";

const report=z.object({
  type:z.enum(["puzzle","bug","name"]),
  note:z.string().trim().min(3).max(500),
  context:z.string().regex(/^[A-Za-z0-9_ .:-]{1,140}$/),
});

export async function POST(req:Request){
  if(!process.env.TURSO_DATABASE_URL||!privateKey("ADMIN_SECRET"))return new Response(null,{status:503});
  const parsed=report.safeParse(await jsonBody(req).catch(()=>null));
  if(!parsed.success)return new Response(null,{status:400});
  const {type,note,context}=parsed.data;
  try{
    const db=(await cupStore()).db;
    if(!await limit(db,"report:"+context+note,2,900)||!await limit(db,"reports",120,900))return new Response(null,{status:429});
    const id=randomUUID();
    await db.execute({sql:"INSERT INTO report VALUES(?,?,?,?,?,?)",args:[id,Date.now(),type,context,note,RELEASE]});
    return Response.json({id});
  }catch{return new Response(null,{status:503});}
}
