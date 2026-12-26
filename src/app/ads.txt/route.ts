import {publisher} from "@/lib/advertising";

export async function GET(){
  if(!publisher)return new Response(null,{status:404});
  return new Response("google.com, "+publisher.slice(3)+", DIRECT, f08c47fec0942fa0\n",
    {headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"public,max-age=3600"}});
}
