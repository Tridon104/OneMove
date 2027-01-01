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
    // Chromium also fires scrollend for programmatic scrollTo on each frame.
    // Debounce writes so long lists do not synchronize storage mid-gesture.
    if(timer!==undefined)clearTimeout(timer);
    timer=window.setTimeout(flush,nativeEnd?80:180);
  };
  const flush=()=>{
    clearTimeout(timer);
    timer=undefined;
    if(saved===position)return;
    try{sessionStorage.setItem(key,String(position));saved=position;}catch{}
  };
  const sample=nativeEnd?"scrollend":"scroll";
  target.addEventListener(sample,read,{passive:true});
  const save=()=>{read();flush();};
  document.addEventListener("visibilitychange",save);
  window.addEventListener("pagehide",save);
  return ()=>{
    target.removeEventListener(sample,read);
    document.removeEventListener("visibilitychange",save);
    window.removeEventListener("pagehide",save);
    // React may have detached the previous page. Reading layout here can
    // both overwrite its saved position with zero and force a second layout.
    flush();
  };
}
