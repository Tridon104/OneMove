// Public publisher identifiers only. Verification does not switch on ad delivery.
export function publisherId(value?:string) {
  return value&&/^ca-pub-\d{16}$/.test(value)?value:undefined;
}
// ChessFive's public verification record. An explicit empty override disables it.
const client=process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
export const publisher=publisherId(client ?? "ca-pub-3394497759215986");
const slot=process.env.NEXT_PUBLIC_ADSENSE_SLOT;
export const placement=process.env.NEXT_PUBLIC_ADSENSE_ENABLED==="true"&&client&&publisher&&slot&&/^\d{10}$/.test(slot)
  ?{client:publisher,slot}:null;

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
