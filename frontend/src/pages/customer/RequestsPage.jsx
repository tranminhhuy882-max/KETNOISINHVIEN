import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { REQUEST_STATUS } from '../../constants/index.js';
import { conversationService, requestService } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate, formatMoney } from '../../utils/format.js';
import { Avatar } from '../../components/Avatar.jsx';
import { Badge, ErrorBox, Loading } from '../../components/Ui.jsx';

export function RequestsPage() {
  const [tab, setTab] = useState('received');
  const [busyId, setBusyId] = useState(null);
  const navigate = useNavigate();
  const toast = useToast();

  const { data, loading, error, reload } = useAsync(
    () => (tab === 'received' ? requestService.received() : requestService.sent()),
    [tab],
  );
  const list = data?.requests || [];

  const act = async (id, fn, msg, gotoTrips = false) => {
    setBusyId(id);
    try {
      await fn(id);
      toast.ok(msg);
      if (gotoTrips) navigate('/trips');
      else reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const openChat = async (userId) => {
    try {
      const { conversationId } = await conversationService.open(userId);
      navigate(`/messages/${conversationId}`);
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <div className="kn-page-title">
        <h1>Đề nghị đi chung</h1>
        <p>Xử lý đề nghị nhận được từ người muốn đi chung hoặc theo dõi đề nghị bạn đã gửi.</p>
      </div>

      <div className="kn-tabs">
        <button type="button" className={`kn-tab ${tab === 'received' ? 'active' : ''}`} onClick={() => setTab('received')}>
          Đề nghị nhận được (Người có xe)
        </button>
        <button type="button" className={`kn-tab ${tab === 'sent' ? 'active' : ''}`} onClick={() => setTab('sent')}>
          Đề nghị đã gửi (Người đi chung)
        </button>
      </div>

      <ErrorBox message={error} onRetry={reload} />

      {loading ? (
        <Loading />
      ) : list.length === 0 ? (
        <div className="kn-empty">
          {tab === 'received' ? 'Chưa có đề nghị nào gửi đến tin của bạn.' : 'Bạn chưa gửi đề nghị nào.'}
        </div>
      ) : (
        <div className="kn-list">
          {list.map((r) => {
            const person = tab === 'received' ? r.sender : r.receiver;
            const post = r.post;
            const variant =
              r.status === 'pending' ? 'pending' : r.status === 'accepted' ? '' : 'danger';

            return (
              <article key={r._id} className="kn-card">
                <div className="kn-card-head">
                  <Link to={`/users/${person?._id}`} className="kn-person" style={{ color: 'inherit' }}>
                    <Avatar user={person} tone />
                    <div>
                      <strong>{person?.name}</strong>
                      <small>{person?.faculty || 'Sinh viên'}</small>
                    </div>
                  </Link>
                  <Badge variant={variant}>{REQUEST_STATUS[r.status]}</Badge>
                </div>

                {post && (
                  <p className="kn-muted" style={{ marginTop: 10 }}>
                    Chuyến:{' '}
                    <Link to={`/posts/${post._id}`}>
                      <strong>
                        {post.from} → {post.to}
                      </strong>
                    </Link>{' '}
                    · {post.time} ngày {formatDate(post.date)} · {formatMoney(post.cost)}
                  </p>
                )}

                {r.message && <p style={{ marginTop: 8 }}>“{r.message}”</p>}

                <div className="kn-actions">
                  {tab === 'received' && r.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        className="kn-btn primary sm"
                        disabled={busyId === r._id}
                        onClick={() => act(r._id, requestService.accept, 'Đã chấp nhận và tạo lịch đi chung', true)}
                      >
                        Chấp nhận
                      </button>
                      <button
                        type="button"
                        className="kn-btn danger sm"
                        disabled={busyId === r._id}
                        onClick={() => act(r._id, requestService.reject, 'Đã từ chối đề nghị')}
                      >
                        Từ chối
                      </button>
                    </>
                  )}
                  {tab === 'sent' && r.status === 'pending' && (
                    <button
                      type="button"
                      className="kn-btn danger sm"
                      disabled={busyId === r._id}
                      onClick={() => act(r._id, requestService.withdraw, 'Đã rút đề nghị')}
                    >
                      Rút đề nghị
                    </button>
                  )}
                  {r.status === 'accepted' && (
                    <Link to="/trips" className="kn-btn sm">
                      Xem lịch đi chung
                    </Link>
                  )}
                  {person?._id && (
                    <button type="button" className="kn-btn sm" onClick={() => openChat(person._id)}>
                      Nhắn tin
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
