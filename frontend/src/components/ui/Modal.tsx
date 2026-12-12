"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CloseIcon } from "@/components/icons";

interface ModalProps {
  title?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
  /** Fills the screen at every size, for photo tours. */
  full?: boolean;
}

/**
 * Built on <dialog>, so the browser handles focus trapping, Esc, the backdrop
 * and returning focus. Mount it to open it. On phones it becomes a bottom sheet.
 */
export function Modal({ title, onClose, children, footer, width = "max-w-[568px]", full = false }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      dialog?.close();
    };
  }, []);

  const shape = full
    ? "m-0 h-dvh max-h-none w-screen max-w-none"
    : `mx-auto mt-auto mb-0 max-h-[92dvh] w-full rounded-t-3xl sm:my-auto sm:rounded-3xl ${width}`;

  return (
    <dialog
      ref={ref}
      aria-label={title ?? "Dialog"}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === ref.current) onClose(); // the backdrop
      }}
      className={`animate-rise bg-surface text-ink backdrop:animate-fade backdrop:bg-black/50 open:flex ${shape} flex-col overflow-hidden p-0 shadow-pop`}
    >
      <header className="relative flex min-h-16 shrink-0 items-center justify-center border-b border-hair px-14 text-center font-semibold">
        <button type="button" aria-label="Close" onClick={onClose} className="absolute left-4 grid size-8 place-items-center rounded-full hover:bg-soft">
          <CloseIcon width={18} height={18} />
        </button>
        {title}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-6">{children}</div>
      {footer && <footer className="flex shrink-0 items-center justify-between gap-4 border-t border-hair px-6 py-4">{footer}</footer>}
    </dialog>
  );
}

interface ConfirmProps {
  title: string;
  children: ReactNode;
  confirm: ReactNode;
  onClose: () => void;
}

/** A dialog with a "Keep it" way out and one decisive action. */
export function ConfirmModal({ title, children, confirm, onClose }: ConfirmProps) {
  return (
    <Modal
      title={title}
      onClose={onClose}
      width="max-w-[480px]"
      footer={<><button type="button" onClick={onClose} className="font-semibold underline">Go back</button>{confirm}</>}
    >
      {children}
    </Modal>
  );
}
