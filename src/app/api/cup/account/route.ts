import {playPlan,playReady,playTestReady} from "@/server/play-billing";
import {isTestAddress,testCode} from "@/server/play-test";
import {validBucket} from "@/lib/campaign";
import {conversion} from "@/server/conversions";
import {recentPurchase,offer,canErase,paymentLink,planState} from "@/server/billing";
import {reserveMail} from "@/server/mail-quota";
import {privateKey} from "@/server/private-key";
import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import {cupStore, playerId} from "@/server/cup-store";
import {current,limit,issueTicket,secret,sessionCookie,authCookie,cookieFlags,lifetime,login,exported} from "@/server/account";
import {jsonBody} from "@/server/http";
import {mailReady,send} from "@/server/mail";
import {portable} from "@/lib/sync";

const answer=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const fail=(status=400)=>answer({ok:false},status);
const ready=()=>mailReady()&&process.env.ACCOUNTS_ENABLED==="true";
const token=/^[a-f0-9]{64}$/;
export async function GET(req:NextRequest){
  try{
    const user=await current(req);
    const challenge=req.cookies.get(authCookie)?.value;
    const pending=!user&&challenge&&token.test(challenge)&&!!(await (await cupStore()).db.execute({
      sql:"SELECT 1 FROM login_ticket WHERE challenge=? AND expires>? AND attempts<5",args:[playerId(challenge),Date.now()]
    })).rows.length;
    const demo=!!user&&isTestAddress(String(user.email));
    const google=user&&!demo?await playPlan((await cupStore()).db,String(user.player),undefined,String(user.email)):undefined;
    const plan=demo?"active":google??(user?await planState((await cupStore()).db,String(user.player)):await offer());
    return answer({pending,plan,playTest:!!user&&playTestReady(),play:!!google,playReady:!!user&&!demo&&playReady(String(user.email)),enabled:ready(),minimum:process.env.MINIMUM_AGE,reminders:ready()&&!!privateKey("CRON_SECRET"),
      ...(user?{email:user.email,id:user.player,revision:user.revision,reminder:user.reminder,zone:user.zone,
      code:user.code,progress:user.data?JSON.parse(String(user.data)):null}:{})});
  }catch{return fail(503);}
}

export async function POST(req:NextRequest){
  const body=await jsonBody(req,512000).catch(()=>null);
  if(!body||typeof body.action!=="string")return fail();
  try{
    const store=await cupStore(),db=store.db;
    const user=await current(req);
    const cookie=req.cookies.get("one-move-player")?.value||"";
    const guest=/^[0-9a-f-]{36}$/.test(cookie)?playerId(cookie):"";
    const now=Date.now();
    const action=body.action;
    if(action==="request"||action==="verify"){
      if(!ready()||user||req.headers.get("origin")!==process.env.APP_ORIGIN)return fail(403);
      if(action==="request"){
        const parsed=z.email().max(254).safeParse(body.email);
        if(!parsed.success)return fail();
        const email=parsed.data.toLowerCase();
        if(isTestAddress(email)){
          if(!testCode(email))return fail(400);
          if(!await limit(db,"play-demo:"+email,12,900))return fail(429);
          const {challenge}=await issueTicket(db,email);
          const response=answer({ok:true});
          response.cookies.set(authCookie,challenge,{...cookieFlags,maxAge:900});
          return response;
        }
        if(!await limit(db,"mail:"+email,3,900)||!await limit(db,"all-mail",100,900))return fail(429);
        if(!await reserveMail(db,"login"))return fail(503);
        const {key,challenge,code}=await issueTicket(db,email);
        const link=process.env.APP_ORIGIN+"/?view=account#login="+key;
        const it=body.language==="it";
        await send(email,it?"Accedi a ChessFive":"Sign in to ChessFive",
          (it?`Il tuo codice ChessFive è ${code}. Inseriscilo nel gioco entro 15 minuti. Non condividerlo. Se non hai richiesto l’accesso, ignora questa email. In alternativa apri questo link nello stesso browser:`
            :`Your ChessFive code is ${code}. Enter it in the game within 15 minutes. Do not share it. If you did not request this, ignore this email. Alternatively, open this link in the same browser:`)+"\n\n"+link);
        const r=answer({ok:true});
        r.cookies.set(authCookie,challenge,{...cookieFlags,maxAge:900});
        return r;
      }
      const challenge=req.cookies.get(authCookie)?.value;
      if(!challenge||typeof body.key!=="string"||(!token.test(body.key)&&!/^\d{6}$/.test(body.key)))return fail();
      const session=await login(db,body.key,challenge,guest);
      if(!session)return fail(401);
      if(session.created&&!session.demo&&guest&&typeof body.club==="string"&&/^[a-f0-9]{32}$/.test(body.club))
        await db.execute({sql:"UPDATE account SET code=? WHERE player=? AND EXISTS (SELECT 1 FROM cup_group WHERE player=? AND club=?)",args:[body.club,session.player,session.player,playerId(body.club)]});
      const r=answer({created:session.created,id:session.player});
      r.cookies.set(authCookie,"",{...cookieFlags,maxAge:0});
      r.cookies.set(sessionCookie,session.session,{...cookieFlags,maxAge:lifetime});
      if(session.created)r.cookies.set("one-move-player","",{...cookieFlags,maxAge:0});
      return r;
    }
    if(action==="unsubscribe"&&typeof body.key==="string"&&token.test(body.key)){
      await db.execute({sql:"UPDATE account SET reminder=NULL,unsub=NULL,zone=NULL, opted=NULL WHERE unsub=?",args:[body.key]});
      return answer({ok:true});
    }
    if(action==="export"){
      const player=user?String(user.player):guest;
      return answer({account:user?{campaign:(await db.execute({sql:"SELECT day,source FROM cash_source WHERE player=?",args:[String(user.player)]})).rows[0],billingCustomer:(await db.execute({sql:"SELECT customer FROM billing WHERE player=?",args:[String(user.player)]})).rows[0]?.customer,email:user.email,reminder:user.reminder,zone:user.zone,opted:user.opted,progress:JSON.parse(String(user.data))}:null,
        cup:player?await exported(db,player):{}});
    }
    if(action==="forgetCampaign"&&user&&req.headers.get("origin")===process.env.APP_ORIGIN){
      await db.execute({sql:"DELETE FROM cash_source WHERE player=?",args:[user.player]});
      return answer({ok:true});
    }
    if(!user||body.id!==user.player)return fail(401);
    const player=String(user.player);
    if(isTestAddress(String(user.email)) && !["sync","delete","logout","reminder"].includes(action))return fail(403);
    if(action==="playReceipt"){
      if(!playReady(String(user.email))||req.headers.get("origin")!==process.env.APP_ORIGIN)return fail(403);
      if(typeof body.purchase!=="string"||!/^[-a-zA-Z0-9._~+=]{10,4096}$/.test(body.purchase))return fail();
      if(!await limit(db,"play:"+player,12,60))return fail(429);
      const state=await playPlan(db,player,body.purchase,String(user.email));
      return state==="active"||state==="ending"?answer({ok:true,test:playTestReady()}):fail(409);
    }
    if(action==="confirmPurchase"){
      if(body.meta!==true||req.headers.get("origin")!==process.env.APP_ORIGIN||process.env.NEXT_PUBLIC_META_CONVERSIONS!=="true")return fail(403);
      if(!await limit(db,"confirm:"+player,3,300))return fail(429);
      const purchase=await recentPurchase(db,player);
      if(purchase)await conversion(req,"purchase",true,"/",purchase);
      return answer({ok:true});
    }
    if(action==="checkout"||action==="portal"){
      if(req.headers.get("origin")!==process.env.APP_ORIGIN)return fail(403);
      if(!await limit(db,"billing:"+player,8,60))return fail(429);
      if(action==="checkout"&&await playPlan(db,player,undefined,String(user.email)))return fail(409);
      const url=await paymentLink(db,player,String(user.email),action==="portal");
      if(action==="checkout"&&url.startsWith("https://checkout.stripe.com/")&&typeof body.source==="string"&&validBucket(body.source)){
        await db.execute({sql:"INSERT OR IGNORE INTO cash_source SELECT player,date('now'),? FROM billing WHERE player=?",args:[body.source,player]}).catch(()=>{});
      }
      return answer({url});
    }
    if(action==="sync"){
      if(!Number.isSafeInteger(body.revision))return fail();
      const progress=portable(body.progress);
      const update=await db.execute({sql:"UPDATE account SET data=?,revision=revision+1 WHERE player=? AND revision=?",args:[JSON.stringify(progress),player,body.revision]});
      return update.rowsAffected?answer({revision:body.revision+1}):fail(409);
    }
    if(action==="reminder"){
      const hour=body.hour;
      if(hour!==null&&(!ready()||!privateKey("CRON_SECRET")||![8,20].includes(hour)||typeof body.zone!=="string"||body.zone.length>60))return fail();
      if(hour!==null)new Intl.DateTimeFormat("en",{timeZone:body.zone});
      // Reviewers can test the actual settings. Without opt-in and unsubscribe
      // tokens the non-deliverable demo identity is never eligible for mail.
      const deliver=hour!==null && !isTestAddress(String(user.email));
      await db.execute({sql:"UPDATE account SET reminder=?,zone=?,language=?,unsub=?,opted=? WHERE player=?",
        args:[hour,hour===null?null:body.zone,body.language==="it"?"it":"en",deliver?secret():null,deliver?now:null,player]});
      return answer({ok:true});
    }
    if(action==="delete"||action==="logout"){
      if(action==="delete"){
        if(!await canErase(db,player))return fail(409);
        await db.batch(["magic","login_ticket"].map(table=>({sql:"DELETE FROM "+table+" WHERE email=?",args:[String(user.email)]})),"write");
        await store.deletePlayer(player,true);
      }else await db.execute({sql:"DELETE FROM session WHERE token=?",args:[playerId(req.cookies.get(sessionCookie)!.value)]});
      const r=answer({ok:true});
      r.cookies.set(sessionCookie,"",{...cookieFlags,maxAge:0});
      return r;
    }
    return fail();
  }catch(e){return fail(e instanceof z.ZodError||e instanceof RangeError?400:503);}
}
