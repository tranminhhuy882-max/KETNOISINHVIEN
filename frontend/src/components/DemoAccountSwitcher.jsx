import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function DemoAccountSwitcher() {
  const { user, switchAccount } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      setLoading(true);
      try {
        const res = await authService.demoAccounts();
        setAccounts(res.accounts || []);
      } catch (e) {
        toast.error(e.message);
        setOpen(false);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSwitch = async (acc) => {
    if (acc._id === user?._id) {
      setOpen(false);
      return;
    }
    setBusyId(acc._id);
    try {
      const nextUser = await switchAccount(acc._id);
      setOpen(false);
      toast.ok(`Đã chuyển sang: ${nextUser.name} (${nextUser.role === 'admin' ? 'Quản trị viên' : 'Sinh viên'})`);
      navigate(nextUser.role === 'admin' ? '/admin/posts' : '/', { replace: true });
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  };

  if (!user || (!user.canDemoSwitch && user.role !== 'admin')) return null;

  return (
    <div className="kn-user-menu" ref={wrapRef}>
      <button
        type="button"
        className="kn-hdr-login"
        style={{ padding: '7px 12px', fontSize: 12.5, whiteSpace: 'nowrap' }}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Chuyển nhanh tài khoản để demo"
        onClick={toggle}
      >
        ⇄ Đổi TK
      </button>

      {open && (
        <div className="kn-dropdown" role="menu" style={{ minWidth: 260, maxHeight: 340, overflowY: 'auto' }}>
          <div className="kn-dropdown-head">
            <strong>Chuyển nhanh tài khoản (Demo)</strong>
            <small>Chọn tài khoản để đổi phiên ngay</small>
          </div>
          {loading ? (
            <div style={{ padding: '10px 12px', fontSize: 13 }} className="kn-muted">
              Đang tải danh sách...
            </div>
          ) : (
            accounts
              .filter((acc) => acc._id !== user._id)
              .map((acc) => (
                <button
                  key={acc._id}
                  type="button"
                  role="menuitem"
                  disabled={busyId === acc._id}
                  onClick={() => handleSwitch(acc)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    width: '100%',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ minWidth: 0 }}>
                    <strong style={{ display: 'block', fontSize: 13 }}>{acc.name}</strong>
                    <small style={{ display: 'block', fontSize: 11.5, color: 'var(--kn-muted)' }}>{acc.email}</small>
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      padding: '2px 7px',
                      borderRadius: 999,
                      background: acc.role === 'admin' ? '#fef7e6' : 'var(--kn-soft)',
                      color: acc.role === 'admin' ? '#8a5300' : 'var(--kn-green)',
                      flexShrink: 0,
                    }}
                  >
                    {acc.role === 'admin' ? 'Admin' : 'SV'}
                  </span>
                </button>
              ))
          )}
          {!loading && accounts.filter((acc) => acc._id !== user._id).length === 0 && (
            <div style={{ padding: '10px 12px', fontSize: 12.5 }} className="kn-muted">
              Chưa có tài khoản khác trong hệ thống.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
