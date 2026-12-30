import {mobilePort} from "@/lib/mobile-ads";
import {registerGameAudio} from "@/lib/sound";

type Sample="tap"|"tab"|"lift"|"move"|"capture"|"castle"|"bad"|"hint"|"reward"|"chest";

export function installFeedback(){
  const bridge=mobilePort();
  if(!bridge)return;
  const port=bridge;
  let previous="",last=-Infinity;
  function play(sample:Sample){
    if(document.hidden||document.documentElement.dataset.muted==="true")return;
    const now=performance.now();
    // Board press and the game's select action can describe the same input.
    if(previous===sample&&now-last<45)return;
    previous=sample;
    last=now;
    port.postMessage("sfx:"+sample);
  }
  registerGameAudio(kind=>{
    switch(kind){
      case "select":play("lift");break;
      case "good":
        // Let the wood impact stand on its own. Claims have no board move.
        if(performance.now()-last>150||!["move","capture","castle"].includes(previous))play("reward");
        break;
      case "combo":case "rank":case "win":play("reward");break;
      default:play(kind);
    }
  });
  document.addEventListener("click",event=>{
    if(!(event.target instanceof Element))return;
    const control=event.target.closest("button,summary");
    if(!control||control.matches(":disabled,[data-square]"))return;
    if(document.documentElement.dataset.haptics==="true"&&control.matches(
      ".bottom-navigation button,.action,.setting,.wallet button,.games button,.modal-x,.claim,.quest-link,.tournament,.home-utility"
    ))port.postMessage("tap");
    // Run after the React handler, so that a chest, reward or mute takes priority.
    if(control.matches("[data-sound-switch],.game-bar button:has(.lucide-volume-2,.lucide-volume-x)") ||
       performance.now()-last<65)return;
    play(control.closest(".bottom-navigation,.profile-tabs,.games")?"tab":"tap");
  });
}
