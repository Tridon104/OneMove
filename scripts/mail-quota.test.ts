import test from "node:test";
import assert from "node:assert/strict";
import {createClient} from "@libsql/client";
import {CupStore} from "../src/server/cup-store";
import {reserveMail} from "../src/server/mail-quota";

test("reminders leave room for sign-in and the mail budget recovers after 24 hours",async t=>{
  const db=createClient({url:"file::memory:"});
  t.after(()=>db.close());
  await new CupStore(db).initialize();
  for(let i=0;i<40;i++)assert.equal(await reserveMail(db,"reminder",i),true);
  assert.equal(await reserveMail(db,"reminder",41),false);
  for(let i=0;i<55;i++)assert.equal(await reserveMail(db,"login",50+i),true);
  assert.equal(await reserveMail(db,"login",86399999),false);
  assert.equal(await reserveMail(db,"login",86400000),true);
  assert.equal(await reserveMail(db,"login",86400000),false);
  assert.equal(await reserveMail(db,"reminder",172800000),true);
});
