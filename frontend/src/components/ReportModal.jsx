import { useState } from 'react';
import { REPORT_REASONS } from '../constants/index.js';
import { reportService } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Modal } from './Modal.jsx';

export function ReportModal({ open, onClose, targetUserId, postId, tripId, targetLabel }) {
  const toast = useToast();
  const [reason, setReason] = useState('no_show');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await reportService.create({ reason, details, targetUserId, postId, tripId });
      toast.ok('Đã gửi báo cáo vi phạm cho quản trị viên');
      setDetails('');
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} title="Báo cáo vi phạm" onClose={onClose}>
      {targetLabel && <p className="kn-muted" style={{ marginBottom: 12 }}>Đối tượng: {targetLabel}</p>}
      <form onSubmit={handleSubmit} className="kn-list">
        <label className="kn-field">
          Lý do báo cáo *
          <select value={reason} onChange={(e) => setReason(e.target.value)} required>
            {Object.entries(REPORT_REASONS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="kn-field">
          Mô tả chi tiết
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            maxLength={1000}
            placeholder="Nêu rõ sự việc để quản trị viên xem xét..."
          />
        </label>
        <div className="kn-actions end">
          <button type="button" className="kn-btn" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" className="kn-btn primary" disabled={submitting}>
            {submitting ? 'Đang gửi...' : 'Gửi báo cáo'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
