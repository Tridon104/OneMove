import {createHmac} from "node:crypto";
import {privateKey} from "./private-key";

export function costCredential(){
  const secret=privateKey("ADMIN_SECRET");
  if(!secret)return;
  return createHmac("sha256",secret).update("ChessFive/GoogleAds/CostOnly/v1").digest("hex");
}
// The script has no ad-editing calls. No campaign names or click identifiers leave Ads.
export function adsExport(key:string){
  return `function main() {
  const account = AdsApp.currentAccount();
  const customer = account.getCustomerId().replace(/-/g,"");
  if (!customer.endsWith("6772") || account.getCurrencyCode() !== "EUR") throw Error("Controlla account e valuta");
  const through = Utilities.formatDate(new Date(), account.getTimeZone(), "yyyy-MM-dd");
  const rows = Array.from({length:90}, (_,i)=>({
    day:new Date(Date.parse(through)-i*86400000).toISOString().slice(0,10), micros:0
  }));
  const query = "SELECT campaign.name, campaign.app_campaign_setting.app_id, segments.date, metrics.cost_micros FROM campaign WHERE segments.date BETWEEN '"+rows[89].day+"' AND '"+through+"'";
  for (const r of AdsApp.search(query)) {
    const id = (r.campaign.appCampaignSetting || {}).appId;
    if (id ? id !== "com.chessfive.daily" : !/^ChessFive(?:$|[ _|:-])/i.test(r.campaign.name)) continue;
    const day = rows.find(item=>item.day === r.segments.date);
    if (!day || !Number.isSafeInteger(Number(r.metrics.costMicros))) throw Error("Dati incompleti");
    day.micros += Number(r.metrics.costMicros);
  }
  if (AdsApp.getExecutionInfo().isPreview()) {Logger.log("Verifica completata, nessun invio");return;}
  const result = UrlFetchApp.fetch("https://chessfive.com/api/economy/costs", {
    method:"post",contentType:"application/json",followRedirects:false,muteHttpExceptions:true,
    headers:{Authorization:"Bearer ${key}"},payload:JSON.stringify({customer,currency:"EUR",through,rows})
  });
  if (result.getResponseCode() !== 200) throw Error("Sincronizzazione non riuscita");
}`;
}
