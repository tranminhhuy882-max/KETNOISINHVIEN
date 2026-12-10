import { LIMITS, REPORT_REASONS } from '../../shared/constants.js';
import { bad, text } from '../services/common.js';

export function validateCancelReason(body) {
  const reason = text(body?.reason, 300);
  if (reason.length < LIMITS.reasonMin) throw bad(`Vui lòng nhập lý do hủy (ít nhất ${LIMITS.reasonMin} ký tự)`);
  return reason;
}

export function validateReview(body) {
  const rating = Number(body?.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw bad('Số sao phải từ 1 đến 5');
  return { rating, comment: text(body?.comment, LIMITS.noteMax) };
}

export function validateReport(body) {
  const b = body ?? {};
  if (!Object.keys(REPORT_REASONS).includes(b.reason)) throw bad('Vui lòng chọn lý do báo cáo');
  return {
    reason: b.reason,
    details: text(b.details, 1000),
    targetUserId: b.targetUserId || null,
    postId: b.postId || null,
    tripId: b.tripId || null,
  };
}
