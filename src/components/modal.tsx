import { Dialog } from "@base-ui/react/dialog";
import { ArrowLeft, X } from "lucide-react";
import type { ReactNode } from "react";

export function Modal({ title, children, onClose, closeLabel, back=false }: {
  title: string; children: ReactNode; onClose: () => void; closeLabel: string; back?:boolean;
}) {
  return (
    <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="shade" />
        <Dialog.Popup className="modal">
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Close className={`icon-btn modal-x ${back?"modal-back":""}`} aria-label={closeLabel}>{back?<ArrowLeft/>:<X />}</Dialog.Close>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
