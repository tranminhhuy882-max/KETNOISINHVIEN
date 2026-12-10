import { useEffect, useState } from 'react';
import { POST_STATUS, POST_TYPES } from '../../constants/index.js';
import { adminService } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate, formatMoney } from '../../utils/format.js';
import { Badge, ErrorBox, Loading } from '../../components/Ui.jsx';
import { Modal } from '../../components/Modal.jsx';

const AI_RISK_META = {
  low: { label: 'Rủi ro thấp', bg: '#e8f5ee', border: '#a7dbc0', color: '#14624a' },
  medium: { label: 'Rủi ro trung bình', bg: '#fef7e6', border: '#f3d189', color: '#8a5300' },
  high: { label: 'Rủi ro cao', bg: '#fdecec', border: '#f1b0b0', color: '#9b1c1c' },
};

const AI_REC_LABEL = {
  approve: 'Gợi ý: Nên duyệt',
  review: 'Gợi ý: Cần xem kỹ',
  reject: 'Gợi ý: Nên từ chối',
};

export function AdminPostsPage() {
  const [tab, setTab] = useState('pending');
  const [busyId, setBusyId] = useState(null);
  const [aiCheckingId, setAiCheckingId] = useState(null);
  const [aiResults, setAiResults] = useState({});
  const [reasonModal, setReasonModal] = useState(null); // { mode: 'reject' | 'remove', post }
  const [reasonText, setReasonText] = useState('');
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => adminService.posts(tab), [tab]);
  const posts = data?.posts || [];

  useEffect(() => {
    const onReload = () => reload();
    window.addEventListener('knsv:admin-posts-reload', onReload);
    return () => window.removeEventListener('knsv:admin-posts-reload', onReload);
  }, [reload]);

  const checkWithAi = async (id) => {
    setAiCheckingId(id);
    try {
      const res = await adminService.checkPostWithAi(id);
      setAiResults((prev) => ({ ...prev, [id]: res.analysis }));
      toast.ok('AI đã hoàn tất phân tích tin đăng');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setAiCheckingId(null);
    }
  };

  const moderate = async (post, decision) => {
    if (decision === 'rejected') {
      setReasonModal({ mode: 'reject', post });
      setReasonText('Nội dung chưa đầy đủ hoặc chưa phù hợp');
      return;
    }
    setBusyId(post._id);
    try {
      await adminService.moderatePost(post._id, decision, '');
      toast.ok('Đã duyệt tin');
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const openRemoveModal = (post) => {
    setReasonModal({ mode: 'remove', post });
    setReasonText('Vi phạm quy định cộng đồng');
  };

  const submitReasonAction = async (e) => {
    e.preventDefault();
    if (!reasonModal) return;
    const { mode, post } = reasonModal;
    const note = reasonText.trim();
    if (!note) {
      toast.error('Vui lòng nhập lý do để thông báo cho sinh viên');
      return;
    }
    setBusyId(post._id);
    try {
      if (mode === 'reject') {
        await adminService.moderatePost(post._id, 'rejected', note);
        toast.ok('Đã từ chối tin và gửi thông báo cho sinh viên');
      } else {
        await adminService.removePost(post._id, note);
        toast.ok('Đã gỡ tin đăng và gửi thông báo cho sinh viên');
      }
      setReasonModal(null);
      setReasonText('');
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
        <h1>Kiểm duyệt tin đăng</h1>
        <p>Duyệt, từ chối hoặc gỡ các tin có xe và nhu cầu đi chung.</p>
      </div>

      <div className="kn-tabs">
        {[
          ['pending', 'Chờ duyệt'],
          ['approved', 'Đã duyệt'],
          ['rejected', 'Đã từ chối'],
        ].map(([k, label]) => (
          <button key={k} type="button" className={`kn-tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>

      <ErrorBox message={error} onRetry={reload} />

      {loading ? (
        <Loading />
      ) : posts.length === 0 ? (
        <div className="kn-empty">Không có tin nào trong mục này.</div>
      ) : (
        <div className="kn-table-wrap">
          <table className="kn-table">
            <thead>
              <tr>
                <th>Tuyến đường</th>
                <th>Loại</th>
                <th>Người đăng</th>
                <th>Thời gian / Chi phí</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((p) => {
                const ai = aiResults[p._id];
                const risk = ai ? AI_RISK_META[ai.riskLevel] || AI_RISK_META.medium : null;
                return (
                  <tr key={p._id}>
                    <td>
                      <strong>
                        {p.from} → {p.to}
                      </strong>
                      {p.note && <div className="kn-muted">{p.note}</div>}
                      {p.image && (
                        <div style={{ marginTop: 4 }}>
                          <a href={p.image} target="_blank" rel="noreferrer">
                            Xem ảnh đính kèm
                          </a>
                        </div>
                      )}
                      {ai && (
                        <div
                          style={{
                            marginTop: 8,
                            padding: '8px 10px',
                            borderRadius: 8,
                            background: risk.bg,
                            border: `1px solid ${risk.border}`,
                            color: risk.color,
                            fontSize: 12.5,
                            lineHeight: 1.45,
                          }}
                        >
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontWeight: 600 }}>
                            <span>{risk.label}</span>
                            <span>·</span>
                            <span>{AI_REC_LABEL[ai.recommendation] || 'Gợi ý: Cần xem kỹ'}</span>
                          </div>
                          <div style={{ marginTop: 4, color: '#1f2937' }}>{ai.summary}</div>
                          {ai.flags?.length > 0 && (
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 6 }}>
                              {ai.flags.map((flag, idx) => (
                                <span
                                  key={idx}
                                  style={{
                                    background: '#ffffff',
                                    border: `1px solid ${risk.border}`,
                                    borderRadius: 999,
                                    padding: '1px 8px',
                                    fontSize: 11.5,
                                  }}
                                >
                                  {flag}
                                </span>
                              ))}
                            </div>
                          )}
                          <div style={{ marginTop: 4, fontSize: 11, opacity: 0.8 }}>
                            Gợi ý từ Gemini AI ({ai.model}) — Quản trị viên quyết định cuối cùng.
                          </div>
                        </div>
                      )}
                    </td>
                    <td>{POST_TYPES[p.type]}</td>
                    <td>
                      <strong>{p.author?.name}</strong>
                      <div className="kn-muted">{p.author?.email}</div>
                    </td>
                    <td>
                      {p.time} · {formatDate(p.date)}
                      <div className="kn-muted">{formatMoney(p.cost)}</div>
                    </td>
                    <td>
                      <Badge variant={p.status === 'open' ? '' : 'neutral'}>{POST_STATUS[p.status]}</Badge>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="kn-btn sm"
                          disabled={aiCheckingId === p._id || busyId === p._id}
                          onClick={() => checkWithAi(p._id)}
                        >
                          {aiCheckingId === p._id ? 'Đang phân tích…' : 'AI kiểm tra'}
                        </button>
                        {tab !== 'approved' && (
                          <button
                            type="button"
                            className="kn-btn primary sm"
                            disabled={busyId === p._id}
                            onClick={() => moderate(p, 'approved')}
                          >
                            Duyệt
                          </button>
                        )}
                        {tab !== 'rejected' && (
                          <button
                            type="button"
                            className="kn-btn sm"
                            disabled={busyId === p._id}
                            onClick={() => moderate(p, 'rejected')}
                          >
                            Từ chối
                          </button>
                        )}
                        <button
                          type="button"
                          className="kn-btn danger sm"
                          disabled={busyId === p._id}
                          onClick={() => openRemoveModal(p)}
                        >
                          Gỡ tin
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Modal
        open={Boolean(reasonModal)}
        title={reasonModal?.mode === 'reject' ? 'Từ chối tin đăng' : 'Gỡ tin đăng'}
        onClose={() => setReasonModal(null)}
      >
        <form onSubmit={submitReasonAction} className="kn-list">
          <p className="kn-muted">
            Tuyến:{' '}
            <strong>
              {reasonModal?.post?.from} → {reasonModal?.post?.to}
            </strong>{' '}
            ({reasonModal?.post?.author?.name}). Lý do này sẽ hiện trực tiếp trên thông báo của sinh viên.
          </p>
          <label className="kn-field">
            {reasonModal?.mode === 'reject' ? 'Lý do từ chối *' : 'Lý do gỡ tin *'}
            <textarea
              required
              rows={3}
              maxLength={300}
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder="Nhập lý do cụ thể..."
            />
          </label>
          <div className="kn-actions end">
            <button type="button" className="kn-btn" onClick={() => setReasonModal(null)}>
              Hủy
            </button>
            <button
              type="submit"
              className="kn-btn danger"
              disabled={busyId === reasonModal?.post?._id || !reasonText.trim()}
            >
              {reasonModal?.mode === 'reject' ? 'Xác nhận từ chối' : 'Xác nhận gỡ tin'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
