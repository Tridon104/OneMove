import { Dialog } from "@base-ui/react/dialog";
import { ArrowLeft, X } from "lucide-react";
import {useLayoutEffect,useRef,type ReactNode} from "react";

export function Modal({ title, children, onClose, closeLabel, back=false, scrollKey }: {
  title: string; children: ReactNode; onClose: () => void; closeLabel: string; back?:boolean; scrollKey?:string;
}) {
  const popup=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const el=popup.current;
    if(!el||!scrollKey)return;
    const key="one-move-scroll:"+scrollKey;
    try{el.scrollTop=Number(sessionStorage.getItem(key)||0);}catch{}
    const save=()=>{try{sessionStorage.setItem(key,String(el.scrollTop));}catch{}};
    el.addEventListener("scroll",save,{passive:true});
    return()=>el.removeEventListener("scroll",save);
  },[scrollKey]);
  return (
    <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="shade" />
        <Dialog.Popup ref={popup} initialFocus={popup} className="modal">
          <div className="modal-heading">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className={`icon-btn modal-x ${back?"modal-back":""}`} aria-label={closeLabel} title={closeLabel}>{back?<ArrowLeft/>:<X />}</Dialog.Close>
          </div>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
