import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { STUDY_YEARS } from '../../constants/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { ErrorBox } from '../../components/Ui.jsx';

export function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', faculty: '', year: 'Năm 2' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await register(form);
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
        <p>Một tài khoản duy nhất có thể vừa đăng tin có xe, vừa tìm người chở tùy lịch học từng ngày.</p>
      </div>

      <form className="kn-auth-form" onSubmit={onSubmit}>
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
          Email trường *
          <input
            type="email"
            required
            placeholder="ten@sv.edu.vn"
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
          {busy ? 'Đang tạo tài khoản...' : 'Đăng ký'}
        </button>
        <p className="kn-muted">
          Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
        </p>
      </form>
    </section>
  );
}
