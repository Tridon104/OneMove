"use client";
import type { Language } from "@/lib/language";

export function StartLink({language}:{language:Language}){
  const href="/?start=daily&lang="+language;
  return <a className="action" href={href} onClick={event=>{
    const params=new URLSearchParams(location.search);
    const target=new URL(href,location.origin);
    for(const key of ["utm_source","utm_campaign","utm_medium"]) {
      const value=params.get(key);
      if(value&&/^[a-z0-9_-]{1,48}$/i.test(value)) target.searchParams.set(key,value);
    }
    event.currentTarget.href=target.href;
  }}>{language==="it"?"Gioca ora →":"Play now →"}</a>;
}
