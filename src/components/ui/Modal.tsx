"use client";

import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";

interface ModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

export default function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  className = "",
}: ModalProps) {
  const [isMounted, setIsMounted] = useState(false);
  const dialogRef = useRef<HTMLElement>(null);
  const closeRef = useRef(onClose);
  const titleId = useId();
  const subtitleId = useId();

  const handleClose = () => {
    setIsMounted(true);
    onClose();
  };

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const previousActiveElement =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousBodyOverflow = document.body.style.overflow;
    const focusFrame = window.requestAnimationFrame(() => {
      setIsMounted(true);
      const dialog = dialogRef.current;
      const firstFocusable = dialog?.querySelector<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      (firstFocusable ?? dialog)?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMounted(true);
        closeRef.current();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousBodyOverflow;
      previousActiveElement?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (open || !isMounted) return;

    const closeTimer = window.setTimeout(() => setIsMounted(false), 180);
    return () => window.clearTimeout(closeTimer);
  }, [isMounted, open]);

  if (!open && !isMounted) return null;

  const handleDialogKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Tab") return;

    const dialog = dialogRef.current;
    if (!dialog) return;

    const focusableElements = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.getAttribute("aria-hidden") !== "true");
    const firstFocusable = focusableElements[0];
    const lastFocusable = focusableElements[focusableElements.length - 1];

    if (!firstFocusable || !lastFocusable) {
      event.preventDefault();
      dialog.focus();
    } else if (
      event.shiftKey &&
      (document.activeElement === firstFocusable || document.activeElement === dialog)
    ) {
      event.preventDefault();
      lastFocusable.focus();
    } else if (
      !event.shiftKey &&
      (document.activeElement === lastFocusable || document.activeElement === dialog)
    ) {
      event.preventDefault();
      firstFocusable.focus();
    }
  };

  return (
    <div
      data-state={open ? "open" : "closed"}
      aria-hidden={!open}
      className="kk-modal-backdrop fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-sm md:items-center md:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? subtitleId : undefined}
        aria-hidden={!open}
        tabIndex={-1}
        inert={!open}
        onKeyDown={handleDialogKeyDown}
        data-state={open ? "open" : "closed"}
        className={`kk-modal-panel max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-[#E2E8F0] bg-white text-[#0F172A] shadow-[var(--shadow-overlay)] md:rounded-2xl ${className}`}
      >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#E2E8F0] bg-white px-5 py-4 sm:px-6">
          <div>
            {subtitle && (
              <p id={subtitleId} className="text-xs font-semibold uppercase tracking-wider text-[#047857]">
                {subtitle}
              </p>
            )}
            <h2 id={titleId} className="mt-0.5 text-lg font-bold text-[#0F172A] sm:text-xl">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup dialog"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#64748B] transition-[color,background-color,border-color,box-shadow,transform] duration-200 hover:bg-slate-50 hover:text-[#0F172A] focus-visible:ring-2 focus-visible:ring-emerald-700/20"
          >
            <X size={20} />
          </button>
        </header>
        <div className="p-5 sm:p-6">{children}</div>
      </section>
    </div>
  );
}
