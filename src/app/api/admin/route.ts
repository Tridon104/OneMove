import {googleDashboard,syncGoogle} from "@/server/economy-sync";
import {parseLedger,fields} from "@/lib/android-money";
import {finances,syncRevenue,report} from "@/server/economics";
import {mailLimits} from "@/server/mail-quota";
import {privateKey} from "@/server/private-key";
import {authorized,jsonBody} from "@/server/http";
import {cupStore} from "@/server/cup-store";

export async function POST(req:Request){
  if(!authorized(req,privateKey("ADMIN_SECRET")))return new Response(null,{status:403});
  const body=await jsonBody(req,128000).catch(()=>null);
  if(!body)return new Response(null,{status:400});
  const db=(await cupStore()).db;
  if(body.action==="checkGoogle")await syncGoogle(db,Date.now(),true);
  if(body.action==="ledger"){
    let rows;
    try{rows=parseLedger(String(body.report),new Date().toISOString().slice(0,10));}
    catch{return new Response(null,{status:400});}
    await db.batch(rows.map(r=>({sql:"INSERT OR REPLACE INTO android_ledger VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",args:[r.day,r.source,...fields.map(k=>r[k])]})),"write");
  }
  if(body.action==="syncRevenue")await syncRevenue(db);
  if(body.action==="report"){
    const input=report.safeParse(body.report);
    if(!input.success)return new Response(null,{status:400});
    const {day,format,impressions,cents}=input.data;
    await db.execute({sql:"INSERT OR REPLACE INTO ad_report VALUES (?,?,?,?)",args:[day,format,impressions,cents]});
  }
  if(body.action==="close"||body.action==="rename"){
    if(typeof body.id!=="string")return new Response(null,{status:400});
    if(body.action==="rename"){
      const name=(await db.execute({sql:"SELECT context FROM report WHERE id=? AND type='name'",args:[body.id]})).rows[0]?.context;
      if(typeof name!=="string"||!/^[a-zA-Z0-9_]{3,16}$/.test(name))return new Response(null,{status:400});
      await db.batch([
        {sql:"INSERT OR IGNORE INTO rejected_name VALUES (?)",args:[name]},
        {sql:"DELETE FROM cup_profile WHERE name=?",args:[name]},
      ],"write");
    }
    await db.execute({sql:"DELETE FROM report WHERE id=?",args:[body.id]});
  }
  const [funnel,reports,daily,mail]=await db.batch([
    "SELECT cohort,source,event,SUM(total) AS n FROM funnel WHERE cohort>=date('now','-90 days') GROUP BY cohort,source,event ORDER BY cohort DESC,source",
    "SELECT * FROM report ORDER BY created LIMIT 100",
    "SELECT day,event,total FROM daily_metric WHERE day>=date('now','-30 days') ORDER BY day DESC,event",
    {sql:"SELECT COUNT(*) AS used,MIN(at) AS oldest FROM mail_delivery WHERE at>?",args:[Date.now()-86400000]},
  ],"read");
  const [ledger,orders,android]=await db.batch([
    "SELECT * FROM android_ledger WHERE day>=date('now','-89 days') ORDER BY day DESC,source",
    "SELECT day,test,count(*) n FROM play_orders WHERE day>=date('now','-89 days') GROUP BY day,test",
    "SELECT day,source,event,SUM(total) n FROM funnel WHERE day>=date('now','-89 days') AND source GLOB 'play[-/]*' AND event IN ('active','firstDailyFinish','playCheckout','playActivated','premiumView') GROUP BY day,source,event"
  ],"read");
  return Response.json({google:await googleDashboard(db),ledger:ledger.rows,orders:orders.rows,android:android.rows,money:await finances(db),today:new Date().toISOString().slice(0,10),mail:{...mailLimits,used:Number(mail.rows[0].used),next:mail.rows[0].oldest==null?null:Number(mail.rows[0].oldest)+86400000},funnel:funnel.rows,reports:reports.rows,daily:daily.rows},{headers:{"Cache-Control":"private,no-store"}});
}
