import { useEffect } from 'react';

export function Modal({ open, title, onClose, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="kn-modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="kn-modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="kn-card-head" style={{ marginBottom: 12 }}>
          <h2>{title}</h2>
          <button type="button" className="kn-btn ghost sm" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
