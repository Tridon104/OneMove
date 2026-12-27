// Public publisher identifiers only. Verification does not switch on ad delivery.
export function publisherId(value?:string) {
  return value&&/^ca-pub-\d{16}$/.test(value)?value:undefined;
}
// ChessFive's public verification record. An explicit empty override disables it.
const chessFiveClient="ca-pub-3394497759215986";
export const publisher=publisherId(process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? chessFiveClient);

// Never pair the ChessFive Home unit with a different publisher.
export function homeUnit(client:string|undefined,slot?:string) {
  const id=slot ?? (client===chessFiveClient?"2292300309":undefined);
  return client&&publisherId(client)&&id&&/^\d{10}$/.test(id)?{client,slot:id}:null;
}
const unit=homeUnit(publisher,process.env.NEXT_PUBLIC_ADSENSE_SLOT);
// Consent-only rollout for testing the published Google message before delivery.
export const consentScript=process.env.NEXT_PUBLIC_ADSENSE_CMP==="true"&&unit
  ?"https://fundingchoicesmessages.google.com/i/"+unit.client.slice(3)+"?ers=1":null;
export const placement=consentScript&&process.env.NEXT_PUBLIC_ADSENSE_ENABLED==="true"?unit:null;

export type ConsentSignal={
  listenerId?:number;eventStatus?:string;cmpStatus?:string;gdprApplies?:boolean;
  tcString?:string;cmpId?:number;
  purpose?:{consents?:Record<number,boolean>};
  vendor?:{consents?:Record<number,boolean>};
};

// Require positive TCF signals for device access, basic ads and Google Advertising Products.
// This switch is separate from first-party analytics and Meta measurement.
export function permitsAd(data?:ConsentSignal){
  return data?.gdprApplies===true&&data.cmpStatus==="loaded"&&!!data.tcString&&!!data.cmpId&&
    (data.eventStatus==="tcloaded"||data.eventStatus==="useractioncomplete")&&
    data.purpose?.consents?.[1]===true&&data.purpose.consents[2]===true&&data.vendor?.consents?.[755]===true;
}

export const adsterraEnabled=!placement&&process.env.NEXT_PUBLIC_ADSTERRA_ENABLED!=="false";
