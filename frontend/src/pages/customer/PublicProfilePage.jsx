import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { conversationService, userService } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate } from '../../utils/format.js';
import { Avatar } from '../../components/Avatar.jsx';
import { Badge, ErrorBox, Loading } from '../../components/Ui.jsx';
import { ReportModal } from '../../components/ReportModal.jsx';

export function PublicProfilePage() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => userService.getPublic(id), [id]);
  const [reportOpen, setReportOpen] = useState(false);

  if (loading) return <Loading />;
  if (error || !data?.user) return <ErrorBox message={error || 'Không tìm thấy người dùng'} onRetry={reload} />;

  const { user, completedTrips, reviews } = data;
  const isMe = me && String(me._id) === String(user._id);

  const openChat = async () => {
    if (!me) return navigate('/login');
    try {
      const { conversationId } = await conversationService.open(user._id);
      navigate(`/messages/${conversationId}`);
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div className="kn-two-col">
      <section className="kn-panel">
        <div className="kn-person" style={{ marginBottom: 18 }}>
          <Avatar user={user} size="lg" />
          <div>
            <h1>{user.name}</h1>
            <p className="kn-muted">{[user.faculty, user.year].filter(Boolean).join(' · ') || 'Sinh viên'}</p>
            <div className="kn-actions" style={{ marginTop: 8 }}>
              <Badge>
                {user.rating?.count > 0 ? `★ ${user.rating.avg} / 5 (${user.rating.count} đánh giá)` : 'Thành viên mới'}
              </Badge>
              <Badge variant="neutral">{completedTrips} chuyến hoàn tất</Badge>
            </div>
          </div>
        </div>

        {user.bio && <p style={{ marginBottom: 16 }}>{user.bio}</p>}

        {!isMe && (
          <div className="kn-actions">
            <button type="button" className="kn-btn primary" onClick={openChat}>
              Nhắn tin
            </button>
            {me && (
              <button type="button" className="kn-btn ghost" onClick={() => setReportOpen(true)}>
                Báo cáo vi phạm
              </button>
            )}
          </div>
        )}

        <hr className="kn-sep" />
        <h3>Đánh giá từ người đi cùng ({reviews.length})</h3>
        {reviews.length === 0 ? (
          <p className="kn-muted" style={{ marginTop: 10 }}>
            Chưa có đánh giá nào.
          </p>
        ) : (
          <div className="kn-list" style={{ marginTop: 12 }}>
            {reviews.map((r) => (
              <div key={r._id} className="kn-card" style={{ padding: 14 }}>
                <div className="kn-card-head">
                  <strong>{r.reviewer?.name || 'Sinh viên'}</strong>
                  <Badge>{'★'.repeat(r.rating)}</Badge>
                </div>
                {r.comment && <p style={{ marginTop: 6 }}>{r.comment}</p>}
                <p className="kn-muted" style={{ marginTop: 6 }}>
                  {formatDate(r.createdAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <aside className="kn-aside">
        <h3>Thông tin thành viên</h3>
        <p>Tham gia từ ngày {formatDate(user.createdAt)}.</p>
        <p>Đánh giá chỉ được gửi sau khi lịch đi chung đã xác nhận hoàn tất.</p>
      </aside>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetUserId={user._id}
        targetLabel={user.name}
      />
    </div>
  );
}
