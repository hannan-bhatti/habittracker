import type React from 'react';
import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { pushBackHandler } from '../../utils/backStack';

interface SheetProps {
  title: React.ReactNode;
  /** Small line above the title. */
  eyebrow?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  /** Sticky footer, e.g. a Save button. */
  footer?: React.ReactNode;
  /** 'auto' hugs content; 'full' fills most of the screen (forms, settings). */
  size?: 'auto' | 'full';
  /** Extra controls to the left of the close button. */
  actions?: React.ReactNode;
}

/**
 * The one bottom sheet used across the app: backdrop, safe-area padding,
 * Escape / Android back to close, focus moved inside on open and restored on close.
 */
export const Sheet: React.FC<SheetProps> = ({ title, eyebrow, onClose, children, footer, size = 'auto', actions }) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    const removeBack = pushBackHandler(() => closeRef.current());
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      removeBack();
      document.body.style.overflow = prevOverflow;
      previous?.focus?.();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/40 dark:bg-black/60 animate-fade-up"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full sm:max-w-lg flex flex-col bg-slate-50 dark:bg-slate-900 rounded-t-[28px] sm:rounded-[28px] border border-slate-200 dark:border-slate-800 outline-none animate-sheet-up ${
          size === 'full' ? 'h-[92dvh] sm:h-[85dvh]' : 'max-h-[88dvh]'
        }`}
      >
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>
        <header className="flex items-start justify-between gap-3 px-5 pt-3 pb-3">
          <div className="min-w-0">
            {eyebrow && <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{eyebrow}</p>}
            <h2 id={titleId} className="font-serif text-[22px] leading-tight font-semibold text-slate-900 dark:text-slate-50">
              {title}
            </h2>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {actions}
            <button
              type="button"
              onClick={onClose}
              className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto modal-scroll-area px-5 pb-5">{children}</div>
        {footer && (
          <div className="px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] border-t border-slate-200 dark:border-slate-800">
            {footer}
          </div>
        )}
        {!footer && <div className="pb-[env(safe-area-inset-bottom)]" />}
      </div>
    </div>
  );
};
