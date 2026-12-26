import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync, rmSync, writeFileSync, chmodSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {mailReady,send} from "../src/server/mail";

test("Hostinger sends to a single recipient and rejects missing credentials and provider errors",async t=>{
  const before={...process.env};
  const dir=mkdtempSync(join(tmpdir(),"chessfive-mail-"));
  const file=join(dir,".env.mail");
  t.after(()=>{process.env=before;rmSync(dir,{recursive:true,force:true});});
  Object.assign(process.env,{TURSO_DATABASE_URL:"file::memory:",MAILBOX_ID:"ACtest",
    MAIL_API_TOKEN_FILE:file,APP_ORIGIN:"https://chessfive.com",MAIL_FROM:"test@chessfive.com"});
  assert.equal(mailReady(),false);
  const placeholder="a".repeat(48);
  writeFileSync(file,"MAIL_API_TOKEN="+placeholder+"\n",{mode:0o600});
  assert.equal(mailReady(),true);
  let status=204;
  const mock=t.mock.method(globalThis,"fetch",async (address:string,init:RequestInit)=>{
    assert.equal(address,"https://api.mail.hostinger.com/api/v1/mailboxes/ACtest/send");
    assert.equal(new Headers(init.headers).get("authorization"),"Bearer "+placeholder);
    assert.equal(init.redirect,"error");
    assert.deepEqual(JSON.parse(String(init.body)),{displayName:"ChessFive",to:["test@example.org"],subject:"Login",text:"Message"});
    return new Response(null,{status});
  });
  const deliver=()=>send("test@example.org","Login","Message");
  await deliver();
  status=429; await assert.rejects(deliver,/HTTP 429/);
  chmodSync(file,0o644);
  await assert.rejects(deliver,/disabled/);
  assert.equal(mock.mock.callCount(),2);
});
