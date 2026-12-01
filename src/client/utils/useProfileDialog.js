import { useEffect, useRef } from 'react';

/** Navegación por teclado y retorno de foco para los diálogos de perfil. */
export function useProfileDialog(isOpen, onClose) {
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement;
    const dialog = dialogRef.current;
    const selector = 'button:not([disabled]),input:not([disabled]):not([type="file"]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]';
    const visible = () => [...dialog.querySelectorAll(selector)].filter(element => element.offsetParent !== null);
    const frame = requestAnimationFrame(() => visible()[0]?.focus());
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = event => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); }
      if (event.key !== 'Tab') return;
      const items = visible();
      if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1)?.focus(); }
      else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0]?.focus(); }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = oldOverflow;
      window.removeEventListener('keydown', handleKey);
      if (previous?.isConnected) previous.focus(); else document.querySelector('.nc-user-trigger')?.focus();
    };
  }, [isOpen]);
  return dialogRef;
}
