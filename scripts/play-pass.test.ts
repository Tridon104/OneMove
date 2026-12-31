import test from "node:test";
import assert from "node:assert/strict";
import {entitlement,playReady} from "../src/server/play-billing";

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
