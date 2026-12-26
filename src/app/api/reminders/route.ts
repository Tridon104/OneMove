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
  const yesterday=new Date(now.valueOf()-86400000).toISOString().slice(0,10);
  const todayPath='$.daily."'+date+'"';
  // The next-day message replaces the regular reminder. Never send both.
  const eligible=`reminder IS NOT NULL AND opted IS NOT NULL AND unsub IS NOT NULL
    AND (sent IS NULL OR sent<>?) AND COALESCE(json_extract(data,?),0)<>1`;
  const filter=[date,todayPath+".completed"];
  const rows=(await db.execute({
    sql:`SELECT player,language,email,zone,reminder,unsub,
      (json_extract(data,?)=1 AND json_extract(data,?) IS NULL) AS followup
      FROM account WHERE ${eligible} ORDER BY followup DESC, opted`,
    args:['$.daily."'+yesterday+'".completed',todayPath,...filter]
  })).rows;
  let sent=0,failed=0;
  for(const row of rows){
    if(sent+failed>=25)break;
    const hour=Number(new Intl.DateTimeFormat("en",{timeZone:String(row.zone),hour:"2-digit",hourCycle:"h23"}).format(now));
    if(hour!==row.reminder)continue;
    if(!await reserveMail(db,"reminder"))break;
    // Recheck the latest synced progress and subscription immediately before delivery.
    const claim=await db.execute({sql:`UPDATE account SET sent=? WHERE player=? AND unsub=? AND ${eligible}`,args:[date,row.player,row.unsub,...filter]});
    if(!claim.rowsAffected)continue;
    const it=row.language==="it";
    const title=row.followup
      ?it?"Continua la serie di ieri":"Keep yesterday’s streak going"
      :it?"La sfida di oggi ti aspetta":"Today’s five puzzles are ready";
    const intro=row.followup
      ?it?"Ieri hai completato la sfida. Oggi ci sono cinque posizioni nuove. Riesci a risolverle al primo colpo?":"You finished yesterday’s challenge. Five new positions are ready. Can you solve them on your first try?"
      :it?"Hai due minuti? Completa i cinque quesiti di oggi, una mossa alla volta.":"Have two minutes? Finish today’s five puzzles, one move at a time.";
    const url=process.env.APP_ORIGIN;
    const target=url+"/?start=daily&lang="+(it?"it":"en")+"&utm_source=newsletter&utm_medium=email&utm_campaign=daily&utm_content="+(row.followup?"return-d1":"reminder");
    try{
      await send(String(row.email),"ChessFive · "+title,intro+"\n\n"+(it?"Gioca ora":"Play now")+"\n"+target+"\n\n"+(it?"Disattiva i promemoria":"Unsubscribe")+"\n"+url+"/?view=account#unsubscribe="+row.unsub);
      sent++;
    }catch{failed++;}
  }
  return Response.json({sent,failed},{status:failed?502:200});
}
