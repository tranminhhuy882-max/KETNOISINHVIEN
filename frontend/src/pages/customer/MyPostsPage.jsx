import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MODERATION_STATUS, POST_STATUS, POST_TYPES } from '../../constants/index.js';
import { postService } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate, formatMoney } from '../../utils/format.js';
import { Badge, ErrorBox, Loading } from '../../components/Ui.jsx';
import { Modal } from '../../components/Modal.jsx';

export function MyPostsPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => postService.mine(), []);
  const [busyId, setBusyId] = useState(null);
  const [removeTarget, setRemoveTarget] = useState(null);

  const posts = data?.posts || [];

  const toggleHide = async (post) => {
    setBusyId(post._id);
    try {
      const nextHidden = post.status === 'open';
      await postService.setVisibility(post._id, nextHidden);
      toast.ok(nextHidden ? 'Đã tạm ẩn tin' : 'Đã bật hiển thị tin');
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const confirmRemove = async () => {
    if (!removeTarget) return;
    setBusyId(removeTarget._id);
    try {
      await postService.remove(removeTarget._id);
      toast.ok('Đã gỡ tin đăng');
      setRemoveTarget(null);
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="kn-section-head" style={{ marginTop: 0 }}>
        <div className="kn-page-title" style={{ marginBottom: 0 }}>
          <h1>Tin của tôi</h1>
          <p>Quản lý tin có xe và nhu cầu đi chung bạn đã đăng.</p>
        </div>
        <Link to="/posts/new" className="kn-btn primary">
          + Đăng tin mới
        </Link>
      </div>

      <ErrorBox message={error} onRetry={reload} />

      {loading ? (
        <Loading />
      ) : posts.length === 0 ? (
        <div className="kn-empty">
          <p>Bạn chưa đăng tin nào.</p>
          <div className="kn-actions" style={{ justifyContent: 'center' }}>
            <Link to="/posts/new" className="kn-btn primary">
              Đăng tin đầu tiên
            </Link>
          </div>
        </div>
      ) : (
        <div className="kn-list">
          {posts.map((p) => (
            <article key={p._id} className="kn-card">
              <div className="kn-card-head">
                <div>
                  <h3>
                    {p.from} → {p.to}
                  </h3>
                  <p className="kn-muted" style={{ marginTop: 4 }}>
                    {POST_TYPES[p.type]} · {p.time} ngày {formatDate(p.date)} · {formatMoney(p.cost)}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <Badge variant={p.status === 'open' ? '' : p.status === 'hidden' ? 'pending' : 'neutral'}>
                    {POST_STATUS[p.status]}
                  </Badge>
                  <Badge
                    variant={
                      p.moderation === 'approved' ? '' : p.moderation === 'rejected' ? 'danger' : 'pending'
                    }
                  >
                    {MODERATION_STATUS[p.moderation]}
                  </Badge>
                  {p.pendingRequests > 0 && <Badge variant="pending">{p.pendingRequests} đề nghị chờ</Badge>}
                </div>
              </div>

              {p.moderation === 'rejected' && p.moderationNote && (
                <div className="kn-alert-error" style={{ marginTop: 12, marginBottom: 0 }}>
                  Lý do từ chối: {p.moderationNote}
                </div>
              )}

              <div className="kn-actions">
                <Link to={`/posts/${p._id}`} className="kn-btn sm">
                  Xem chi tiết
                </Link>
                {['open', 'hidden'].includes(p.status) && (
                  <>
                    <Link to={`/posts/${p._id}/edit`} className="kn-btn sm">
                      Sửa tin
                    </Link>
                    <button
                      type="button"
                      className="kn-btn sm"
                      disabled={busyId === p._id}
                      onClick={() => toggleHide(p)}
                    >
                      {p.status === 'open' ? 'Tạm ẩn' : 'Bật hiển thị'}
                    </button>
                  </>
                )}
                {p.status !== 'full' && (
                  <button
                    type="button"
                    className="kn-btn danger sm"
                    disabled={busyId === p._id}
                    onClick={() => setRemoveTarget(p)}
                  >
                    Gỡ tin
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      <Modal open={Boolean(removeTarget)} title="Xác nhận gỡ tin đăng" onClose={() => setRemoveTarget(null)}>
        <div className="kn-list">
          <p>
            Bạn chắc chắn muốn gỡ tin{' '}
            <strong>
              “{removeTarget?.from} → {removeTarget?.to}”
            </strong>
            ? Các đề nghị đang chờ cho tin này cũng sẽ tự động bị từ chối.
          </p>
          <div className="kn-actions end">
            <button type="button" className="kn-btn" onClick={() => setRemoveTarget(null)}>
              Hủy
            </button>
            <button
              type="button"
              className="kn-btn danger"
              disabled={busyId === removeTarget?._id}
              onClick={confirmRemove}
            >
              Xác nhận gỡ tin
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
