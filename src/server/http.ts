import { timingSafeEqual } from "node:crypto";

export function authorized(req:Request,key?:string){
  if(!key||key.length<32)return false;
  const got=Buffer.from(req.headers.get("authorization")??"");
  const expected=Buffer.from("Bearer "+key);
  return got.length===expected.length&&timingSafeEqual(got,expected);
}

export async function jsonBody(req:Request,limit=4096){
  const site=req.headers.get("sec-fetch-site");
  if((site&&site!=="same-origin")||req.headers.get("content-type")!=="application/json")return null;
  const reader=req.body?.getReader();
  if(!reader)return null;
  const chunks:Uint8Array[]=[];
  let bytes=0;
  while(true){
    const {value,done}=await reader.read();
    if(done)break;
    bytes+=value.length;
    if(bytes>limit){await reader.cancel();return null;}
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
