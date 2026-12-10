import { Link } from 'react-router-dom';
import { formatDate, formatMoney } from '../utils/format.js';
import { Avatar } from './Avatar.jsx';
import { Badge } from './Ui.jsx';

export function PostCard({ post }) {
  const author = post.author;
  const ratingText =
    author?.rating?.count > 0 ? `★ ${author.rating.avg} (${author.rating.count} đánh giá)` : 'Thành viên mới';

  return (
    <article className="kn-card">
      {post.image && (
        <img src={post.image} alt={`Ảnh chuyến ${post.from}`} className="kn-post-thumb" loading="lazy" decoding="async" />
      )}
      <div className="kn-card-head">
        <Link to={`/users/${author?._id}`} className="kn-person" style={{ color: 'inherit', textDecoration: 'none' }}>
          <Avatar user={author} tone />
          <div>
            <strong>{author?.name}</strong>
            <small>
              {[author?.faculty, author?.year].filter(Boolean).join(' · ') || 'Sinh viên cùng trường'}
            </small>
          </div>
        </Link>
        <Badge variant={post.type === 'ride' ? '' : 'pending'}>
          {post.type === 'ride' ? 'Có xe · Còn 1 chỗ' : 'Đang cần đi chung'}
        </Badge>
      </div>

      <div className="kn-journey">
        <div>
          <strong>{post.from}</strong>
          <span>
            {post.time} · {formatDate(post.date)}
          </span>
        </div>
        <div className="kn-road" />
        <div>
          <strong>{post.to}</strong>
          <span>{post.type === 'ride' ? post.vehicle || 'Xe máy' : '1 người cần đi chung'}</span>
        </div>
      </div>

      {post.type === 'ride' && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
          <Badge variant={post.helmet ? '' : 'pending'}>
            {post.helmet ? '✓ Có sẵn mũ bảo hiểm' : '⚠ Tự chuẩn bị mũ bảo hiểm'}
          </Badge>
        </div>
      )}

      {post.note && (
        <p className="kn-muted" style={{ marginBottom: 12 }}>
          {post.note}
        </p>
      )}

      <div className="kn-card-foot">
        <span className="kn-muted">{ratingText}</span>
        <span className="kn-price">
          {formatMoney(post.cost)} {post.cost > 0 && <small>/ lượt</small>}
        </span>
        <Link to={`/posts/${post._id}`} className="kn-btn">
          Xem chi tiết
        </Link>
      </div>
    </article>
  );
}
