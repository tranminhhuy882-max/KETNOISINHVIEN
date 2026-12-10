import { Link } from 'react-router-dom';

export function LiveNotifications({ notices = [], onDismiss }) {
  if (!notices.length) return null;

  const current = notices[0];
  const isOk = current.kind === 'approved';

  return (
    <div
      className="kn-pop-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={current.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss?.(current.id);
      }}
    >
      <div className={`kn-pop-modal ${isOk ? 'is-ok' : 'is-err'}`}>
        <button
          type="button"
          className="kn-pop-close"
          aria-label="Đóng thông báo"
          onClick={() => onDismiss?.(current.id)}
        >
          ×
        </button>

        <div className="kn-pop-icon-lg" aria-hidden="true">
          {isOk ? '✓' : '!'}
        </div>

        <h2 className="kn-pop-title">{current.title}</h2>
        <p className="kn-pop-desc">{current.detail}</p>

        {notices.length > 1 && (
          <div className="kn-pop-counter">Còn {notices.length - 1} thông báo khác sau thông báo này</div>
        )}

        <div className="kn-pop-actions-center">
          <Link to={current.link || '/trips'} className="kn-btn primary" onClick={() => onDismiss?.(current.id)}>
            {current.cta || 'Xem chi tiết'}
          </Link>
          <button type="button" className="kn-btn" onClick={() => onDismiss?.(current.id)}>
            Để sau
          </button>
        </div>
      </div>
    </div>
  );
}
