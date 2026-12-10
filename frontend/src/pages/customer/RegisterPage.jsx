import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { STUDY_YEARS } from '../../constants/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { authService } from '../../services/api.js';
import { ErrorBox } from '../../components/Ui.jsx';

export function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', faculty: '', year: 'Năm 2' });
  const [step, setStep] = useState('form'); // 'form' | 'otp'
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setInterval(() => setCooldown((c) => (c > 1 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await authService.sendRegisterOtp(form);
      setStep('otp');
      setOtp('');
      setDevOtp(res.devOtp || '');
      setCooldown(res.cooldownSeconds || 60);
      toast.ok(
        res.devOtp
          ? `Đã tạo mã OTP chế độ cục bộ: ${res.devOtp}`
          : `Đã gửi mã xác thực 6 chữ số đến ${form.email}`,
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyAndRegister = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await register({ ...form, otp: otp.trim() });
      toast.ok(`Tạo tài khoản thành công! Xin chào ${user.name}`);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="kn-auth">
      <div className="kn-auth-promo">
        <h2>Tạo tài khoản sinh viên</h2>
        <p>Một tài khoản duy nhất có thể vừa đăng tin có xe, vừa tìm người chở tùy lịch học từng ngày. Xác thực qua mã OTP gửi về Gmail giúp cộng đồng an toàn hơn.</p>
      </div>

      {step === 'form' ? (
        <form className="kn-auth-form" onSubmit={handleSendOtp}>
          <h2>Đăng ký</h2>
          <ErrorBox message={error} />
          <label className="kn-field">
            Họ và tên *
            <input
              required
              minLength={2}
              maxLength={80}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </label>
          <label className="kn-field">
            Email (Gmail để nhận mã OTP) *
            <input
              type="email"
              required
              placeholder="tenban@gmail.com"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </label>
          <label className="kn-field">
            Mật khẩu * (tối thiểu 6 ký tự)
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            />
          </label>
          <div className="kn-fields">
            <label className="kn-field">
              Khoa
              <input
                maxLength={100}
                placeholder="VD: Công nghệ thông tin"
                value={form.faculty}
                onChange={(e) => setForm((f) => ({ ...f, faculty: e.target.value }))}
              />
            </label>
            <label className="kn-field">
              Năm học
              <select value={form.year} onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}>
                {STUDY_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button type="submit" className="kn-btn primary wide" disabled={busy}>
            {busy ? 'Đang gửi mã OTP...' : 'Gửi mã xác thực OTP'}
          </button>
          <p className="kn-muted">
            Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
          </p>
        </form>
      ) : (
        <form className="kn-auth-form" onSubmit={handleVerifyAndRegister}>
          <h2>Nhập mã xác thực OTP</h2>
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
            Mã OTP 6 chữ số đã được gửi tới <strong>{form.email}</strong>. Vui lòng kiểm tra Hộp thư đến (hoặc mục Spam). Mã có hiệu lực trong <strong>5 phút</strong>.
            {devOtp && (
              <div style={{ marginTop: '6px', color: '#13533d' }}>
                <strong>Chế độ thử nghiệm (chưa cấu hình Brevo):</strong> mã OTP là <strong>{devOtp}</strong>
              </div>
            )}
          </div>
          <label className="kn-field">
            Mã xác thực (6 chữ số) *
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
          <button type="submit" className="kn-btn primary wide" disabled={busy || otp.length !== 6}>
            {busy ? 'Đang xác thực...' : 'Xác nhận & Tạo tài khoản'}
          </button>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="kn-btn ghost"
              disabled={busy || cooldown > 0}
              onClick={handleSendOtp}
            >
              {cooldown > 0 ? `Gửi lại mã (${cooldown}s)` : 'Gửi lại mã OTP'}
            </button>
            <button
              type="button"
              className="kn-btn ghost"
              disabled={busy}
              onClick={() => {
                setStep('form');
                setError('');
              }}
            >
              Đổi email / sửa thông tin
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
