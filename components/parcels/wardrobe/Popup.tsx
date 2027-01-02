"use client";

import { useLayoutEffect, useRef } from "react";

type PopupProps = {
  // what is open; a change moves the focus back to the top
  label: string;
  // Esc, and a click outside if allowed
  onClose: () => void;
  closesOnOutsideClick: boolean;
  children: React.ReactNode;
};

// Open for as long as it is rendered. The browser's own <dialog>: showModal()
// keeps the keyboard inside, makes the page behind it inert, and puts it above
// everything without a z-index.
export const Popup = ({
  label,
  onClose,
  closesOnOutsideClick,
  children,
}: PopupProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // A layout effect, so close() still runs while the dialog is on the page:
  // that is what gives the focus back to the row that opened it
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  // Not the first button or field: on a phone a focused field opens the
  // keyboard over the form
  useLayoutEffect(() => {
    contentRef.current?.focus();
    dialogRef.current?.scrollTo?.(0, 0);
  }, [label]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      // the browser's word for Esc. Prevented, so only our state closes it
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // the content covers the whole dialog, so a click that lands on the
      // dialog itself was outside. Not mousedown: closing that early would let
      // the click go through to the row underneath
      onClick={(e) => {
        if (closesOnOutsideClick && e.target === e.currentTarget) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto overscroll-contain border border-[var(--divider)] bg-[var(--bg-base)] text-[var(--text-primary)] [scrollbar-color:var(--divider)_transparent] [scrollbar-width:thin] backdrop:bg-[var(--bg-base)]/80"
    >
      <div ref={contentRef} tabIndex={-1} className="outline-none">
        {children}
      </div>
    </dialog>
  );
};
