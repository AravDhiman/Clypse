import { createContext, useCallback, useContext, useRef, useState } from 'react';
import HeartIcon from '../components/HeartIcon.jsx';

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
              <HeartIcon
                className={`toast__icon toast__icon--${t.icon}`}
                filled={t.icon === 'favorite-added'}
              />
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
