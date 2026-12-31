import {rememberScroll} from "./remember-scroll";
import {AppArt,GameArt} from "./app-art";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowLeft, X } from "lucide-react";
import {useContext,useLayoutEffect,useRef,type ReactNode} from "react";

export function Modal({ art,title, children, onClose, closeLabel, back=false, scrollKey }: {
  art?:string; title: string; children: ReactNode; onClose: () => void; closeLabel: string; back?:boolean; scrollKey?:string;
}) {
  const popup=useRef<HTMLDivElement>(null);
  const inGame=useContext(GameArt);
  function dismiss(){
    const el=popup.current;
    if(!inGame||!el||!el.style.translate||!el.animate||el.querySelector(".study")||
        document.documentElement.dataset.still==="true"||matchMedia("(prefers-reduced-motion: reduce)").matches){
      onClose();
      return;
    }
    if(el.dataset.leaving)return;
    el.dataset.leaving="true";
    const dragged=!!el.style.translate;
    const exit=el.animate([{translate:el.style.translate||"0 0",opacity:1},
      {translate:dragged?"0 100%":"0 20px",opacity:0}],
      {duration:dragged?155:105,easing:"ease-out",fill:"forwards"});
    exit.onfinish=()=>{
      if(el.isConnected){
        el.style.translate="";
        delete el.dataset.leaving;
        exit.cancel();
        onClose();
      }
    };
  }
  useLayoutEffect(()=>{
    const el=popup.current;
    if(!el||!scrollKey)return;
    return rememberScroll("one-move-scroll:"+scrollKey,el);
  },[scrollKey]);
  return (
    <Dialog.Root open onOpenChange={open => { if (!open) dismiss(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="shade" />
        <Dialog.Popup ref={popup} initialFocus={popup} className="modal">
          <div className="modal-heading">
            {art&&<AppArt kind={art}/>}
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className={`icon-btn modal-x ${back?"modal-back":""}`} aria-label={closeLabel} title={closeLabel}>{back?<ArrowLeft/>:<X />}</Dialog.Close>
          </div>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
