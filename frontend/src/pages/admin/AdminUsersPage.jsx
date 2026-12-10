import { useState } from 'react';
import { ROLES, USER_STATUS } from '../../constants/index.js';
import { adminService } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Badge, ErrorBox, Loading } from '../../components/Ui.jsx';
import { Modal } from '../../components/Modal.jsx';

export function AdminUsersPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [queryKey, setQueryKey] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [lockTarget, setLockTarget] = useState(null);
  const [lockReason, setLockReason] = useState('Vi phạm quy định cộng đồng');
  const toast = useToast();

  const { data, loading, error, reload } = useAsync(
    () => adminService.users({ q, status }),
    [status, queryKey],
  );
  const users = data?.users || [];

  const toggleStatus = async (u) => {
    const next = u.status === 'active' ? 'locked' : 'active';
    if (next === 'locked') {
      setLockTarget(u);
      setLockReason('Vi phạm quy định cộng đồng');
      return;
    }
    setBusyId(u._id);
    try {
      await adminService.setUserStatus(u._id, 'active', '');
      toast.ok(`Đã mở khóa ${u.name}`);
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const confirmLock = async (e) => {
    e.preventDefault();
    if (!lockTarget) return;
    setBusyId(lockTarget._id);
    try {
      await adminService.setUserStatus(lockTarget._id, 'locked', lockReason.trim());
      toast.ok(`Đã khóa tài khoản ${lockTarget.name}`);
      setLockTarget(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="kn-page-title">
        <h1>Quản lý tài khoản</h1>
        <p>Tìm kiếm sinh viên, bật/tắt trạng thái hoạt động (khóa hoặc mở khóa tài khoản).</p>
      </div>

      <form
        className="kn-search"
        style={{ gridTemplateColumns: '1fr 200px auto', marginBottom: 18 }}
        onSubmit={(e) => {
          e.preventDefault();
          setQueryKey((k) => k + 1);
        }}
      >
        <label className="kn-field">
          Tìm theo tên hoặc email
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="VD: nam@sv.edu.vn" />
        </label>
        <label className="kn-field">
          Trạng thái
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Tất cả</option>
            <option value="active">Đang hoạt động</option>
            <option value="locked">Đã khóa</option>
          </select>
        </label>
        <button type="submit" className="kn-btn primary">
          Lọc
        </button>
      </form>

      <ErrorBox message={error} onRetry={reload} />

      {loading ? (
        <Loading />
      ) : users.length === 0 ? (
        <div className="kn-empty">Không tìm thấy tài khoản nào.</div>
      ) : (
        <div className="kn-table-wrap">
          <table className="kn-table">
            <thead>
              <tr>
                <th>Họ tên / Email</th>
                <th>Khoa / Năm</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>
                    <strong>{u.name}</strong>
                    <div className="kn-muted">{u.email}</div>
                  </td>
                  <td>{[u.faculty, u.year].filter(Boolean).join(' · ') || '—'}</td>
                  <td>{ROLES[u.role]}</td>
                  <td>
                    <Badge variant={u.status === 'active' ? '' : 'danger'}>{USER_STATUS[u.status]}</Badge>
                    {u.lockReason && <div className="kn-muted">{u.lockReason}</div>}
                  </td>
                  <td>
                    {u.role !== 'admin' ? (
                      <button
                        type="button"
                        className={`kn-btn sm ${u.status === 'active' ? 'danger' : 'primary'}`}
                        disabled={busyId === u._id}
                        onClick={() => toggleStatus(u)}
                      >
                        {u.status === 'active' ? 'Khóa tài khoản' : 'Mở khóa'}
                      </button>
                    ) : (
                      <span className="kn-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={Boolean(lockTarget)} title="Khóa tài khoản sinh viên" onClose={() => setLockTarget(null)}>
        <form onSubmit={confirmLock} className="kn-list">
          <p className="kn-muted">
            Tài khoản <strong>{lockTarget?.name}</strong> ({lockTarget?.email}) sẽ bị đăng xuất ngay lập tức.
          </p>
          <label className="kn-field">
            Lý do khóa tài khoản *
            <textarea
              required
              rows={3}
              maxLength={300}
              value={lockReason}
              onChange={(e) => setLockReason(e.target.value)}
              placeholder="Nhập lý do khóa..."
            />
          </label>
          <div className="kn-actions end">
            <button type="button" className="kn-btn" onClick={() => setLockTarget(null)}>
              Hủy
            </button>
            <button
              type="submit"
              className="kn-btn danger"
              disabled={busyId === lockTarget?._id || !lockReason.trim()}
            >
              Xác nhận khóa
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
