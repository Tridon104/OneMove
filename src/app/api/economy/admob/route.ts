import {NextRequest,NextResponse} from "next/server";
import {createHash,randomBytes} from "node:crypto";
import {cupStore} from "@/server/cup-store";
import {clientConfig} from "@/server/google-income";
import {connectPublisher,lock,unlock} from "@/server/economy-sync";
import {authorized} from "@/server/http";
import {privateKey} from "@/server/private-key";

const callback="https://chessfive.com/api/economy/admob";
const cookie="__Host-cf-google";
const rand=()=>randomBytes(32).toString("base64url");
const headers={"Cache-Control":"no-store","Referrer-Policy":"no-referrer"};
export async function POST(req:NextRequest){
  if(!authorized(req,privateKey("ADMIN_SECRET"))||req.headers.get("origin")!=="https://chessfive.com")return new Response(null,{status:403});
  try{
    const code_verifier=rand(),state=rand();
    const params=new URLSearchParams({client_id:clientConfig().client_id,redirect_uri:callback,response_type:"code",
      scope:"https://www.googleapis.com/auth/admob.report",access_type:"offline",prompt:"consent select_account",state,
      code_challenge_method:"S256",code_challenge:createHash("sha256").update(code_verifier).digest("base64url")});
    const response=NextResponse.json({url:"https://accounts.google.com/o/oauth2/v2/auth?"+params},{headers});
    response.cookies.set(cookie,lock(JSON.stringify({state,code_verifier,until:Date.now()+600000})),{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:600});
    return response;
  }catch{return new Response(null,{status:503})}
}
export async function GET(req:NextRequest){
  let ok=false;
  try{
    const {state,until,code_verifier}=JSON.parse(unlock(req.cookies.get(cookie)?.value??""));
    const code=req.nextUrl.searchParams.get("code");
    if(state&&req.nextUrl.searchParams.get("state")===state&&code&&until>Date.now()){
      await connectPublisher((await cupStore()).db,code,callback,code_verifier);
      ok=true;
    }
  }catch{/* No access token or provider error in logs. */}
  const response=NextResponse.redirect("https://chessfive.com/admin?admob="+(ok?"ok":"error"),{headers});
  response.cookies.set(cookie,"",{maxAge:0,httpOnly:true,secure:true,path:"/"});
  return response;
}
