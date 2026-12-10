import { Post, Review, Trip } from '../models/index.js';
import { bad, conflict, fmtVN, notFound, sameId, text } from '../services/common.js';
import { notifyBetween } from '../services/conversationService.js';
import { saveCancelProofImage } from '../services/imageService.js';
import { AUTHOR_FIELDS, publicUser } from '../services/userService.js';
import { validateCancelReason, validateReview } from '../validators/interactionValidator.js';

const AUTO_COMPLETE_AFTER_MS = 2 * 60 * 60 * 1000; // 2 giờ sau giờ khởi hành
const LATE_CANCEL_WINDOW_MS = 30 * 60 * 1000; // 30 phút trước giờ khởi hành

export async function autoCompleteOverdueTrips() {
  const cutoff = new Date(Date.now() - AUTO_COMPLETE_AFTER_MS);
  const overdue = await Trip.find({ status: 'confirmed', departAt: { $lte: cutoff } }).select('_id post').lean();
  if (!overdue.length) return;
  const now = new Date();
  await Trip.updateMany(
    { _id: { $in: overdue.map((t) => t._id) }, status: 'confirmed' },
    { $set: { status: 'completed', autoCompleted: true, completedAt: now } },
  );
  await Post.updateMany({ _id: { $in: overdue.map((t) => t.post) }, status: 'full' }, { $set: { status: 'closed' } });
}

async function loadTrip(req) {
  const trip = await Trip.findById(req.params.id);
  if (!trip || !(sameId(trip.driver, req.user) || sameId(trip.passenger, req.user))) {
    throw notFound('Không tìm thấy lịch');
  }
  return trip;
}

const otherOf = (trip, user) => (sameId(trip.driver, user) ? trip.passenger : trip.driver);

export async function listTrips(req, res) {
  await autoCompleteOverdueTrips();
  const me = req.user._id;
  const trips = await Trip.find({ $or: [{ driver: me }, { passenger: me }] })
    .sort({ departAt: -1 })
    .limit(100)
    .populate('driver', AUTHOR_FIELDS)
    .populate('passenger', AUTHOR_FIELDS)
    .lean();
  const reviewed = await Review.find({ reviewer: me, trip: { $in: trips.map((t) => t._id) } })
    .select('trip')
    .lean();
  const set = new Set(reviewed.map((r) => String(r.trip)));
  res.json({
    trips: trips.map((t) => ({
      ...t,
      driver: publicUser(t.driver),
      passenger: publicUser(t.passenger),
      role: sameId(t.driver, req.user) ? 'driver' : 'passenger',
      reviewed: set.has(String(t._id)),
    })),
  });
}

export async function reportLate(req, res) {
  const trip = await loadTrip(req);
  if (trip.status !== 'confirmed') throw bad('Chỉ báo đến trễ cho lịch đang xác nhận');
  const minutes = Number(req.body?.minutes);
  if (![5, 10, 15].includes(minutes)) {
    throw bad('Chọn mức trễ hợp lệ: 5, 10 hoặc 15 phút');
  }
  const note = text(req.body?.note, 200);
  trip.lateNotice = {
    minutes,
    note,
    reportedBy: req.user._id,
    reportedAt: new Date(),
    status: 'pending',
    respondedAt: null,
  };
  await trip.save();
  await notifyBetween(
    req.user._id,
    otherOf(trip, req.user),
    `${req.user.name} xin đến trễ khoảng ${minutes} phút cho chuyến ${trip.from} → ${trip.to}.${note ? ` Ghi chú: ${note}` : ''} Vào mục Lịch của tôi để xác nhận đồng ý chờ hoặc từ chối.`,
  );
  res.json({ trip });
}

export async function respondLate(req, res) {
  const trip = await loadTrip(req);
  if (trip.status !== 'confirmed') throw bad('Chuyến đi không còn ở trạng thái xác nhận');
  if (!trip.lateNotice?.reportedAt || trip.lateNotice.status !== 'pending') {
    throw bad('Không có yêu cầu báo trễ nào đang chờ xác nhận');
  }
  if (sameId(trip.lateNotice.reportedBy, req.user)) {
    throw bad('Bạn không thể tự xác nhận yêu cầu báo trễ của chính mình');
  }
  const decision = req.body?.decision;
  if (!['accepted', 'rejected'].includes(decision)) {
    throw bad('Quyết định không hợp lệ');
  }
  trip.lateNotice.status = decision;
  trip.lateNotice.respondedAt = new Date();
  await trip.save();
  await notifyBetween(
    req.user._id,
    trip.lateNotice.reportedBy,
    decision === 'accepted'
      ? `${req.user.name} đã ĐỒNG Ý CHỜ thêm ${trip.lateNotice.minutes} phút cho chuyến ${trip.from} → ${trip.to}.`
      : `${req.user.name} KHÔNG THỂ CHỜ thêm ${trip.lateNotice.minutes} phút cho chuyến ${trip.from} → ${trip.to}. Hai bên vui lòng trao đổi lại hoặc hủy lịch sớm.`,
  );
  res.json({ trip });
}

export async function cancelTrip(req, res) {
  const trip = await loadTrip(req);
  if (trip.status !== 'confirmed') throw bad('Chỉ hủy được lịch đang xác nhận');
  const reason = validateCancelReason(req.body);
  const requestedType = req.body?.cancelType === 'no_show' ? 'no_show' : 'normal';

  let cancelType = requestedType;
  let cancelProofImage = '';
  const now = new Date();

  if (requestedType === 'no_show') {
    if (!req.file) {
      throw bad('Vui lòng tải ảnh chụp minh chứng tại điểm đón khi hủy do đối phương không đến.');
    }
    cancelProofImage = await saveCancelProofImage(req.file.buffer, trip._id);
  } else {
    const msBeforeDepart = trip.departAt.getTime() - now.getTime();
    if (msBeforeDepart < LATE_CANCEL_WINDOW_MS) {
      cancelType = 'late_cancel';
    }
  }

  Object.assign(trip, {
    status: 'cancelled',
    cancelType,
    cancelReason: reason,
    cancelProofImage,
    cancelledBy: req.user._id,
    cancelledAt: now,
  });
  await trip.save();

  const post = await Post.findById(trip.post);
  if (post && post.status === 'full') {
    post.status = post.departAt > new Date() ? 'open' : 'closed';
    await post.save();
  }

  const prefix =
    cancelType === 'no_show'
      ? `${req.user.name} đã hủy lịch do không thấy đối phương tại điểm đón (có ảnh minh chứng)`
      : cancelType === 'late_cancel'
        ? `${req.user.name} đã hủy sát giờ (< 30 phút)`
        : `${req.user.name} đã hủy lịch đi chung`;

  await notifyBetween(
    req.user._id,
    otherOf(trip, req.user),
    `${prefix}: ${trip.from} → ${trip.to} (${fmtVN(trip.departAt)}). Lý do: ${reason}`,
  );
  res.json({ trip });
}

export async function completeTrip(req, res) {
  const trip = await loadTrip(req);
  if (trip.status !== 'confirmed') throw bad('Lịch không ở trạng thái đã xác nhận');
  if (trip.departAt > new Date()) throw bad('Chỉ xác nhận hoàn tất sau giờ khởi hành');
  Object.assign(trip, { status: 'completed', autoCompleted: false, completedAt: new Date() });
  await trip.save();
  await Post.updateOne({ _id: trip.post }, { status: 'closed' });
  res.json({ trip });
}

export async function reviewTrip(req, res) {
  const trip = await loadTrip(req);
  if (trip.status !== 'completed') throw bad('Chỉ đánh giá sau khi lịch đi đã hoàn tất');
  const { rating, comment } = validateReview(req.body);
  try {
    const review = await Review.create({
      trip: trip._id,
      reviewer: req.user._id,
      reviewee: otherOf(trip, req.user),
      rating,
      comment,
    });
    res.status(201).json({ review });
  } catch (e) {
    if (e.code === 11000) throw conflict('Bạn đã đánh giá lịch này rồi');
    throw e;
  }
}
