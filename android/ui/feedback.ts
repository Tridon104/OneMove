import {mobilePort} from "@/lib/mobile-ads";
import {registerGameAudio} from "@/lib/sound";

type Sample="tap"|"tab"|"lift"|"move"|"capture"|"castle"|"bad"|"hint"|"reward"|"chest";

export function installFeedback(){
  const port=mobilePort();
  if(!port)return;
  // A move and its verdict share a call stack. Never debounce separate gestures.
  let boardCue:Sample|undefined;
  let serial=0;
  const play=(sample:Sample)=>{
    if(document.hidden||document.documentElement.dataset.muted==="true")return;
    serial++;
    port.postMessage("sfx:"+sample);
  };
  registerGameAudio(kind=>{
    switch(kind){
      case "lift":case "move":case "capture":case "castle":
        boardCue=kind;
        queueMicrotask(()=>{boardCue=undefined;});
        play(kind);
        break;
      case "select":if(boardCue!=="lift")play("lift");break;
      case "good":if(!boardCue)play("reward");break;
      case "combo":case "rank":case "win":play("reward");break;
      default:play(kind);
    }
  });

  // Capture before React changes or removes the control. Navigation sounds
  // immediately. For other controls give a specific game effect first refusal.
  // Give immediate visual feedback, but commit actions only on a real click.
  // Never capture the pointer or block native panning.
  let pressed:Element|null=null;
  const release=()=>{pressed?.removeAttribute("data-press");pressed=null;};
  document.addEventListener("pointerdown",e=>{
    if(!e.isPrimary||e.pointerType!=="touch"||!(e.target instanceof Element))return;
    release();
    pressed=e.target.closest("button:enabled:not([data-square],[aria-disabled=true])");
    pressed?.setAttribute("data-press","");
  },{capture:true,passive:true});
  for(const name of ["pointerup","pointercancel","visibilitychange"])
    document.addEventListener(name,release,{capture:true,passive:true});
  window.addEventListener("blur",release);
  const pending=new WeakMap<Event,number>();
  document.addEventListener("click",event=>{
    if(!(event.target instanceof Element))return;
    const control=event.target.closest("button,summary,a[href],[role=button]");
    if(!control||control.matches(":disabled,[aria-disabled=true],[data-square]"))return;
    const tab=control.closest(".bottom-navigation,.profile-tabs,.games");
    const toggle=control.hasAttribute("data-sound-switch") ||
      (control.closest(".game-bar") && control.querySelector(".lucide-volume-2,.lucide-volume-x"));
    if(!toggle){
      if(tab)play("tab");
      else if(control.matches(".wallet button,.modal-x,.quest-link,.tournament,.home-utility,.daily .start,.age-box button"))play("tap");
      else pending.set(event,serial);
    }
    if(document.documentElement.dataset.haptics==="true"&&control.matches(
      ".bottom-navigation button,.action,.setting,.wallet button,.games button,.modal-x,.claim,.quest-link,.tournament,.home-utility"
    ))port.postMessage("tap");
  },true);
  // Dialogs are portalled outside #game. Consume a click only once,
  // even when it bubbles through both the React root and the document.
  const finish=(event:Event)=>{
    if(pending.get(event)===serial)play("tap");
    pending.delete(event);
  };
  document.getElementById("game")!.addEventListener("click",finish);
  document.addEventListener("click",finish);
}
