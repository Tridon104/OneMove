import {reserveMail} from "@/server/mail-quota";
import {privateKey} from "@/server/private-key";
import {authorized} from "@/server/http";
import {mailReady,send} from "@/server/mail";
import {cupStore} from "@/server/cup-store";

export async function POST(req:Request){
  if(!authorized(req,privateKey("CRON_SECRET")))return new Response(null,{status:403});
  if(!mailReady()||process.env.ACCOUNTS_ENABLED!=="true")return new Response(null,{status:503});
  const db=(await cupStore()).db;
  const now=new Date(),date=now.toISOString().slice(0,10);
  const rows=(await db.execute({sql:"SELECT player,language,email,zone,reminder,unsub FROM account WHERE reminder IS NOT NULL AND (sent IS NULL OR sent<>?) AND COALESCE(json_extract(data,?),0)<>1",args:[date,'$.daily."'+date+'".completed']})).rows;
  let sent=0,failed=0;
  for(const row of rows){
    if(sent+failed>=25)break;
    const hour=Number(new Intl.DateTimeFormat("en",{timeZone:String(row.zone),hour:"2-digit",hourCycle:"h23"}).format(now));
    if(hour!==row.reminder)continue;
    if(!await reserveMail(db,"reminder"))break;
    const claim=await db.execute({sql:"UPDATE account SET sent=? WHERE player=? AND unsub=? AND (sent IS NULL OR sent<>?)",args:[date,row.player,row.unsub,date]});
    if(!claim.rowsAffected)continue;
    const it=row.language==="it";
    const intro=it?"La sfida di oggi ti aspetta":"Today’s five puzzles are ready";
    const url=process.env.APP_ORIGIN;
    try{
      await send(String(row.email),"ChessFive · "+intro,intro+"\n"+url+"/?start=daily\n\n"+(it?"Disattiva i promemoria":"Unsubscribe")+"\n"+url+"/?view=settings#unsubscribe="+row.unsub);
      sent++;
    }catch{failed++;}
  }
  return Response.json({sent,failed},{status:failed?502:200});
}
