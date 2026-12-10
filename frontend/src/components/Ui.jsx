export function Badge({ children, variant = '' }) {
  return <span className={`kn-badge ${variant}`.trim()}>{children}</span>;
}

export function Loading({ text = 'Đang tải dữ liệu...' }) {
  return <div className="kn-empty">{text}</div>;
}

export function ErrorBox({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="kn-alert-error" role="alert">
      <strong>Có lỗi:</strong> {message}
      {onRetry && (
        <button type="button" className="kn-btn sm" style={{ marginLeft: 10 }} onClick={onRetry}>
          Thử lại
        </button>
      )}
    </div>
  );
}
