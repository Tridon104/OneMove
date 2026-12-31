import {after} from "next/server";
import {syncGoogle} from "@/server/economy-sync";
import {playReady,playTestReady} from "@/server/play-billing";
import {privateKey} from "@/server/private-key";
import {connection} from "next/server";
import {cupStore} from "@/server/cup-store";
import {RELEASE} from "@/lib/release";

export async function GET(){
  await connection();
  const env=process.env;
  const reports=!!env.TURSO_DATABASE_URL&&!!privateKey("ADMIN_SECRET");
  let healthy=true;
  try{await (await cupStore()).db.execute("SELECT 1");}catch{healthy=false;}
  if(healthy&&reports)after(async()=>{await syncGoogle((await cupStore()).db)});
  return Response.json({healthy,playBilling:healthy&&playReady(),playLicenseTest:healthy&&playTestReady(),release:RELEASE,reports:healthy&&reports,notice:env.SERVICE_NOTICE||"",
    support:env.SUPPORT_EMAIL?.endsWith("@chessfive.com")?env.SUPPORT_EMAIL:null,
    privacy:env.PRIVACY_EMAIL?.endsWith("@chessfive.com")?env.PRIVACY_EMAIL:null,
    operator:env.PRIVACY_EMAIL&&env.OPERATOR_PUBLIC_NAME||null,
    response:env.SUPPORT_HOURS||null, provider:env.DB_PROVIDER_PUBLIC_NAME||null,
    minimum:env.MINIMUM_AGE||null,law:env.TERMS_LAW||null},
    {status:healthy?200:503,headers:{"Cache-Control":"no-store"}});
}
