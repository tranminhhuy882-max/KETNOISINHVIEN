import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { usePostApprovalNotice } from '../hooks/usePostApprovalNotice.js';
import { Avatar } from '../components/Avatar.jsx';
import { LiveNotifications } from '../components/LiveNotifications.jsx';
import { DemoAccountSwitcher } from '../components/DemoAccountSwitcher.jsx';

export function CustomerLayout() {
  const { user, unread, logout } = useAuth();
  const { notices, pendingReceivedCount, dismissNotice } = usePostApprovalNotice(user);
  const navigate = useNavigate();
  const location = useLocation();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Sticky thu gọn có vùng đệm (hysteresis) để không bao giờ bị giật lắc khi cuộn sát đỉnh trang
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled((prev) => (prev ? y > 8 : y > 28));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Đóng menu khi đổi trang
  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  // Đóng dropdown / mobile sheet bằng phím Escape hoặc click ra ngoài
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setMobileOpen(false);
      }
    };
    const onOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onOutside);
    };
  }, []);

  const onLogout = async () => {
    setMenuOpen(false);
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  const scrollToAnchor = (hashId) => (e) => {
    setMobileOpen(false);
    if (location.pathname === '/') {
      e.preventDefault();
      document.getElementById(hashId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', `/#${hashId}`);
    }
  };

  const navItems = user
    ? [
        { label: 'Tìm chuyến', to: '/', active: location.pathname === '/' && !location.hash },
        { label: 'Đăng tin có xe', to: '/posts/new?type=ride', active: location.pathname === '/posts/new' },
        { label: 'Lịch của tôi', to: '/trips', active: location.pathname === '/trips', badge: pendingReceivedCount },
        { label: 'Tin nhắn', to: '/messages', active: location.pathname.startsWith('/messages'), badge: unread },
      ]
    : [];

  return (
    <div className="kn-shell">
      <div className={`kn-header-wrap ${scrolled ? 'is-scrolled' : ''}`}>
        <header className="kn-header" aria-label="Thanh điều hướng chính">
          <Link to="/" className="kn-brand">
            <span className="kn-logo" aria-hidden="true">
              KN
            </span>
            <span className="kn-brand-text">
              <strong>Kết Nối Sinh Viên</strong>
              <small>Đi chung xe · Đến trường cùng nhau</small>
            </span>
          </Link>

          {navItems.length > 0 && (
            <nav className="kn-nav-pill" aria-label="Điều hướng chính">
              {navItems.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={item.onClick}
                  className={`kn-nav-link ${item.active ? 'active' : ''}`}
                  aria-current={item.active ? 'page' : undefined}
                >
                  {item.active && <span className="kn-nav-dot" aria-hidden="true" />}
                  <span>{item.label}</span>
                  {item.badge > 0 && <span className="kn-count">{item.badge}</span>}
                </Link>
              ))}
              {user?.role === 'admin' && (
                <Link
                  to="/admin"
                  className={`kn-nav-link ${location.pathname.startsWith('/admin') ? 'active' : ''}`}
                  aria-current={location.pathname.startsWith('/admin') ? 'page' : undefined}
                >
                  {location.pathname.startsWith('/admin') && <span className="kn-nav-dot" aria-hidden="true" />}
                  <span>Quản trị</span>
                </Link>
              )}
            </nav>
          )}

          <div className="kn-header-actions">
            {user ? (
              <>
                <DemoAccountSwitcher />
                <div className="kn-user-menu" ref={dropdownRef}>
                <button
                  type="button"
                  className="kn-avatar-trigger"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-label={`Tài khoản ${user.name}`}
                  onClick={() => setMenuOpen((o) => !o)}
                >
                  <Avatar user={user} />
                  <span className="kn-avatar-name">{user.name.split(' ').at(-1)}</span>
                  <span className="kn-caret" aria-hidden="true">
                    ▾
                  </span>
                </button>

                {menuOpen && (
                  <div className="kn-dropdown" role="menu">
                    <div className="kn-dropdown-head">
                      <strong>{user.name}</strong>
                      <small>{user.email}</small>
                    </div>
                    <Link to="/profile" role="menuitem">
                      Hồ sơ cá nhân
                    </Link>
                    <Link to="/trips" role="menuitem">
                      Chuyến của tôi
                    </Link>
                    <Link to="/requests" role="menuitem">
                      Đề nghị đi chung
                    </Link>
                    <Link to="/my-posts" role="menuitem">
                      Tin của tôi
                    </Link>
                    {user.role === 'admin' && (
                      <Link to="/admin" role="menuitem">
                        Trang quản trị
                      </Link>
                    )}
                    <hr className="kn-dropdown-sep" />
                    <button type="button" role="menuitem" className="danger" onClick={onLogout}>
                      Đăng xuất
                    </button>
                  </div>
                )}
              </div>
              </>
            ) : (
              <>
                <Link to="/login" className="kn-hdr-login">
                  Đăng nhập
                </Link>
                <Link to="/register" className="kn-hdr-register">
                  <span>Đăng ký</span>
                  <span className="kn-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className={`kn-hamburger ${mobileOpen ? 'is-open' : ''}`}
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={mobileOpen}
            aria-controls="kn-mobile-sheet"
            onClick={() => setMobileOpen((o) => !o)}
          >
            <span />
            <span />
            <span />
          </button>
        </header>

        <div id="kn-mobile-sheet" className={`kn-mobile-sheet ${mobileOpen ? 'is-open' : ''}`} hidden={!mobileOpen}>
          <nav className="kn-mobile-nav" aria-label="Menu di động">
            {navItems.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={item.onClick}
                className={`kn-mobile-link ${item.active ? 'active' : ''}`}
                aria-current={item.active ? 'page' : undefined}
              >
                {item.active && <span className="kn-nav-dot" aria-hidden="true" />}
                <span>{item.label}</span>
                {item.badge > 0 && <span className="kn-count">{item.badge}</span>}
              </Link>
            ))}

            {user ? (
              <>
                <Link to="/requests" className="kn-mobile-link">
                  Đề nghị đi chung
                </Link>
                <Link to="/my-posts" className="kn-mobile-link">
                  Tin của tôi
                </Link>
                <Link to="/profile" className="kn-mobile-link">
                  Hồ sơ ({user.name})
                </Link>
                {user.role === 'admin' && (
                  <Link to="/admin" className="kn-mobile-link">
                    Trang quản trị
                  </Link>
                )}
                <button type="button" className="kn-btn danger wide" style={{ marginTop: 8 }} onClick={onLogout}>
                  Đăng xuất
                </button>
              </>
            ) : (
              <div className="kn-mobile-auth">
                <Link to="/login" className="kn-hdr-login wide">
                  Đăng nhập
                </Link>
                <Link to="/register" className="kn-hdr-register wide">
                  <span>Đăng ký</span>
                  <span className="kn-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </div>
            )}
          </nav>
        </div>
      </div>

      <LiveNotifications notices={notices} onDismiss={dismissNotice} />

      <main className="kn-container">
        <Outlet />
      </main>

      <footer className="kn-footer">
        <div className="kn-footer-inner">
          <span>Kết Nối Sinh Viên · Cộng đồng sinh viên cùng trường đi chung xe máy.</span>
          <span>Điểm đón công khai chỉ hiển thị khu vực · Tự thống nhất chi phí trực tiếp.</span>
        </div>
      </footer>
    </div>
  );
}
