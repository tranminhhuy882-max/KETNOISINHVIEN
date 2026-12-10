import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { STUDY_YEARS } from '../../constants/index.js';
import { userService } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Avatar } from '../../components/Avatar.jsx';
import { Badge } from '../../components/Ui.jsx';

export function ProfilePage() {
  const { user, setUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: user?.name || '',
    faculty: user?.faculty || '',
    year: user?.year || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [savingPw, setSavingPw] = useState(false);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { user: updated } = await userService.updateMe(form);
      setUser(updated);
      toast.ok('Đã lưu hồ sơ cá nhân');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const onAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { user: updated } = await userService.uploadAvatar(file);
      setUser(updated);
      toast.ok('Đã cập nhật ảnh đại diện');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      const res = await userService.changePassword(pwForm);
      toast.ok(res.message || 'Đã đổi mật khẩu');
      await logout();
      navigate('/login');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div>
      <div className="kn-page-title">
        <h1>Hồ sơ của tôi</h1>
        <p>Cập nhật thông tin sinh viên, ảnh đại diện và mật khẩu đăng nhập.</p>
      </div>

      <div className="kn-two-col">
        <form className="kn-panel" onSubmit={saveProfile}>
          <div className="kn-person" style={{ marginBottom: 20 }}>
            <Avatar user={user} size="lg" />
            <div>
              <h2 style={{ fontSize: 18 }}>{user?.name}</h2>
              <p className="kn-muted">{user?.email}</p>
              <div style={{ marginTop: 6 }}>
                <Badge>
                  {user?.rating?.count > 0
                    ? `★ ${user.rating.avg} (${user.rating.count} đánh giá)`
                    : 'Chưa có đánh giá'}
                </Badge>
              </div>
            </div>
          </div>

          <label className="kn-field" style={{ marginBottom: 16 }}>
            Đổi ảnh đại diện (PNG, JPG, WebP · tối đa 5 MB)
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploading}
              onChange={onAvatarChange}
            />
          </label>

          <div className="kn-fields">
            <label className="kn-field">
              Họ và tên *
              <input
                required
                maxLength={80}
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </label>
            <label className="kn-field">
              Số điện thoại (chỉ mình bạn thấy)
              <input
                maxLength={20}
                placeholder="VD: 0901234567"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </label>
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
                <option value="">Chọn năm học</option>
                {STUDY_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
            <label className="kn-field span-2">
              Giới thiệu ngắn
              <textarea
                maxLength={500}
                value={form.bio}
                onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              />
            </label>
          </div>

          <div className="kn-actions end">
            <button type="submit" className="kn-btn primary" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>

        <form className="kn-panel" onSubmit={changePassword}>
          <h3 style={{ marginBottom: 14 }}>Đổi mật khẩu</h3>
          <div className="kn-list">
            <label className="kn-field">
              Mật khẩu hiện tại *
              <input
                type="password"
                required
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
              />
            </label>
            <label className="kn-field">
              Mật khẩu mới * (≥ 6 ký tự)
              <input
                type="password"
                required
                minLength={6}
                value={pwForm.newPassword}
                onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
              />
            </label>
            <button type="submit" className="kn-btn wide" disabled={savingPw}>
              {savingPw ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
