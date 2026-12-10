import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { authService } from '../../services/api.js';
import { ErrorBox } from '../../components/Ui.jsx';

export function LoginPage() {
  const { login, resetPassword } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';

  const [mode, setMode] = useState('login'); // 'login' | 'forgot-email' | 'forgot-reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setInterval(() => setCooldown((c) => (c > 1 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const onSubmitLogin = async (e) => {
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

  const onSendResetOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await authService.sendResetOtp({ email });
      setMode('forgot-reset');
      setOtp('');
      setDevOtp(res.devOtp || '');
      setCooldown(res.cooldownSeconds || 60);
      toast.ok(
        res.devOtp
          ? `Mã OTP đặt lại mật khẩu (cục bộ): ${res.devOtp}`
          : `Đã gửi mã OTP đặt lại mật khẩu đến ${email}`,
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onConfirmReset = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await resetPassword({ email, otp: otp.trim(), newPassword });
      toast.ok(`Đặt lại mật khẩu thành công! Xin chào ${user.name}`);
      navigate(user.role === 'admin' ? '/admin' : '/', { replace: true });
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

      {mode === 'login' && (
        <form className="kn-auth-form" onSubmit={onSubmitLogin}>
          <h2>Đăng nhập</h2>
          <ErrorBox message={error} />
          <label className="kn-field">
            Email *
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tenban@gmail.com" />
          </label>
          <label className="kn-field">
            Mật khẩu *
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <div style={{ textAlign: 'right', marginTop: '-6px', marginBottom: '10px' }}>
            <button
              type="button"
              className="kn-btn ghost"
              style={{ padding: '4px 6px', fontSize: '0.88rem' }}
              onClick={() => {
                setMode('forgot-email');
                setError('');
              }}
            >
              Quên mật khẩu?
            </button>
          </div>
          <button type="submit" className="kn-btn primary wide" disabled={busy}>
            {busy ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
          <p className="kn-muted">
            Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
          </p>
        </form>
      )}

      {mode === 'forgot-email' && (
        <form className="kn-auth-form" onSubmit={onSendResetOtp}>
          <h2>Quên mật khẩu</h2>
          <ErrorBox message={error} />
          <p className="kn-muted" style={{ marginTop: 0 }}>
            Nhập địa chỉ Gmail bạn đã đăng ký. Hệ thống sẽ gửi mã OTP 6 chữ số để đặt lại mật khẩu và đăng nhập lại.
          </p>
          <label className="kn-field">
            Email đã đăng ký *
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tenban@gmail.com"
            />
          </label>
          <button type="submit" className="kn-btn primary wide" disabled={busy}>
            {busy ? 'Đang gửi mã OTP...' : 'Gửi mã OTP về Gmail'}
          </button>
          <p className="kn-muted">
            <button
              type="button"
              className="kn-btn ghost"
              style={{ padding: '4px 6px' }}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              ← Quay lại đăng nhập
            </button>
          </p>
        </form>
      )}

      {mode === 'forgot-reset' && (
        <form className="kn-auth-form" onSubmit={onConfirmReset}>
          <h2>Đặt lại mật khẩu</h2>
          <ErrorBox message={error} />
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              background: '#eef6f1',
              border: '1px solid #c7e0d2',
              fontSize: '0.92rem',
              lineHeight: 1.5,
              marginBottom: '12px',
            }}
          >
            Mã OTP 6 chữ số đã được gửi tới <strong>{email}</strong> (hiệu lực <strong>5 phút</strong>).
            {devOtp && (
              <div style={{ marginTop: '6px', color: '#13533d' }}>
                <strong>Chế độ thử nghiệm:</strong> mã OTP là <strong>{devOtp}</strong>
              </div>
            )}
          </div>
          <label className="kn-field">
            Mã xác thực OTP (6 chữ số) *
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              minLength={6}
              maxLength={6}
              placeholder="000000"
              style={{ letterSpacing: '0.35em', textAlign: 'center', fontSize: '1.25rem', fontWeight: 700 }}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </label>
          <label className="kn-field">
            Mật khẩu mới * (tối thiểu 6 ký tự)
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </label>
          <button type="submit" className="kn-btn primary wide" disabled={busy || otp.length !== 6}>
            {busy ? 'Đang cập nhật...' : 'Xác nhận & Đăng nhập'}
          </button>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="kn-btn ghost"
              disabled={busy || cooldown > 0}
              onClick={onSendResetOtp}
            >
              {cooldown > 0 ? `Gửi lại mã (${cooldown}s)` : 'Gửi lại mã OTP'}
            </button>
            <button
              type="button"
              className="kn-btn ghost"
              disabled={busy}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              ← Quay lại đăng nhập
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
