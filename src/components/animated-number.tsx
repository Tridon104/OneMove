"use client";
import {useEffect,useRef,useState} from "react";
export function AnimatedNumber({value,still=false,compact=false,language="en"}:{value:number;still?:boolean;compact?:boolean;language?:string}) {
  const [shown,setShown]=useState(value);
  const current=useRef(value);
  useEffect(()=>{
    const from=current.current;
    const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(still||reduce||value<=from){current.current=value;setShown(value);return;}
    let id=0;
    const start=performance.now();
    const tick=(time:number)=>{
      const p=Math.min(1,(time-start)/240);
      current.current=Math.round(from+(value-from)*(1-(1-p)**3));
      setShown(current.current);
      if(p<1)id=requestAnimationFrame(tick);
    };
    id=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(id);
  },[value,still]);
  return <output aria-hidden="true">{compact&&shown>=10000?new Intl.NumberFormat(language,{notation:"compact",maximumFractionDigits:1}).format(shown):shown}</output>;
}
