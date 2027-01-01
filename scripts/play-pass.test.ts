import {createHash} from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import {entitlement,playReady,eligibleForPlay} from "../src/server/play-billing";

test("Google Play membership checks owner, plan, status and expiry before activation",()=>{
  const item={productId:"chessfive_premium",expiryTime:"2027-02-01T00:00:00Z",offerDetails:{basePlanId:"monthly"},autoRenewingPlan:{autoRenewEnabled:true}};
  const active={externalAccountIdentifiers:{obfuscatedExternalAccountId:"player"},subscriptionState:"SUBSCRIPTION_STATE_ACTIVE",lineItems:[item]};
  const now=Date.parse("2027-01-02");
  assert.equal(entitlement(active,"player",now).plan,"active");
  assert.throws(()=>entitlement(active,"other",now));
  assert.throws(()=>entitlement({...active,lineItems:[{...item,productId:"not_premium"}]},"player",now));
  assert.throws(()=>entitlement({...active,lineItems:[{...item,offerDetails:{basePlanId:"annual"}}]},"player",now));
  assert.equal(entitlement(active,"player",Date.parse(item.expiryTime)).until,0);
  for(const state of ["ON_HOLD","PAUSED","PENDING","EXPIRED","UNKNOWN"]){
    assert.equal(entitlement({...active,subscriptionState:"SUBSCRIPTION_STATE_"+state},"player",now).until,0);
  }
  assert.equal(entitlement({...active,subscriptionState:"SUBSCRIPTION_STATE_CANCELED"},"player",now).plan,"ending");
  if(process.env.PLAY_BILLING_ENABLED!=="true")assert.equal(playReady(),false);
});

test("license test requires one signed-in Gmail and Google's test receipt",t=>{
  const before=process.env;
  t.after(()=>{process.env=before;});
  process.env={...before,PLAY_BILLING_LICENSE_TESTER:"tester@gmail.com"};
  delete process.env.PLAY_BILLING_ENABLED;
  assert.equal(eligibleForPlay(),false);
  assert.equal(eligibleForPlay("other@gmail.com"),false);
  assert.equal(eligibleForPlay("tester@gmail.com"),true);
  process.env.PLAY_BILLING_LICENSE_TESTER=createHash("sha256").update("tester@gmail.com").digest("hex");
  assert.equal(eligibleForPlay("Tester@gmail.com"),true);
  assert.equal(eligibleForPlay("other@gmail.com"),false);
  const rec={subscriptionState:"SUBSCRIPTION_STATE_ACTIVE",externalAccountIdentifiers:{obfuscatedExternalAccountId:"p"},
    lineItems:[{productId:"chessfive_premium",expiryTime:"2027-01-03T00:00:00Z",offerDetails:{basePlanId:"monthly"}}]};
  const now=Date.parse("2027-01-02");
  assert.throws(()=>entitlement(rec,"p",now),/License tester/);
  assert.equal(entitlement({...rec,testPurchase:{}},"p",now).plan,"ending");
  process.env.PLAY_BILLING_ENABLED="true";
  assert.equal(eligibleForPlay("other@gmail.com"),false);
  process.env.PLAY_BILLING_ENABLED="false";
  assert.equal(eligibleForPlay("tester@gmail.com"),false);
});

test("Only a verified consumer Gmail dotted spelling matches the undotted Play license tester",t=>{
  const before=process.env;
  t.after(()=>{process.env=before});
  process.env={...before,PLAY_BILLING_LICENSE_TESTER:createHash("sha256").update("testplayer49@gmail.com").digest("hex")};
  delete process.env.PLAY_BILLING_ENABLED;
  assert.equal(eligibleForPlay("Test.Player49@Gmail.com"),true);
  assert.equal(eligibleForPlay("testplayer49@gmail.com"),true);
  for(const address of ["test.player46@gmail.com","test.player49@example.com","test.player49+tag@gmail.com",
    "test..player49@gmail.com","test.player49@googlemail.com",undefined]){
    assert.equal(eligibleForPlay(address),false);
  }
  process.env.PLAY_BILLING_ENABLED="false";
  assert.equal(eligibleForPlay("test.player49@gmail.com"),false);
});
