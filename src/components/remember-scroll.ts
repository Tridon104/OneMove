// Keep the hot scroll path in memory. Persist once per gesture, navigation
// or page hide. Programmatic scrolling can emit scrollend on every frame.
export function rememberScroll(key:string,element?:HTMLElement,atTop=false){
  const target=element??window;
  let position=0;
  try{position=Number(sessionStorage.getItem(key))||0;}catch{}
  // Reading scrollY just after mounting a large tab forces synchronous
  // layout. Navigation already sampled whether the old page was at rest.
  if(element)element.scrollTop=position;
  else if((!atTop || position) && window.scrollY!==position)window.scrollTo({top:position,behavior:"instant"});
  let saved=position;
  let timer:number|undefined;
  const nativeEnd="onscrollend" in target;
  const read=()=>{
    position=element?element.scrollTop:window.scrollY;
    if(nativeEnd)return;
    if(timer!==undefined)clearTimeout(timer);
    timer=window.setTimeout(flush,180);
  };
  const flush=()=>{
    clearTimeout(timer);
    timer=undefined;
    if(saved===position)return;
    try{sessionStorage.setItem(key,String(position));saved=position;}catch{}
  };
  target.addEventListener("scroll",read,{passive:true});
  if(nativeEnd)target.addEventListener("scrollend",flush,{passive:true});
  document.addEventListener("visibilitychange",flush);
  window.addEventListener("pagehide",flush);
  return ()=>{
    target.removeEventListener("scroll",read);
    if(nativeEnd)target.removeEventListener("scrollend",flush);
    document.removeEventListener("visibilitychange",flush);
    window.removeEventListener("pagehide",flush);
    flush();
  };
}
