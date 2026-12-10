import { useCallback, useEffect, useRef, useState } from 'react';
import { postService, requestService, tripService, userService } from '../services/api.js';
import { REPORT_REASONS } from '../constants/index.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../utils/format.js';

const STORAGE_PREFIX = 'knsv_post_mod_v1_';
const REQ_STORAGE_PREFIX = 'knsv_req_state_v1_';
const TRIP_STORAGE_PREFIX = 'knsv_trip_state_v1_';
const WARN_STORAGE_PREFIX = 'knsv_warn_seen_v1_';

function readJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}

export function rememberPendingPost(userId, post) {
  if (!userId || !post?._id) return;
  const key = `${STORAGE_PREFIX}${userId}`;
  const map = readJson(key);
  map[post._id] = post.moderation || 'pending';
  writeJson(key, map);
}

export function usePostApprovalNotice(user) {
  const toast = useToast();
  const [notices, setNotices] = useState([]);
  const [pendingReceivedCount, setPendingReceivedCount] = useState(0);
  const dismissedIdsRef = useRef(new Set());
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const checkUpdates = useCallback(async () => {
    if (!user?._id) return;
    try {
      const [mineRes, recvRes, sentRes, tripsRes, warnRes] = await Promise.all([
        postService.mine(),
        requestService.received(),
        requestService.sent(),
        tripService.list(),
        userService.warnings(),
      ]);

      const posts = mineRes?.posts || [];
      const removedPosts = mineRes?.removedPosts || [];
      const received = recvRes?.requests || [];
      const sent = sentRes?.requests || [];
      const trips = tripsRes?.trips || [];
      const warnings = warnRes?.warnings || [];

      const pendingIncoming = received.filter((r) => r.status === 'pending');
      setPendingReceivedCount(pendingIncoming.length);

      const postKey = `${STORAGE_PREFIX}${user._id}`;
      const prevPosts = readJson(postKey);
      const nextPosts = { ...prevPosts };

      const reqKey = `${REQ_STORAGE_PREFIX}${user._id}`;
      const prevReqs = readJson(reqKey);
      const nextReqs = { ...prevReqs };

      const tripKey = `${TRIP_STORAGE_PREFIX}${user._id}`;
      const prevTrips = readJson(tripKey);
      const nextTrips = { ...prevTrips };

      const warnKey = `${WARN_STORAGE_PREFIX}${user._id}`;
      const seenWarns = readJson(warnKey);

      const fresh = [];

      // 1. Thông báo duyệt / từ chối tin từ Admin
      for (const p of posts) {
        const oldStatus = prevPosts[p._id];
        if (oldStatus === 'pending' && p.moderation === 'approved') {
          fresh.push({
            id: `post-${p._id}-approved`,
            kind: 'approved',
            title: 'Tin của bạn đã được duyệt!',
            detail: `Tuyến "${p.from} → ${p.to}" (${p.time} · ${formatDate(p.date)}) đã được quản trị viên duyệt và hiển thị công khai.`,
            link: `/posts/${p._id}`,
            cta: 'Xem tin',
          });
          toastRef.current.ok(`Tin "${p.from} → ${p.to}" của bạn đã được duyệt!`);
        } else if (oldStatus === 'pending' && p.moderation === 'rejected') {
          fresh.push({
            id: `post-${p._id}-rejected`,
            kind: 'rejected',
            title: 'Tin của bạn chưa được duyệt',
            detail: `Tuyến "${p.from} → ${p.to}" bị từ chối.${p.moderationNote ? ` Lý do: ${p.moderationNote}` : ''}`,
            link: `/posts/${p._id}`,
            cta: 'Xem tin',
          });
          toastRef.current.error(`Tin "${p.from} → ${p.to}" chưa được duyệt.`);
        }
        nextPosts[p._id] = p.moderation;
      }

      // 1b. Thông báo tin bị quản trị viên gỡ
      for (const rp of removedPosts) {
        const oldStatus = prevPosts[rp._id];
        if (oldStatus && oldStatus !== 'removed') {
          fresh.push({
            id: `post-${rp._id}-removed`,
            kind: 'rejected',
            title: 'Tin của bạn đã bị quản trị viên gỡ',
            detail: `Tuyến "${rp.from} → ${rp.to}" (${rp.time} · ${formatDate(rp.date)}) đã bị gỡ.${
              rp.moderationNote ? ` Lý do: ${rp.moderationNote}` : ''
            }`,
            link: '/my-posts',
            cta: 'Xem tin của tôi',
          });
          toastRef.current.error(`Tin "${rp.from} → ${rp.to}" đã bị gỡ.`);
        }
        nextPosts[rp._id] = 'removed';
      }

      // 1c. Thông báo lịch đi chung bị hủy hoặc đối phương báo đến trễ
      for (const t of trips) {
        const oldStatus = prevTrips[t._id];
        if (oldStatus === 'confirmed' && t.status === 'cancelled') {
          fresh.push({
            id: `trip-${t._id}-cancelled`,
            kind: 'rejected',
            title:
              t.cancelType === 'no_show'
                ? 'Chuyến bị hủy do không có mặt tại điểm đón'
                : 'Lịch đi chung của bạn đã bị hủy',
            detail: `Chuyến "${t.from} → ${t.to}" đã bị hủy.${t.cancelReason ? ` Lý do: ${t.cancelReason}` : ''}`,
            link: '/trips',
            cta: 'Xem lịch của tôi',
          });
          toastRef.current.error(`Chuyến "${t.from} → ${t.to}" đã bị hủy.`);
        }
        nextTrips[t._id] = t.status;

        const lateAt = t.lateNotice?.reportedAt;
        const lateBy = t.lateNotice?.reportedBy;
        const lateStatus = t.lateNotice?.status || 'pending';
        const lateRespAt = t.lateNotice?.respondedAt;
        const lateKey = `late_${t._id}`;
        const lateRespKey = `late_resp_${t._id}`;

        // Người nhận nhận được yêu cầu xin đến trễ
        if (lateAt && lateBy && String(lateBy) !== String(user._id) && prevTrips[lateKey] !== lateAt) {
          fresh.push({
            id: `trip-${t._id}-late-${lateAt}`,
            kind: 'approved',
            title: `Đối phương xin đến trễ khoảng ${t.lateNotice.minutes} phút`,
            detail: `Chuyến "${t.from} → ${t.to}".${t.lateNotice.note ? ` Lời nhắn: "${t.lateNotice.note}".` : ''} Vào Lịch của tôi để xác nhận bạn có đồng ý chờ không.`,
            link: '/trips',
            cta: 'Xác nhận trong Lịch của tôi',
          });
          toastRef.current.ok(`Đối phương xin trễ ${t.lateNotice.minutes} phút.`);
        }
        if (lateAt) nextTrips[lateKey] = lateAt;

        // Người báo trễ nhận được phản hồi Đồng ý chờ / Không thể chờ
        if (
          lateRespAt &&
          lateBy &&
          String(lateBy) === String(user._id) &&
          lateStatus !== 'pending' &&
          prevTrips[lateRespKey] !== lateRespAt
        ) {
          const ok = lateStatus === 'accepted';
          fresh.push({
            id: `trip-${t._id}-late-resp-${lateRespAt}`,
            kind: ok ? 'approved' : 'rejected',
            title: ok
              ? `Đối phương đã đồng ý chờ thêm ${t.lateNotice.minutes} phút!`
              : 'Đối phương không thể chờ thêm',
            detail: ok
              ? `Chuyến "${t.from} → ${t.to}" vẫn được giữ. Bạn hãy cố gắng đến điểm đón sớm nhất có thể nhé.`
              : `Chuyến "${t.from} → ${t.to}" — đối phương không thể chờ thêm ${t.lateNotice.minutes} phút. Hai bên vui lòng nhắn tin hoặc hủy lịch sớm.`,
            link: '/trips',
            cta: 'Xem lịch của tôi',
          });
        }
        if (lateRespAt) nextTrips[lateRespKey] = lateRespAt;
      }

      // 1d. Cảnh báo từ Quản trị viên (từ báo cáo vi phạm chọn "Nhắc nhở")
      for (const w of warnings) {
        const noticeId = `warn-${w._id}`;
        if (!seenWarns[w._id] && !dismissedIdsRef.current.has(noticeId)) {
          fresh.push({
            id: noticeId,
            warnId: w._id,
            kind: 'rejected',
            title: 'Cảnh báo từ Quản trị viên',
            detail: `Tài khoản của bạn nhận cảnh báo vi phạm (${REPORT_REASONS[w.reason] || w.reason}).${
              w.adminNote
                ? ` Nội dung nhắc nhở: "${w.adminNote}".`
                : ' Vui lòng tuân thủ quy định cộng đồng để tránh bị khóa tài khoản.'
            }`,
            link: '/messages',
            cta: 'Xem tin nhắn',
          });
          toastRef.current.error('Bạn vừa nhận một cảnh báo từ Quản trị viên!');
        }
      }

      // 2. Thông báo đề nghị kết nối MỚI gửi tới mình (hiển thị banner cho tới khi xử lý hoặc đóng)
      for (const r of pendingIncoming) {
        const noticeId = `recv-${r._id}-pending`;
        if (!prevReqs[`recv_${r._id}`]) {
          toastRef.current.ok(`${r.sender?.name || 'Một sinh viên'} vừa gửi đề nghị kết nối chuyến đi!`);
        }
        if (!dismissedIdsRef.current.has(noticeId)) {
          const actionText = r.post?.type === 'ride' ? 'muốn đi chuyến của bạn' : 'muốn nhận chở chuyến của bạn';
          const pickupText = r.pickupAddress
            ? ` Điểm đón (✕): "${r.pickupAddress}"${
                r.detourMeters != null
                  ? ` (${r.detourMeters <= 500 ? 'Thuận đường' : 'Đi vòng thêm'} +${(r.detourMeters / 1000).toFixed(2)} km)`
                  : ''
              }.`
            : '';
          fresh.push({
            id: noticeId,
            kind: 'approved',
            title: `${r.sender?.name || 'Một sinh viên'} ${actionText}!`,
            detail: `Tuyến "${r.post?.from} → ${r.post?.to}" (${r.post?.time} · ${formatDate(r.post?.date)}).${pickupText}${
              r.message ? ` Lời nhắn: "${r.message}"` : ''
            } Bạn có đồng ý đón không?`,
            link: '/trips',
            cta: 'Xem điểm đón & Xác nhận',
          });
        }
        nextReqs[`recv_${r._id}`] = 'pending';
      }

      // 3. Thông báo đề nghị mình gửi đi đã được chủ tin Chấp nhận / Từ chối
      for (const r of sent) {
        const key = `sent_${r._id}`;
        const oldStatus = prevReqs[key];
        if (oldStatus === 'pending' && r.status === 'accepted') {
          fresh.push({
            id: `sent-${r._id}-accepted`,
            kind: 'approved',
            title: 'Đề nghị kết nối đã được chấp nhận!',
            detail: `${r.receiver?.name || 'Chủ tin'} đã xác nhận chuyến "${r.post?.from} → ${r.post?.to}". Lịch đi chung đã được tạo.`,
            link: '/trips',
            cta: 'Xem lịch của tôi',
          });
          toastRef.current.ok(`Chuyến "${r.post?.from} → ${r.post?.to}" đã được xác nhận!`);
        } else if (oldStatus === 'pending' && r.status === 'rejected') {
          fresh.push({
            id: `sent-${r._id}-rejected`,
            kind: 'rejected',
            title: 'Đề nghị kết nối chưa được chấp nhận',
            detail: `${r.receiver?.name || 'Chủ tin'} đã từ chối đề nghị cho tuyến "${r.post?.from} → ${r.post?.to}".`,
            link: '/',
            cta: 'Tìm chuyến khác',
          });
        }
        nextReqs[key] = r.status;
      }

      writeJson(postKey, nextPosts);
      writeJson(reqKey, nextReqs);
      writeJson(tripKey, nextTrips);

      // Gỡ các banner recv-pending đã không còn pending nữa + thêm banner mới
      const activePendingIds = new Set(pendingIncoming.map((r) => `recv-${r._id}-pending`));
      setNotices((curr) => {
        const kept = curr.filter((n) => !n.id.startsWith('recv-') || activePendingIds.has(n.id));
        const existingIds = new Set(kept.map((x) => x.id));
        const toAdd = fresh.filter((x) => !existingIds.has(x.id));
        return [...toAdd, ...kept];
      });
    } catch {
      // Im lặng khi mất mạng tạm thời
    }
  }, [user?._id]);

  useEffect(() => {
    if (!user?._id) {
      setNotices([]);
      setPendingReceivedCount(0);
      dismissedIdsRef.current.clear();
      return;
    }
    checkUpdates();
    const timer = setInterval(checkUpdates, 5000);
    const onFocus = () => checkUpdates();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [user?._id, checkUpdates]);

  const dismissNotice = (id) => {
    dismissedIdsRef.current.add(id);
    if (user?._id && id.startsWith('warn-')) {
      const warnId = id.slice(5);
      const warnKey = `${WARN_STORAGE_PREFIX}${user._id}`;
      const seen = readJson(warnKey);
      seen[warnId] = true;
      writeJson(warnKey, seen);
    }
    setNotices((curr) => curr.filter((n) => n.id !== id));
  };

  return { notices, pendingReceivedCount, dismissNotice, refreshNotices: checkUpdates };
}
