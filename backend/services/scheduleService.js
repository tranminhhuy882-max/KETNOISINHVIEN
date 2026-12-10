import { Post, Trip } from '../models/index.js';
import { fmtVN } from './common.js';

export const CONFLICT_WINDOW_MINUTES = 30;
const CONFLICT_WINDOW_MS = CONFLICT_WINDOW_MINUTES * 60 * 1000;

function conflictError(message) {
  const err = new Error(message);
  err.status = 409;
  return err;
}

function windowFor(departAt) {
  const ms = new Date(departAt).getTime();
  return {
    start: new Date(ms - CONFLICT_WINDOW_MS),
    end: new Date(ms + CONFLICT_WINDOW_MS),
  };
}

export async function assertNoScheduleConflict(userId, departAt, { excludePostId = null } = {}) {
  const { start, end } = windowFor(departAt);

  const postQuery = {
    author: userId,
    status: { $in: ['open', 'full'] },
    moderation: { $ne: 'rejected' },
    departAt: { $gte: start, $lte: end },
  };
  if (excludePostId) postQuery._id = { $ne: excludePostId };

  const existingPost = await Post.findOne(postQuery).lean();
  if (existingPost) {
    throw conflictError(
      `Bạn đã có tin đăng lúc ${fmtVN(existingPost.departAt)} (${existingPost.from} → ${existingPost.to}). Các chuyến phải cách nhau ít nhất ${CONFLICT_WINDOW_MINUTES} phút để tránh trùng lịch.`,
    );
  }

  await assertNoTripConflict(userId, departAt, 'Bạn', { excludePostId });
}

export async function assertNoTripConflict(userId, departAt, subject = 'Bạn', { excludePostId = null } = {}) {
  const { start, end } = windowFor(departAt);
  const tripQuery = {
    status: 'confirmed',
    $or: [{ driver: userId }, { passenger: userId }],
    departAt: { $gte: start, $lte: end },
  };
  if (excludePostId) tripQuery.post = { $ne: excludePostId };

  const existingTrip = await Trip.findOne(tripQuery).lean();
  if (existingTrip) {
    throw conflictError(
      `${subject} đã có lịch đi chung lúc ${fmtVN(existingTrip.departAt)} (${existingTrip.from} → ${existingTrip.to}). Các chuyến phải cách nhau ít nhất ${CONFLICT_WINDOW_MINUTES} phút để tránh trùng lịch.`,
    );
  }
}
