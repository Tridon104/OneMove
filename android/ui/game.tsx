import {choice} from "@/lib/metrics";
import {playConsent} from "@/lib/play-acquisition";
import {BonusFace} from "./bonus";
import {ColourEditor} from "./paint";
import {AppColourEditor,type ColourEditorProps,AppBonusFace,type BonusFaceProps} from "@/components/video-rewards";
import {isLocalPlay} from "@/lib/play-app";

import {installFeedback} from "./feedback";
import {createRoot} from "react-dom/client";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/nunito";
import "@/app/globals.css";
import "@/app/play.css";
import "@/app/home.css";
import "@/app/archive.css";
import "@/app/rewards.css";
import "@/app/cup.css";
import "@/app/mobile.css";
import "@/app/friends.css";
import "@/app/dialogs.css";
import "@/app/academy.css";
import "@/app/premium.css";
import "./game.css";
import "./screens.css";
import "./finish.css";
import "./paint.css";
import "./bonus.css";
import "./recap.css";
import "./tiles.css";
import "./motion.css";
import "./first-run.css";
import "./mentor.css";
import {FirstRun} from "./first-run";
import {Illustration} from "./scenes";
import {GameArt,type AppScene} from "@/components/app-art";
import {InlineBanner} from "./inline";
import {AppBanner} from "@/components/sponsor";
import {OneMoveApp} from "@/components/one-move-app";
import {GameHome} from "./home";
import {asLanguage} from "@/lib/language";
import {loadProgress,setAppLanguageFallback} from "@/lib/progress";

// Share the public game link and the account origin. All assets use absolute paths.
const startup=new URLSearchParams(location.search);
const askAds=!isLocalPlay()&&startup.get("adChoice")==="ask";
startup.delete("adChoice");
history.replaceState(null,"","/?"+startup+location.hash);
const root=createRoot(document.getElementById("game")!);
setAppLanguageFallback(asLanguage(new URLSearchParams(location.search).get("ui")));
if(isLocalPlay()) document.documentElement.dataset.localPlay="true";
if(choice()?.enabled)playConsent(true,false);
const settings=loadProgress();
document.documentElement.dataset.still=String(settings.reducedMotion);
document.documentElement.lang=settings.language;
document.documentElement.dataset.muted=String(settings.muted);
installFeedback();
const renderEditor=(props:ColourEditorProps)=><ColourEditor {...props}/>;
const renderFace=(props:BonusFaceProps)=><BonusFace {...props}/>;
const renderArt=(scene:AppScene)=><Illustration {...scene}/>;
const renderBanner=(slot:string,paused:boolean)=><InlineBanner key={slot} slot={slot} paused={paused}/>;
root.render(
  <GameArt.Provider value={renderArt}>
    <AppBanner.Provider value={renderBanner}>
      <AppColourEditor.Provider value={renderEditor}>
        <AppBonusFace.Provider value={renderFace}><FirstRun progress={settings} askAds={askAds}><OneMoveApp appHome={GameHome}/></FirstRun></AppBonusFace.Provider>
      </AppColourEditor.Provider>
    </AppBanner.Provider>
  </GameArt.Provider>
);

// A gesture starts only on a sheet's handle. Chess moves, lists and form
// controls retain their own scrolling and pointer capture.
document.addEventListener("pointerdown",e=>{
  if(!e.isPrimary||!(e.target instanceof Element)||e.target.closest("button"))return;
  const heading=e.target.closest<HTMLElement>(".modal-heading");
  const sheet=heading?.closest<HTMLElement>(".modal");
  if(!heading||!sheet||sheet.querySelector(".study,.archive-tile,.archive-detail,.academy"))return;
  heading.setPointerCapture(e.pointerId);
  const threshold=Math.min(96,sheet.offsetHeight*.24);
  let dy=0,frame=0;
  const move=(event:PointerEvent)=>{
    if(e.pointerId!==event.pointerId)return;
    dy=Math.max(0,event.clientY-e.clientY);
    if(!frame)frame=requestAnimationFrame(()=>{
      frame=0;
      sheet.style.translate="0 "+dy+"px";
    });
  };
  const end=(event:PointerEvent)=>{
    if(e.pointerId!==event.pointerId)return;
    heading.removeEventListener("pointermove",move);
    heading.removeEventListener("pointerup",end);
    heading.removeEventListener("lostpointercapture",end);
    cancelAnimationFrame(frame);
    if(event.type==="pointerup"&&dy>threshold){
      sheet.style.translate="0 "+dy+"px";
      heading.querySelector<HTMLButtonElement>(".modal-x")?.click();
    }else{
      sheet.style.translate="";
      if(dy && document.documentElement.dataset.still!=="true"&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
        const settle=sheet.animate([{translate:"0 "+dy+"px"},{translate:"0 0"}],{duration:160,easing:"ease-out"});
        settle.onfinish=()=>sheet.dispatchEvent(new Event("animationend"));
      }
    }
  };
  heading.addEventListener("pointermove",move);
  heading.addEventListener("pointerup",end);
  heading.addEventListener("lostpointercapture",end);
});

// Decode common local textures one at a time after the first frame. Do not
// block startup, active gestures or load any remote images.
if("requestIdleCallback" in window){
  const textures=["pieces","prize","locked","medals"];
  const warm=()=>{
    if(!textures.length||document.hidden)return;
    const image=new Image();
    // history.replaceState moves the document to /, but packaged assets
    // are served only from /_game/. Never fall through to a network path.
    image.decoding="async";
    image.src="/_game/"+textures.shift()+".webp";
    image.decode().catch(()=>{}).then(()=>requestIdleCallback(warm));
  };
  requestAnimationFrame(()=>requestIdleCallback(warm));
}
