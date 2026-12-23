import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

export function Modal({ title, children, onClose, closeLabel }: {
  title: string; children: ReactNode; onClose: () => void; closeLabel: string;
}) {
  return (
    <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="shade" />
        <Dialog.Popup className="modal">
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Close className="icon-btn modal-x" aria-label={closeLabel}><X /></Dialog.Close>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
