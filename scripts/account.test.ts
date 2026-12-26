import {issueTicket,login,secret} from "../src/server/account";
import test from "node:test";
import assert from "node:assert/strict";
import {NextRequest} from "next/server";
import mailer from "nodemailer";
import {GET,POST} from "../src/app/api/cup/account/route";
import {POST as reminders} from "../src/app/api/reminders/route";
import {cupStore,playerId} from "../src/server/cup-store";
import {defaultProgress} from "../src/lib/progress";
import {portable,mergeProgress,readBackup} from "../src/lib/sync";

test("guest transfer is idempotent and excludes live sessions and consent",()=>{
  const a=defaultProgress(),b=defaultProgress();
  a.xp=50;b.xp=25;
  a.daily["2026-12-01"]={marks:["first"],xp:50,completed:false,chestOpened:false};
  b.daily["2026-12-02"]={marks:["retry"],xp:25,completed:false,chestOpened:false};
  b.analytics=true;b.club="private";
  const backup=readBackup(JSON.stringify({format:"OneMove-progress-v1",progress:b}));
  const merged=mergeProgress(a,backup);
  assert.equal(merged.xp,75);
  assert.equal(mergeProgress(merged,backup).xp,75);
  assert.equal(merged.analytics,undefined);
  assert.equal(merged.club,undefined);
  assert.throws(()=>portable({...a,daily:{bad:{}}}));
  assert.throws(()=>portable({...a,xp:-1}));
});

test("email sign-in, session isolation, conflicts, reminders and erasure with a mock mailbox",async t=>{
  const before={...process.env};
  const origin="https://chessfive.com";
  Object.assign(process.env,{TURSO_DATABASE_URL:"file::memory:",ACCOUNTS_ENABLED:"true",SMTP_HOST:"test.invalid",SMTP_USER:"test",SMTP_PASS:"test",MAIL_FROM:"test@chessfive.com",APP_ORIGIN:origin,CRON_SECRET:"a".repeat(36)});
  t.after(()=>{process.env=before;});
  let text="";
  t.mock.method(mailer,"createTransport",()=>({sendMail:async(m:{text:string})=>{text=m.text;}}));
  const path=origin+"/api/cup/account";
  const post=(body:object,cookie="")=>POST(new NextRequest(path,{method:"POST",headers:{cookie,origin,"Content-Type":"application/json"},body:JSON.stringify(body)}));
  const get=(cookie:string)=>GET(new NextRequest(path,{headers:{cookie}})).then(r=>r.json());
  const request=await post({action:"request",email:"guest@example.org"});
  assert.equal(request.status,200);
  const challenge="cf_challenge="+request.cookies.get("cf_challenge")!.value;
  assert.match(text,/code is [0-9]{6}/);
  assert.equal((await get(challenge)).pending,true);
  const verify={action:"verify",key:text.split("#login=")[1]};
  assert.equal((await post(verify)).status,400);
  const guest="87b16943-73f2-4c8f-b350-53e338c962f4";
  const store=await cupStore();
  await store.db.execute({sql:"INSERT INTO cup_hidden VALUES (?)",args:[playerId(guest)]});
  const first=await post(verify,challenge+"; one-move-player="+guest);
  assert.equal(first.status,200);
  assert.equal((await post(verify,challenge)).status,401);
  const cookie="cf_session="+first.cookies.get("cf_session")!.value;
  const {id}=await get(cookie);
  assert.ok(id);
  assert.notEqual(id,playerId(guest));
  assert.equal((await store.db.execute("SELECT player FROM cup_hidden")).rows[0].player,id);
  assert.equal((await get("")).email,undefined);
  const sync={id,action:"sync",revision:0,progress:{...defaultProgress(),xp:300}};
  assert.equal((await post(sync,cookie)).status,200);
  assert.equal((await post(sync,cookie)).status,409);
  assert.equal((await get(cookie)).progress.xp,300);
  const second=await post({action:"request",email:"guest@example.org"});
  const device=await post({action:"verify",key:text.split("#login=")[1]},"cf_challenge="+second.cookies.get("cf_challenge")!.value);
  const mobile="cf_session="+device.cookies.get("cf_session")!.value;
  assert.equal((await get(mobile)).progress.xp,300);
  assert.equal((await post({action:"sync",revision:1,id,progress:{...defaultProgress(),xp:501}},mobile)).status,200);
  assert.equal((await get(cookie)).progress.xp,501);
  const db=(await cupStore()).db;
  assert.equal((await post({id,action:"reminder",hour:8,zone:"Europe/Rome"},cookie)).status,200);
  const hour=new Date().getUTCHours();
  await db.execute({sql:"UPDATE account SET reminder=?,zone='UTC'",args:[hour]});
  const cron=()=>reminders(new Request(origin+"/api/reminders",{method:"POST",headers:{authorization:"Bearer "+process.env.CRON_SECRET}}));
  assert.equal((await (await cron()).json()).sent,1);
  assert.equal((await (await cron()).json()).sent,0);
  assert.ok(text.includes("#unsubscribe="));
  await post({action:"unsubscribe",key:text.split("#unsubscribe=")[1]});
  assert.equal((await get(cookie)).reminder,null);
  await db.execute({sql:"INSERT INTO cup_profile VALUES (?,?)",args:[id,"User1"]});
  await db.execute({sql:"INSERT INTO cup_group VALUES (?,?,?)",args:[id,playerId("test"),"2026-12-01"]});
  assert.equal((await (await post({action:"export"},cookie)).json()).cup.cup_profile[0].name,"User1");
  assert.equal((await post({action:"delete",id},cookie)).status,200);
  assert.equal((await get(cookie)).email,undefined);
  assert.equal((await get(mobile)).email,undefined);
  for(const name of ["cup_group","cup_profile","session","account"])assert.equal((await db.execute("SELECT * FROM "+name)).rows.length,0);
});

test("hiding a player filters public standings before ranking and preserves their group",async()=>{
  const {createClient}=await import("@libsql/client");
  const {CupStore}=await import("../src/server/cup-store");
  const db=createClient({url:"file::memory:"});
  try{
    const store=await new CupStore(db).initialize();
    const day="2026-12-25",a=playerId("first"),b=playerId("second");
    for(const id of [a,b]){
      await store.join(id,"group",day);
      await db.execute({sql:"INSERT INTO cup_best VALUES (?,?,?,10000)",args:[day,id,id===a?5:3]});
    }
    await db.execute({sql:"INSERT INTO cup_hidden VALUES (?)",args:[a]});
    const result=await store.table(b,day);
    assert.equal(result.today.total,1);
    assert.equal(result.today.rows[0].rank,1);
    assert.equal(result.friends?.total,2);
  }finally{db.close();}
});

test("code and link share attempts, browser, expiry and redemption, including concurrent submissions",async()=>{
  const {db}=await cupStore();
  const email="pin@example.org";
  const a=await issueTicket(db,email);
  const wrong=a.code==="000000"?"000001":"000000";
  assert.equal(await login(db,a.code,secret(),""),null);
  for(let i=0;i<5;i++)assert.equal(await login(db,i%2?secret():wrong,a.challenge,""),null);
  assert.equal(await login(db,a.key,a.challenge,""),null);
  assert.equal(await login(db,a.code,a.challenge,""),null);
  const b=await issueTicket(db,email);
  const outcomes=await Promise.all([b.code,b.key].map(k=>login(db,k,b.challenge,"")));
  assert.equal(outcomes.filter(Boolean).length,1);
  const c=await issueTicket(db,email);
  assert.ok(await login(db,c.code,c.challenge,""));
  assert.equal(await login(db,c.key,c.challenge,""),null);
  const d=await issueTicket(db,email);
  await db.execute({sql:"UPDATE login_ticket SET expires=0 WHERE email=?",args:[email]});
  assert.equal(await login(db,d.code,d.challenge,""),null);
  assert.equal(await login(db,d.key,d.challenge,""),null);
  const legacy=secret();
  await db.execute({sql:"INSERT INTO magic VALUES(?,?,?)",args:[playerId(legacy+d.challenge),email,Date.now()+50000]});
  assert.ok(await login(db,legacy,d.challenge,""));
  assert.equal(await login(db,legacy,d.challenge,""),null);
});
