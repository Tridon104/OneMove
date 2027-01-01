import {useLayoutEffect,useRef,useState} from "react";
import {mobilePort} from "@/lib/mobile-ads";

// The SDK owns the ad and handles all taps. Reserve space only after a fill.
export function InlineBanner({slot,paused}:{slot:string;paused:boolean}){
  const node=useRef<HTMLDivElement>(null);
  const [filled,setFilled]=useState(false);
  useLayoutEffect(()=>{
    function availability(event:Event){
      setFilled((event as CustomEvent<string>).detail===slot);
    }
    window.addEventListener("game-ad",availability);
    return ()=>window.removeEventListener("game-ad",availability);
  },[slot]);

  useLayoutEffect(()=>{
    const port=mobilePort(),el=node.current;
    if(!port||!el||!filled||paused)return;
    const modal=el.closest<HTMLElement>(".modal");
    const nav=modal?null:document.querySelector<HTMLElement>(".bottom-navigation");
    const heading=modal?.querySelector<HTMLElement>(".modal-heading");
    let last="",frame=0;
    const send=(value:string)=>{
      if(last===value)return;
      last=value;
      port.postMessage("position:"+slot+":"+value);
    };
    // Document scroll is handled by WebView.onScrollChanged in native pixels.
    // Only independent sheet scrollers need a new Y coordinate as they move.
    const place=()=>{
      frame=0;
      const moving=modal && (modal.dataset.leaving || modal.style.translate ||
        modal.getAnimations().some(a=>a.playState==="running"));
      if(settling || moving || innerWidth<320 || document.hidden || (window.visualViewport?.scale??1)!==1 ||
          (!modal && document.querySelector(".modal"))){
        send("hide");
        return;
      }
      const rect=el.getBoundingClientRect();
      const cx=innerWidth/2,cy=rect.top+rect.height/2;
      const bottom=Math.min(innerHeight,nav?.getBoundingClientRect().top??innerHeight);
      const top=heading?.getBoundingClientRect().bottom??0;
      const clear=rect.height>=50 && cy>=top+26 && cy+26<=bottom && Math.abs(rect.left+rect.width/2-cx)<3 &&
        el.contains(document.elementFromPoint(cx-159,cy-25)) && el.contains(document.elementFromPoint(cx+159,cy+25));
      send(clear?[Math.round(cy+(modal?0:scrollY)),innerWidth,Math.floor(bottom),modal?1:0].join(","):"hide");
    };
    const update=()=>{if(!frame)frame=requestAnimationFrame(place);};
    const observer=new ResizeObserver(update);
    for(let parent:HTMLElement|null=el;parent;parent=parent.parentElement)observer.observe(parent);
    if(nav)observer.observe(nav);
    let edges:IntersectionObserver|undefined;
    const reset=()=>{
      last="";
      if(!modal){
        edges?.disconnect();
        edges=new IntersectionObserver(update,{
          rootMargin:"0px 0px -"+(nav?.offsetHeight??0)+"px 0px",threshold:[0,.98,1]
        });
        edges.observe(el);
      }
      update();
    };
    // A native overlay cannot follow a compositor-scrolled sheet exactly.
    // Hide it throughout a fling, position it once when the sheet settles.
    let settling=0;
    const scrolling=()=>{
      if(!settling)send("hide");
      clearTimeout(settling);
      settling=window.setTimeout(()=>{settling=0;update();},100);
    };
    const layers=new MutationObserver(update);
    layers.observe(document.body,{childList:true});
    if(modal){
      layers.observe(modal,{attributes:true,attributeFilter:["data-leaving","style"]});
      modal.addEventListener("scroll",scrolling,{passive:true});
      modal.addEventListener("animationend",update);
      modal.addEventListener("animationcancel",update);
    }
    document.addEventListener("visibilitychange",update);
    document.addEventListener("toggle",update,true);
    window.addEventListener("resize",reset);
    window.visualViewport?.addEventListener("resize",reset);
    reset();
    return ()=>{
      modal?.removeEventListener("scroll",scrolling);
      modal?.removeEventListener("animationend",update);
      modal?.removeEventListener("animationcancel",update);
      document.removeEventListener("visibilitychange",update);
      document.removeEventListener("toggle",update,true);
      window.removeEventListener("resize",reset);
      window.visualViewport?.removeEventListener("resize",reset);
      edges?.disconnect();
      clearTimeout(settling);
      layers.disconnect();
      observer.disconnect();
      cancelAnimationFrame(frame);
      send("hide");
    };
  },[slot,filled,paused]);
  // Keep the underlying page at the same scroll offset when a sheet opens.
  if(paused&&filled)return <div className="game-ad-rest" aria-hidden="true"/>;
  return filled?<div className="game-ad-space" data-slot={slot} aria-hidden="true"><div ref={node}/></div>:null;
}
