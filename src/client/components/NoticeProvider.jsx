import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { NoticeContext } from '../utils/noticeContext';

export default function NoticeProvider({ children }) {
  const [notices, setNotices] = useState([]);
  const timers = useRef(new Set());
  const last = useRef({ message: '', time: 0 });
  const notify = useCallback((message, type = 'info') => {
    if (!message) return;
    const text = String(message);
    const now = Date.now();
    if (last.current.message === text && now - last.current.time < 1800) return;
    last.current = { message: text, time: now };
    const id = crypto.randomUUID();
    setNotices(items => [...items.slice(-2), { id, message: text, type }]);
    const timer = setTimeout(() => {
      setNotices(items => items.filter(item => item.id !== id));
      timers.current.delete(timer);
    }, type === 'error' ? 3500 : 2800);
    timers.current.add(timer);
  }, []);
  useEffect(() => { const active = timers.current; return () => active.forEach(clearTimeout); }, []);
  return <NoticeContext.Provider value={notify}>
    {children}
    <div className="nc-notice-stack no-print" aria-label="Notificaciones del sistema" aria-live="polite" aria-relevant="additions">
      {notices.map(notice => {
        const Icon = notice.type === 'error' ? AlertCircle : notice.type === 'success' ? CheckCircle2 : Info;
        return <div key={notice.id} className={`nc-notice nc-notice--${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
          <Icon aria-hidden="true" size={18} />
          <span>{notice.message}</span>
          <button type="button" aria-label="Cerrar notificación" onClick={() => setNotices(items => items.filter(item => item.id !== notice.id))}><X size={16} /></button>
        </div>;
      })}
    </div>
  </NoticeContext.Provider>;
}
