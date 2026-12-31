import {syncGoogle} from "@/server/economy-sync";
import {syncRevenue} from "@/server/economics";
import {privateKey} from "@/server/private-key";
import {authorized} from "@/server/http";
import {cupStore} from "@/server/cup-store";
export async function POST(req:Request){
  if(!authorized(req,privateKey("CRON_SECRET")))return new Response(null,{status:403});
  const db=(await cupStore()).db;
  const now=Date.now();
  await db.batch([
    {sql:"DELETE FROM mail_delivery WHERE at<=?",args:[now-86400000]},
    {sql:"DELETE FROM presence WHERE seen<=?",args:[now-120000]},
    {sql:"DELETE FROM cup_attempt WHERE started<=?",args:[now-86400000]},
    {sql:"DELETE FROM report WHERE created<=?",args:[now-30*86400000]},
    ...["magic","login_ticket","session","request_limit"].map(name=>({sql:"DELETE FROM "+name+" WHERE expires<=?",args:[now]})),
    ...["cup_best","cup_points"].map(name=>"DELETE FROM "+name+" WHERE day<date('now','-31 days')"),
    ...["daily_metric","funnel","cash_source","revenue"].map(name=>"DELETE FROM "+name+" WHERE day<date('now','-180 days')"),
    "DELETE FROM cup_club WHERE club NOT IN (SELECT club FROM cup_group)",
  ],"write");
  await syncGoogle(db);
  await syncRevenue(db).catch(()=>console.warn("Billing reports postponed"));
  return Response.json({ok:true});
}
