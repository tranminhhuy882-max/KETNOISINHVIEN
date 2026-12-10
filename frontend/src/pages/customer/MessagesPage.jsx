import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useMessages } from '../../hooks/useMessages.js';
import { formatTime } from '../../utils/format.js';
import { Avatar } from '../../components/Avatar.jsx';
import { Badge, ErrorBox, Loading } from '../../components/Ui.jsx';

export function MessagesPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { conversations, current, messages, loadingList, loadingChat, sending, error, send, logRef } =
    useMessages(id);
  const [draft, setDraft] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    const ok = await send(draft);
    if (ok) setDraft('');
  };

  return (
    <div>
      <div className="kn-page-title">
        <h1>Tin nhắn</h1>
        <p>Trao đổi trực tiếp để thống nhất điểm hẹn cụ thể, thời gian và chi phí đi chung.</p>
      </div>

      <ErrorBox message={error} />

      <section className="kn-chat">
        <aside className="kn-chat-list">
          <strong style={{ padding: '4px 10px 8px', fontSize: 14 }}>Cuộc trò chuyện</strong>
          {loadingList ? (
            <p className="kn-muted" style={{ padding: 10 }}>
              Đang tải...
            </p>
          ) : conversations.length === 0 ? (
            <p className="kn-muted" style={{ padding: 10 }}>
              Chưa có cuộc trò chuyện nào.
            </p>
          ) : (
            conversations.map((c) => (
              <button
                key={c._id}
                type="button"
                className={`kn-chat-contact ${c._id === id ? 'active' : ''}`}
                onClick={() => navigate(`/messages/${c._id}`)}
              >
                <Avatar user={c.other} tone />
                <span style={{ minWidth: 0, flex: 1 }}>
                  <strong>
                    {c.other?.name} {c.unread && <span className="kn-count" style={{ marginLeft: 4 }}>!</span>}
                  </strong>
                  <small>{c.lastMessage}</small>
                </span>
              </button>
            ))
          )}
        </aside>

        <div className="kn-chat-main">
          {!id ? (
            <div className="kn-empty" style={{ margin: 'auto', border: 0 }}>
              Chọn một cuộc trò chuyện bên trái để xem tin nhắn.
            </div>
          ) : loadingChat ? (
            <Loading text="Đang tải tin nhắn..." />
          ) : (
            <>
              <div className="kn-chat-head">
                {current?.other && (
                  <Link
                    to={`/users/${current.other._id}`}
                    className="kn-person"
                    style={{ color: 'inherit', textDecoration: 'none' }}
                  >
                    <Avatar user={current.other} tone />
                    <div>
                      <strong>{current.other.name}</strong>
                      <small>{current.other.faculty || 'Sinh viên'}</small>
                    </div>
                  </Link>
                )}
                <Badge>Cập nhật tự động</Badge>
              </div>

              <div className="kn-chat-log" ref={logRef}>
                {messages.length === 0 ? (
                  <p className="kn-muted" style={{ textAlign: 'center', marginTop: 24 }}>
                    Hãy gửi tin nhắn đầu tiên để thống nhất điểm đón nhé!
                  </p>
                ) : (
                  messages.map((m) => {
                    const isMine = !m.system && String(m.sender) === String(user?._id);
                    return (
                      <div key={m._id} className={`kn-msg ${m.system ? 'sys' : isMine ? 'mine' : ''}`}>
                        {m.text}
                        <small>{formatTime(m.createdAt)}</small>
                      </div>
                    );
                  })
                )}
              </div>

              <form className="kn-compose" onSubmit={onSubmit}>
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={1000}
                  placeholder="Nhập tin nhắn..."
                  aria-label="Nội dung tin nhắn"
                  required
                />
                <button type="submit" className="kn-btn primary" disabled={sending}>
                  {sending ? '...' : 'Gửi'}
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
