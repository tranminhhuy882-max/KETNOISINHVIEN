import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { ErrorBox } from '../../components/Ui.jsx';

export function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login({ email, password });
      toast.ok(`Chào mừng ${user.name}!`);
      navigate(user.role === 'admin' ? '/admin' : from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="kn-auth">
      <div className="kn-auth-promo">
        <h2>
          Cùng một tuyến đường.
          <br />
          Thêm một tình bạn.
        </h2>
        <p>Đăng nhập để đăng tin đi chung, gửi đề nghị và nhắn tin với sinh viên cùng trường.</p>
        <div className="kn-notice" style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', margin: 0 }}>
          Sinh viên chưa có tài khoản hãy chọn <strong>Đăng ký ngay</strong> để tự tạo tài khoản mới.
        </div>
      </div>

      <form className="kn-auth-form" onSubmit={onSubmit}>
        <h2>Đăng nhập</h2>
        <ErrorBox message={error} />
        <label className="kn-field">
          Email *
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ten@sv.edu.vn" />
        </label>
        <label className="kn-field">
          Mật khẩu *
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <button type="submit" className="kn-btn primary wide" disabled={busy}>
          {busy ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </button>
        <p className="kn-muted">
          Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
        </p>
      </form>
    </section>
  );
}
