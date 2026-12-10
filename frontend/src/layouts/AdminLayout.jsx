import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useAdminPendingNotice } from '../hooks/useAdminPendingNotice.js';
import { LiveNotifications } from '../components/LiveNotifications.jsx';
import { DemoAccountSwitcher } from '../components/DemoAccountSwitcher.jsx';

export function AdminLayout() {
  const { user, logout } = useAuth();
  const { notices, pendingCount, dismissNotice } = useAdminPendingNotice(user);
  const navigate = useNavigate();

  const onLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="kn-shell">
      <div className="kn-header-wrap">
        <header className="kn-header">
          <Link to="/admin" className="kn-brand">
            <span className="kn-logo">QT</span>
            <span className="kn-brand-text">
              <strong>Quản trị hệ thống</strong>
              <small>Kết Nối Sinh Viên</small>
            </span>
          </Link>
          <div className="kn-header-actions" style={{ display: 'flex' }}>
            <DemoAccountSwitcher />
            <span className="kn-muted">{user?.name}</span>
            <Link to="/" className="kn-hdr-login">
              Về trang sinh viên
            </Link>
            <button type="button" className="kn-btn ghost sm" onClick={onLogout}>
              Đăng xuất
            </button>
          </div>
        </header>
      </div>

      <LiveNotifications notices={notices} onDismiss={dismissNotice} />

      <div className="kn-container">
        <div className="kn-admin">
          <aside className="kn-admin-nav">
            <h3>Bảng quản trị</h3>
            <NavLink to="/admin" end>
              Tổng quan & Thống kê
            </NavLink>
            <NavLink to="/admin/posts">
              <span>Kiểm duyệt tin</span>
              {pendingCount > 0 && (
                <span className="kn-count" style={{ marginLeft: 8 }}>
                  {pendingCount}
                </span>
              )}
            </NavLink>
            <NavLink to="/admin/users">Quản lý tài khoản</NavLink>
            <NavLink to="/admin/reports">Xử lý báo cáo vi phạm</NavLink>
          </aside>
          <main style={{ minWidth: 0 }}>
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
