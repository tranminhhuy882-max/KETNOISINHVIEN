import { initialsOf } from '../utils/format.js';

export function Avatar({ user, size = '', tone = false }) {
  const cls = `kn-avatar ${tone ? 'tone' : ''} ${size}`.trim();
  if (user?.avatar) {
    return (
      <span className={cls}>
        <img src={user.avatar} alt={user.name || 'Ảnh đại diện'} />
      </span>
    );
  }
  return <span className={cls}>{initialsOf(user?.name)}</span>;
}
