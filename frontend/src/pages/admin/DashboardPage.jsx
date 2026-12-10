import { Link } from 'react-router-dom';
import { adminService } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { ErrorBox, Loading } from '../../components/Ui.jsx';

export function DashboardPage() {
  const { data: stats, loading, error, reload } = useAsync(() => adminService.stats(), []);

  if (loading) return <Loading />;
  if (error || !stats) return <ErrorBox message={error || 'Không tải được thống kê'} onRetry={reload} />;

  const maxVal = Math.max(
    1,
    ...(stats.last7Days || []).map((d) => Math.max(d.posts, d.trips)),
  );

  return (
    <div>
      <div className="kn-page-title">
        <h1>Dashboard thống kê</h1>
        <p>Tổng quan hoạt động sinh viên, tin đăng, lịch đi chung và báo cáo vi phạm.</p>
      </div>

      <div className="kn-metrics">
        <div className="kn-metric">
          <small>Sinh viên</small>
          <strong>{stats.users}</strong>
          <span className="kn-muted">Đang khóa: {stats.locked}</span>
        </div>
        <div className="kn-metric">
          <small>Tin chờ duyệt</small>
          <strong>{stats.pendingPosts}</strong>
          <Link to="/admin/posts" className="kn-muted">
            Xem danh sách →
          </Link>
        </div>
        <div className="kn-metric">
          <small>Tin đang mở</small>
          <strong>{stats.openPosts}</strong>
          <span className="kn-muted">
            Có xe: {stats.postsByType?.ride ?? 0} · Cần đi: {stats.postsByType?.request ?? 0}
          </span>
        </div>
        <div className="kn-metric">
          <small>Chuyến đi chung</small>
          <strong>{stats.trips}</strong>
          <span className="kn-muted">
            Hoàn tất: {stats.completedTrips} · Hủy: {stats.cancelledTrips}
          </span>
        </div>
        <div className="kn-metric">
          <small>Báo cáo chờ xử lý</small>
          <strong style={{ color: stats.pendingReports > 0 ? 'var(--kn-red)' : 'var(--kn-green)' }}>
            {stats.pendingReports}
          </strong>
          <Link to="/admin/reports" className="kn-muted">
            Xử lý ngay →
          </Link>
        </div>
      </div>

      <section className="kn-panel">
        <div className="kn-card-head">
          <div>
            <h3>Hoạt động 7 ngày gần nhất</h3>
            <p className="kn-muted">Cột xanh đậm: Tin mới · Cột xanh nhạt: Lịch đi chung mới</p>
          </div>
          <button type="button" className="kn-btn sm" onClick={reload}>
            Làm mới
          </button>
        </div>

        <div className="kn-chart">
          {(stats.last7Days || []).map((d) => (
            <div key={d.date} className="kn-chart-col" title={`${d.date}: ${d.posts} tin, ${d.trips} chuyến`}>
              <div className="kn-chart-bars">
                <div className="kn-bar" style={{ height: `${Math.max(4, (d.posts / maxVal) * 95)}px` }} />
                <div className="kn-bar trip" style={{ height: `${Math.max(4, (d.trips / maxVal) * 95)}px` }} />
              </div>
              <small className="kn-muted">{d.date.slice(5)}</small>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
