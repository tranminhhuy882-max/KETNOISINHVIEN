import { useCallback, useEffect, useRef, useState } from 'react';
import { adminService } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../utils/format.js';

export function useAdminPendingNotice(user) {
  const toast = useToast();
  const [notices, setNotices] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const seenIdsRef = useRef(new Set());
  const dismissedIdsRef = useRef(new Set());
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const checkPending = useCallback(async () => {
    if (user?.role !== 'admin') return;
    try {
      const res = await adminService.posts('pending');
      const posts = res?.posts || [];
      setPendingCount(posts.length);

      const fresh = [];
      for (const p of posts) {
        const noticeId = `admin-post-${p._id}`;
        const isBrandNew = !seenIdsRef.current.has(p._id);
        if (isBrandNew) {
          seenIdsRef.current.add(p._id);
          toastRef.current.ok(`Có tin mới chờ duyệt từ ${p.author?.name || 'sinh viên'}`);
        }
        if (!dismissedIdsRef.current.has(noticeId)) {
          const kindLabel = p.type === 'ride' ? 'tin có xe' : 'nhu cầu đi nhờ';
          fresh.push({
            id: noticeId,
            kind: 'approved',
            title: 'Có tin đăng mới chờ kiểm duyệt!',
            detail: `${p.author?.name || 'Sinh viên'} vừa đăng ${kindLabel}: "${p.from} → ${p.to}" (${p.time} · ${formatDate(p.date)}).`,
            link: '/admin/posts',
            cta: 'Đi kiểm duyệt ngay',
          });
        }
      }

      const activeIds = new Set(posts.map((p) => `admin-post-${p._id}`));
      setNotices((curr) => {
        const kept = curr.filter((n) => activeIds.has(n.id));
        const existing = new Set(kept.map((n) => n.id));
        const toAdd = fresh.filter((n) => !existing.has(n.id));
        return [...toAdd, ...kept];
      });
    } catch {
      // Im lặng khi mất mạng tạm thời
    }
  }, [user?.role]);

  useEffect(() => {
    if (user?.role !== 'admin') {
      setNotices([]);
      setPendingCount(0);
      return undefined;
    }
    checkPending();
    const timer = setInterval(checkPending, 5000);
    const onFocus = () => checkPending();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [user?.role, checkPending]);

  const dismissNotice = (id) => {
    dismissedIdsRef.current.add(id);
    setNotices((curr) => curr.filter((n) => n.id !== id));
    window.dispatchEvent(new Event('knsv:admin-posts-reload'));
  };

  return { notices, pendingCount, dismissNotice };
}
