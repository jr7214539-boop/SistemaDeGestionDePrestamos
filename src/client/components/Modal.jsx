import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export function Modal({ isOpen, onClose, title, children, maxWidth = 'max-w-2xl' }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto no-print" role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex min-h-screen items-center justify-center p-4 text-center sm:p-0">
        {/* Backdrop */}
        <div 
          className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm transition-opacity"
          onClick={onClose} 
        />

        {/* Modal Dialog */}
        <div className={`relative transform overflow-hidden rounded-3xl bg-white/95 backdrop-blur-md text-left shadow-2xl transition-all sm:my-8 w-full ${maxWidth} border border-white/80 ring-1 ring-slate-200/70 flex flex-col max-h-[90vh]`}>
          {/* Header */}
          <div className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 px-6 py-4 bg-white/90 backdrop-blur-md shrink-0">
            <div>
              <span className="block text-[10px] font-extrabold uppercase tracking-[0.18em] text-indigo-600">Nexo Crédito</span>
              <h3 className="mt-0.5 text-lg font-black tracking-tight text-slate-900">{title}</h3>
            </div>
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
          <div className="px-6 py-4 overflow-y-auto flex-1">
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
