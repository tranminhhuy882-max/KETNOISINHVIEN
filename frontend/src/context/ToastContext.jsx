import { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);

  const show = useCallback((text, type = 'ok') => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const toast = {
    ok: (msg) => show(msg, 'ok'),
    error: (msg) => show(msg, 'error'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="kn-toast-wrap" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`kn-toast ${t.type === 'error' ? 'error' : ''}`}>
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
