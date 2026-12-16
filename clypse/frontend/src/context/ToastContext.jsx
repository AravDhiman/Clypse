import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ToastContext = createContext(null);
let idCounter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef({});

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    clearTimeout(timers.current[id]);
    delete timers.current[id];
  }, []);

  const showToast = useCallback(
    (message, type = 'default', icon = null) => {
      const id = ++idCounter;
      setToasts((prev) => [...prev, { id, message, type, icon }]);
      timers.current[id] = setTimeout(() => dismiss(id), 3200);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`toast toast--${t.type}${t.icon ? ' toast--with-icon' : ''}`}
            onClick={() => dismiss(t.id)}
          >
            {t.message}
            {t.icon && (
              <svg
                className={`toast__icon toast__icon--${t.icon}`}
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill={t.icon === 'favorite-added' ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M12 20.6s-7.6-4.7-10.2-9.1C0.2 8.4 1.3 4.9 4.6 3.9c2.1-.6 4.2.3 5.4 2.1 1.2-1.8 3.3-2.7 5.4-2.1 3.3 1 4.4 4.5 2.8 7.6C19.6 15.9 12 20.6 12 20.6z" />
              </svg>
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}
