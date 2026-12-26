"use client";
import type { Language } from "@/lib/language";
import {campaignQuery} from "@/lib/campaign";
import {measure} from "@/lib/metrics";

function carry(link:HTMLAnchorElement){
  const target=new URL(link.href);
  for(const [key,value] of campaignQuery(new URLSearchParams(location.search))) target.searchParams.set(key,value);
  link.href=target.href;
}

export function LandingLanguage({language}:{language:Language}){
  return <a href={language==="it"?"/play":"/gioca"} onClick={e=>carry(e.currentTarget)}>{language==="it"?"English":"Italiano"}</a>;
}

export function StartLink({language,solved}:{language:Language;solved?:boolean}){
  const href="/?start=daily&lang="+language;
  return <a className="action" href={href} onClick={event=>{
    carry(event.currentTarget);
    if(solved!==undefined)measure(solved?"demoContinue":"demoSkip");
  }}>{language==="it"?"Gioca la sfida →":"Play Daily Five →"}</a>;
}
