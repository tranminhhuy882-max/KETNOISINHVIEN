import { Link } from 'react-router-dom';
import { CAMPUS_GATES } from '../../constants/index.js';
import { usePosts } from '../../hooks/usePosts.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { HandsHero } from '../../components/HandsHero.jsx';
import { PostCard } from '../../components/PostCard.jsx';
import { ErrorBox, Loading } from '../../components/Ui.jsx';

export function HomePage() {
  const { user } = useAuth();
  const { type, setType, filters, setFilters, posts, loading, error, search, reset } = usePosts('ride');

  const scrollToSearch = () => {
    document.getElementById('kn-search-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div>
      <HandsHero onExplore={scrollToSearch} />

      <div id="kn-search-section" className="kn-modes" role="group" aria-label="Chế độ tìm kiếm">
        <button
          type="button"
          className={`kn-mode ${type === 'ride' ? 'active' : ''}`}
          onClick={() => setType('ride')}
        >
          <strong>Tôi cần đi nhờ</strong>
          <small>Tìm tin có xe</small>
        </button>
        <button
          type="button"
          className={`kn-mode ${type === 'request' ? 'active' : ''}`}
          onClick={() => setType('request')}
        >
          <strong>Tôi có xe</strong>
          <small>Xem nhu cầu đi chung</small>
        </button>
      </div>

      <form className="kn-search" onSubmit={search}>
        <label className="kn-field">
          Điểm xuất phát
          <input
            list="campus-gates"
            placeholder="VD: Tháp Đôi, Hồ Đống Đa hoặc Cổng trường..."
            value={filters.from}
            onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))}
          />
        </label>
        <label className="kn-field">
          Điểm đến
          <input
            list="campus-gates"
            placeholder="VD: Cổng ĐH Quy Nhơn hoặc khu vực về..."
            value={filters.to}
            onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))}
          />
          <datalist id="campus-gates">
            {CAMPUS_GATES.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </label>
        <label className="kn-field">
          Ngày đi
          <input
            type="date"
            value={filters.date}
            onChange={(e) => setFilters((f) => ({ ...f, date: e.target.value }))}
          />
        </label>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="submit" className="kn-btn primary">
            Tìm kiếm
          </button>
          {(filters.from || filters.to || filters.date) && (
            <button type="button" className="kn-btn" onClick={reset}>
              Xóa lọc
            </button>
          )}
        </div>
      </form>

      <div className="kn-section-head">
        <div>
          <h2>{type === 'ride' ? 'Tin có xe đang mở' : 'Sinh viên đang cần đi chung'}</h2>
          <span className="kn-muted">{loading ? 'Đang tìm...' : `${posts.length} tin phù hợp`}</span>
        </div>
        <Link to={user ? `/posts/new?type=${type === 'ride' ? 'request' : 'ride'}` : '/login'} className="kn-btn">
          {type === 'ride' ? '+ Đăng nhu cầu đi chung' : '+ Đăng tin có xe'}
        </Link>
      </div>

      <ErrorBox message={error} onRetry={search} />

      <div className="kn-two-col">
        <div className="kn-list">
          {loading ? (
            <Loading />
          ) : posts.length === 0 ? (
            <div className="kn-empty">
              <p>Chưa có tin phù hợp với bộ lọc hiện tại.</p>
              <div className="kn-actions" style={{ justifyContent: 'center' }}>
                <Link to={user ? '/posts/new' : '/login'} className="kn-btn primary">
                  Đăng tin ngay
                </Link>
              </div>
            </div>
          ) : (
            posts.map((p) => <PostCard key={p._id} post={p} />)
          )}
        </div>

        <aside className="kn-aside" id="cach-hoat-dong">
          <h3>Đi chung thật đơn giản</h3>
          <p>1. Tìm tin có xe hoặc nhu cầu cùng tuyến đường, cùng giờ học.</p>
          <p>2. Gửi đề nghị và nhắn tin thống nhất điểm hẹn cụ thể, chi phí.</p>
          <p>3. Sau khi người có xe chấp nhận, lịch đi chung được xác nhận. Hoàn tất chuyến đi rồi đánh giá nhau.</p>
          <hr className="kn-sep" />
          <h3 id="an-toan">Quy tắc an toàn</h3>
          <p>Mỗi xe máy chỉ nhận 1 sinh viên đi cùng. Chỉ công khai khu vực đón, không công khai số điện thoại.</p>
          <Link to={user ? '/posts/new' : '/register'} className="kn-btn primary wide">
            {user ? 'Đăng tin mới' : 'Tạo tài khoản sinh viên'}
          </Link>
        </aside>
      </div>
    </div>
  );
}
