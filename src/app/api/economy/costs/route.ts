import {costRows,storeCosts} from "@/server/google-income";
import {cupStore} from "@/server/cup-store";
import {authorized,jsonBody} from "@/server/http";
import {costCredential,adsExport} from "@/server/ads-export";
import {privateKey} from "@/server/private-key";
export async function GET(req:Request){
  const key=costCredential();
  if(!key||!authorized(req,privateKey("ADMIN_SECRET")))return new Response(null,{status:403});
  return new Response(adsExport(key),{headers:{"Cache-Control":"private,no-store","Content-Type":"text/plain; charset=utf-8",
    "Content-Disposition":"attachment; filename=ChessFive-Google-Ads.txt"}});
}
export async function POST(req:Request){
  if(!authorized(req,costCredential()))return new Response(null,{status:403});
  let rows;
  try{rows=costRows(await jsonBody(req,16384))}catch{return new Response(null,{status:400})}
  await storeCosts((await cupStore()).db,rows);
  return Response.json({ok:true});
}
