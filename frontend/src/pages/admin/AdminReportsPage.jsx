import { useState } from 'react';
import { REPORT_ACTIONS, REPORT_REASONS, REPORT_STATUS } from '../../constants/index.js';
import { adminService } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime } from '../../utils/format.js';
import { Badge, ErrorBox, Loading } from '../../components/Ui.jsx';
import { Modal } from '../../components/Modal.jsx';

export function AdminReportsPage() {
  const [tab, setTab] = useState('pending');
  const [busyId, setBusyId] = useState(null);
  const [resolveModal, setResolveModal] = useState(null); // { report, action }
  const [resolveNote, setResolveNote] = useState('');
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => adminService.reports(tab), [tab]);
  const reports = data?.reports || [];

  const openResolveModal = (r, action) => {
    setResolveModal({ report: r, action });
    setResolveNote('');
  };

  const confirmResolve = async (e) => {
    e.preventDefault();
    if (!resolveModal) return;
    const { report: r, action } = resolveModal;
    setBusyId(r._id);
    try {
      await adminService.resolveReport(r._id, action, resolveNote.trim());
      toast.ok('Đã cập nhật xử lý báo cáo');
      setResolveModal(null);
      setResolveNote('');
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="kn-page-title">
        <h1>Xử lý báo cáo vi phạm</h1>
        <p>Xem chi tiết báo cáo từ sinh viên và chọn biện pháp xử lý phù hợp.</p>
      </div>

      <div className="kn-tabs">
        {[
          ['pending', 'Chờ xử lý'],
          ['resolved', 'Đã xử lý'],
          ['dismissed', 'Đã bỏ qua'],
        ].map(([k, label]) => (
          <button key={k} type="button" className={`kn-tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>

      <ErrorBox message={error} onRetry={reload} />

      {loading ? (
        <Loading />
      ) : reports.length === 0 ? (
        <div className="kn-empty">Không có báo cáo nào trong mục này.</div>
      ) : (
        <div className="kn-list">
          {reports.map((r) => (
            <article key={r._id} className="kn-card">
              <div className="kn-card-head">
                <div>
                  <Badge variant="danger">{REPORT_REASONS[r.reason] || r.reason}</Badge>{' '}
                  <Badge variant={r.status === 'pending' ? 'pending' : 'neutral'}>{REPORT_STATUS[r.status]}</Badge>
                  <p style={{ marginTop: 8 }}>
                    <strong>Người báo cáo:</strong> {r.reporter?.name} ({r.reporter?.email})
                    <br />
                    <strong>Đối tượng bị báo cáo:</strong> {r.targetUser?.name} ({r.targetUser?.email})
                    {r.targetPost && (
                      <>
                        <br />
                        <strong>Tin liên quan:</strong> {r.targetPost.from} → {r.targetPost.to}
                      </>
                    )}
                  </p>
                </div>
                <span className="kn-muted">{formatDateTime(r.createdAt)}</span>
              </div>

              {r.details && <p style={{ marginTop: 10 }}>Chi tiết: “{r.details}”</p>}

              {r.status === 'pending' ? (
                <div className="kn-actions">
                  <button
                    type="button"
                    className="kn-btn sm"
                    disabled={busyId === r._id}
                    onClick={() => openResolveModal(r, 'dismiss')}
                  >
                    Bỏ qua
                  </button>
                  <button
                    type="button"
                    className="kn-btn sm"
                    disabled={busyId === r._id}
                    onClick={() => openResolveModal(r, 'warn')}
                  >
                    Nhắc nhở
                  </button>
                  {r.targetPost && (
                    <button
                      type="button"
                      className="kn-btn danger sm"
                      disabled={busyId === r._id}
                      onClick={() => openResolveModal(r, 'remove_post')}
                    >
                      Gỡ tin vi phạm
                    </button>
                  )}
                  <button
                    type="button"
                    className="kn-btn danger sm"
                    disabled={busyId === r._id}
                    onClick={() => openResolveModal(r, 'lock_user')}
                  >
                    Khóa tài khoản
                  </button>
                </div>
              ) : (
                <p className="kn-muted" style={{ marginTop: 10 }}>
                  Xử lý bởi {r.handledBy?.name || 'Admin'} · Hành động: {REPORT_ACTIONS[r.action] || r.action}
                  {r.adminNote && ` · Ghi chú: ${r.adminNote}`}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
      <Modal
        open={Boolean(resolveModal)}
        title={`Xử lý báo cáo: ${REPORT_ACTIONS[resolveModal?.action] || ''}`}
        onClose={() => setResolveModal(null)}
      >
        <form onSubmit={confirmResolve} className="kn-list">
          <p className="kn-muted">
            Đối tượng bị báo cáo: <strong>{resolveModal?.report?.targetUser?.name}</strong> (
            {resolveModal?.report?.targetUser?.email})
          </p>
          <label className="kn-field">
            Ghi chú xử lý (tùy chọn)
            <textarea
              rows={3}
              maxLength={300}
              value={resolveNote}
              onChange={(e) => setResolveNote(e.target.value)}
              placeholder="Nhập ghi chú xử lý của quản trị viên..."
            />
          </label>
          <div className="kn-actions end">
            <button type="button" className="kn-btn" onClick={() => setResolveModal(null)}>
              Hủy
            </button>
            <button
              type="submit"
              className={`kn-btn ${['remove_post', 'lock_user'].includes(resolveModal?.action) ? 'danger' : 'primary'}`}
              disabled={busyId === resolveModal?.report?._id}
            >
              Xác nhận xử lý
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
