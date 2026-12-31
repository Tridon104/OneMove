import type {Client} from "@libsql/client";
import {z} from "zod";
import {privateKey} from "./private-key";

export const publisher="accounts/pub-3394497759215986";
const app="6580726225",banner="9431707114",video="1469456616";
const ym=(day:string)=>{const [year,month,date]=day.split("-").map(Number);return {year,month,day:date}};
export const dayKey=(ms=Date.now())=>new Date(ms).toISOString().slice(0,10);
export const days=(end=Date.now(),n=90)=>Array.from({length:n},(_,i)=>dayKey(end-i*86400000));
const safeInt=z.coerce.number().int().min(0).max(1e14);
const dimension=z.object({value:z.string()});
const line=z.object({dimensionValues:z.object({DATE:dimension,APP:dimension,AD_UNIT:dimension}),
  metricValues:z.object({ESTIMATED_EARNINGS:z.object({microsValue:safeInt}),IMPRESSIONS:z.object({integerValue:safeInt})})});
const unit=(id:string)=>"ca-app-"+publisher.slice(9)+"/"+id;
export function adRows(raw:unknown,range:string[]){
  const records=z.array(z.object({header:z.object({localizationSettings:z.object({currencyCode:z.literal("EUR")})}).optional(),
    row:line.optional(),footer:z.object({warnings:z.array(z.object({type:z.string()})).optional()}).optional()})).parse(raw);
  if(!records[0]?.header||!records.at(-1)?.footer||records.at(-1)?.footer?.warnings?.some(w=>w.type!=="REPORT_CURRENCY_NOT_ACCOUNT_CURRENCY"))throw Error("report");
  const rows=new Map(range.map(day=>[day,{day,banner:0,video:0,banners:0,videos:0}]));
  for(const record of records.slice(1,-1)){
    if(!record.row)throw Error("row");
    const {dimensionValues:d,metricValues:m}=record.row;
    if(![app,"ca-app-"+publisher.slice(9)+"~"+app].includes(d.APP.value))throw Error("app");
    const id=d.AD_UNIT.value.split("/").at(-1);
    const row=rows.get(d.DATE.value.replace(/^(\d{4})(\d\d)(\d\d)$/,"$1-$2-$3"));
    if(!row||!(id===banner||id===video))throw Error("unit");
    row[id===banner?"banner":"video"]+=m.ESTIMATED_EARNINGS.microsValue;
    row[id===banner?"banners":"videos"]+=m.IMPRESSIONS.integerValue;
  }
  return [...rows.values()];
}
export async function readAdMob(token:string){
  const range=days();
  const response=await fetch("https://admob.googleapis.com/v1/"+publisher+"/networkReport:generate",{
    method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
    body:JSON.stringify({reportSpec:{dateRange:{startDate:ym(range.at(-1)!),endDate:ym(range[0])},
      dimensions:["DATE","APP","AD_UNIT"],dimensionFilters:[{dimension:"AD_UNIT",matchesAny:{values:[unit(banner),unit(video)]}}],
      metrics:["ESTIMATED_EARNINGS","IMPRESSIONS"],localizationSettings:{currencyCode:"EUR"}}}),
    cache:"no-store",signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error("admob");
  return adRows(await response.json(),range);
}
export function clientConfig(){
  const raw=privateKey("ADMOB_CLIENT");
  if(!raw)throw Error("missing");
  return z.object({client_id:z.string().endsWith(".apps.googleusercontent.com"),client_secret:z.string().min(10)}).parse(JSON.parse(raw).web);
}
export async function oauthToken(details:Record<string,string>){
  const {client_id,client_secret}=clientConfig();
  const r=await fetch("https://oauth2.googleapis.com/token",{method:"POST",body:new URLSearchParams({client_id,client_secret,...details}),signal:AbortSignal.timeout(9000)});
  if(!r.ok)throw Error("oauth");
  return z.object({access_token:z.string().min(20),refresh_token:z.string().optional()}).parse(await r.json());
}
export async function storeAdMob(db:Client,rows:ReturnType<typeof adRows>){
  await db.batch(rows.map(r=>({sql:"INSERT OR REPLACE INTO google_admob VALUES (?,?,?,?,?)",
    args:[r.day,r.banner,r.video,r.banners,r.videos]})),"write");
}

const costReport=z.object({customer:z.string().regex(/^[0-9]{6}6772$/),currency:z.literal("EUR"),through:z.iso.date(),
  rows:z.array(z.object({day:z.iso.date(),micros:z.number().int().min(0).max(1e14)})).max(90)});
export function costRows(body:unknown,now=Date.now()){
  const data=costReport.parse(body);
  const end=Date.parse(data.through);
  if(Math.abs(Date.parse(dayKey(now))-end)>86400000)throw Error("date");
  const range=days(end);
  if(data.rows.length!==range.length||data.rows.some((r,i)=>r.day!==range[i]))throw Error("missing");
  return data.rows;
}
export async function storeCosts(db:Client,rows:ReturnType<typeof costRows>){
  await db.batch([...rows.map(r=>({sql:"INSERT OR REPLACE INTO google_cost VALUES (?,?)",args:[r.day,r.micros]})),
    {sql:"INSERT OR REPLACE INTO google_sync VALUES ('ads',?,?,?)",args:[Date.now(),Date.now(),"ok"]}],"write");
}
