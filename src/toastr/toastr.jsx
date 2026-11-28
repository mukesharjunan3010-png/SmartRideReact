
import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const showToast = useCallback((title, message) => {
    setToast({ title, message });

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      setToast(null);
      timerRef.current = null;
    }, 3500);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <Toastr toast={toast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error('useToast must be used inside ToastProvider');
  }

  return context;
}

export default function Toastr({ toast }) {
  if (!toast) return null;

  return (
    <div style={{
      position: 'fixed',
      top: '1.5rem',
      right: '1.5rem',
      background: '#ffffff',
      border: '1px solid var(--border)',
      borderRadius: '12px',
      padding: '0.85rem 1.25rem',
      boxShadow: 'var(--shadow-lg)',
      zIndex: 1000,
      display: 'flex',
      gap: '0.75rem',
      alignItems: 'center',
    }}>
      <span style={{ fontSize: '1.3rem' }}>🔔</span>
      <div>
        <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>
          {toast.title}
        </div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          {toast.message}
        </div>
      </div>
    </div>
  );
}
