import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export function Modal({ isOpen, onClose, title, children, maxWidth = 'max-w-2xl', printable = false }) {
  const surfaceRef = useRef(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const previousActive = document.activeElement;
    const surface = surfaceRef.current;
    const focusableSelector = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';
    const initialFocus = surface?.querySelector('.nc-modal-content input, .nc-modal-content select, .nc-modal-content textarea')
      || surface?.querySelector(focusableSelector)
      || surface;
    requestAnimationFrame(() => initialFocus?.focus());

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && surface) {
        const focusable = [...surface.querySelectorAll(focusableSelector)]
          .filter((element) => element.offsetParent !== null);
        if (focusable.length === 0) {
          e.preventDefault();
          surface.focus();
        } else if (e.shiftKey && document.activeElement === focusable[0]) {
          e.preventDefault();
          focusable.at(-1).focus();
        } else if (!e.shiftKey && document.activeElement === focusable.at(-1)) {
          e.preventDefault();
          focusable[0].focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousActive?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div className={`nc-modal-root fixed inset-0 z-50 overflow-y-auto ${printable ? 'nc-print-modal-root' : 'no-print'}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="flex min-h-screen items-center justify-center p-4 text-center sm:p-0">
        {/* Backdrop */}
        <div 
          className="nc-modal-backdrop fixed inset-0 bg-slate-950/55 backdrop-blur-sm transition-opacity"
          onClick={onClose} 
          aria-hidden="true"
        />

        {/* Modal Dialog */}
        <div ref={surfaceRef} tabIndex={-1} className={`nc-modal-surface relative transform overflow-hidden rounded-2xl bg-[#fffdf9] text-left shadow-xl transition-all sm:my-8 w-full ${maxWidth} border border-slate-200 flex flex-col max-h-[90vh]`}>
          {/* Header */}
          <div className="nc-modal-header sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 px-6 py-4 bg-[#fffdf9] shrink-0">
            <h3 id={titleId} className="text-lg font-bold tracking-tight text-slate-900">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-all duration-200 cursor-pointer active:scale-95"
              aria-label="Cerrar modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="nc-modal-content px-6 py-4 overflow-y-auto flex-1">
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
