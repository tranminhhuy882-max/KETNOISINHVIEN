import { JoinRequest, Post, Trip, User } from '../models/index.js';
import { LIMITS } from '../../shared/constants.js';
import { bad, fmtVN, notFound, sameId, text, toDepartAt } from '../services/common.js';
import { notifyBetween } from '../services/conversationService.js';
import { AUTHOR_FIELDS, publicUser } from '../services/userService.js';
import { MAX_DETOUR_METERS } from '../services/mapService.js';
import { assertNoTripConflict } from '../services/scheduleService.js';

const POST_FIELDS = 'type from to fromPoint toPoint distanceMeters date time departAt cost vehicle status author';

export async function listSent(req, res) {
  const list = await JoinRequest.find({ sender: req.user._id })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('post', POST_FIELDS)
    .populate('receiver', AUTHOR_FIELDS)
    .lean();
  res.json({ requests: list.map((r) => ({ ...r, receiver: publicUser(r.receiver) })) });
}

export async function listReceived(req, res) {
  const list = await JoinRequest.find({ receiver: req.user._id })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('post', POST_FIELDS)
    .populate('sender', AUTHOR_FIELDS)
    .lean();
  res.json({ requests: list.map((r) => ({ ...r, sender: publicUser(r.sender) })) });
}

export async function createRequest(req, res) {
  const post = await Post.findById(req.body?.postId);
  if (!post || post.status === 'removed' || post.moderation !== 'approved') {
    throw notFound('Không tìm thấy tin');
  }
  if (sameId(post.author, req.user)) throw bad('Bạn không thể gửi đề nghị cho tin của chính mình');
  if (post.status !== 'open') throw bad('Tin này đã đủ người, đã đóng hoặc tạm ẩn');
  const cutoffMs = 10 * 60 * 1000;
  if (post.departAt <= new Date()) throw bad('Chuyến đi đã qua giờ khởi hành và tự động đóng');
  if (post.departAt.getTime() - Date.now() < cutoffMs) {
    throw bad('Chuyến đi sắp khởi hành (còn dưới 10 phút), đã ngừng nhận kết nối mới.');
  }
  const owner = await User.findById(post.author);
  if (!owner || owner.status !== 'active') throw bad('Người đăng tin không còn hoạt động');
  const existing = await JoinRequest.findOne({
    post: post._id,
    sender: req.user._id,
    status: { $in: ['pending', 'accepted'] },
  });
  if (existing) throw bad('Bạn đã gửi đề nghị cho tin này rồi');
  await assertNoTripConflict(req.user._id, post.departAt, 'Bạn');

  const rawPickup = req.body?.pickupPoint;
  let pickupPoint;
  if (
    rawPickup &&
    typeof rawPickup === 'object' &&
    Number.isFinite(Number(rawPickup.latitude)) &&
    Number.isFinite(Number(rawPickup.longitude))
  ) {
    pickupPoint = {
      latitude: Math.round(Number(rawPickup.latitude) * 1e6) / 1e6,
      longitude: Math.round(Number(rawPickup.longitude) * 1e6) / 1e6,
    };
  }
  const optNum = (v) =>
    v !== undefined && v !== null && Number.isFinite(Number(v)) ? Math.max(0, Math.round(Number(v))) : null;
  const detourMeters = optNum(req.body?.detourMeters);
  const detourSeconds = optNum(req.body?.detourSeconds);
  const leg1DistanceMeters = optNum(req.body?.leg1DistanceMeters);
  const leg1DurationSeconds = optNum(req.body?.leg1DurationSeconds);
  const leg2DistanceMeters = optNum(req.body?.leg2DistanceMeters);
  const leg2DurationSeconds = optNum(req.body?.leg2DurationSeconds);

  if (detourMeters !== null && detourMeters > MAX_DETOUR_METERS) {
    throw bad('Điểm đón lệch tuyến quá 2 km (không thuận đường). Vui lòng chọn điểm đón gần tuyến đường hơn.');
  }

  const request = await JoinRequest.create({
    post: post._id,
    sender: req.user._id,
    receiver: post.author,
    message: text(req.body?.message, LIMITS.requestMessageMax),
    pickupPoint,
    pickupAddress: text(req.body?.pickupAddress, 300),
    detourMeters,
    detourSeconds,
    leg1DistanceMeters,
    leg1DurationSeconds,
    leg2DistanceMeters,
    leg2DurationSeconds,
  });
  res.status(201).json({ request });
}

async function loadPendingFor(req, field) {
  const r = await JoinRequest.findById(req.params.id);
  if (!r || !sameId(r[field], req.user)) throw notFound('Không tìm thấy đề nghị');
  if (r.status !== 'pending') throw bad('Đề nghị này đã được xử lý');
  return r;
}

export async function withdrawRequest(req, res) {
  const r = await loadPendingFor(req, 'sender');
  r.status = 'withdrawn';
  await r.save();
  res.json({ request: r });
}

export async function rejectRequest(req, res) {
  const r = await loadPendingFor(req, 'receiver');
  r.status = 'rejected';
  await r.save();
  res.json({ request: r });
}

export async function acceptRequest(req, res) {
  const r = await loadPendingFor(req, 'receiver');
  const sender = await User.findById(r.sender);
  if (!sender || sender.status !== 'active') throw bad('Tài khoản người gửi không còn hoạt động');
  const current = await Post.findById(r.post);
  if (!current || current.departAt <= new Date()) throw bad('Chuyến đi đã qua giờ khởi hành');
  await assertNoTripConflict(current.author, current.departAt, 'Bạn', { excludePostId: current._id });
  await assertNoTripConflict(r.sender, current.departAt, 'Người gửi đề nghị', { excludePostId: current._id });

  const post = await Post.findOneAndUpdate({ _id: r.post, status: 'open' }, { status: 'full' }, { new: true });
  if (!post) throw bad('Tin đã đủ người hoặc không còn mở');

  r.status = 'accepted';
  await r.save();
  const isRidePost = post.type === 'ride';
  let targetArrivalAt = null;
  if (post.targetArrivalTime) {
    targetArrivalAt = toDepartAt(post.date, post.targetArrivalTime);
  }
  if (!targetArrivalAt) {
    const estSec =
      r.leg1DurationSeconds != null && r.leg2DurationSeconds != null
        ? r.leg1DurationSeconds + r.leg2DurationSeconds
        : post.durationSeconds ?? 900;
    // Mặc định giờ cần có mặt = giờ xuất phát + thời gian chạy dự kiến + 10 phút đệm chờ đón
    targetArrivalAt = new Date(post.departAt.getTime() + (estSec + 600) * 1000);
  }

  const trip = await Trip.create({
    post: post._id,
    request: r._id,
    driver: isRidePost ? post.author : r.sender,
    passenger: isRidePost ? r.sender : post.author,
    from: post.from,
    to: post.to,
    pickupPoint: r.pickupPoint?.latitude != null ? r.pickupPoint : undefined,
    pickupAddress: r.pickupAddress || '',
    detourMeters: r.detourMeters ?? null,
    leg1DistanceMeters: r.leg1DistanceMeters ?? null,
    leg1DurationSeconds: r.leg1DurationSeconds ?? null,
    leg2DistanceMeters: r.leg2DistanceMeters ?? null,
    leg2DurationSeconds: r.leg2DurationSeconds ?? null,
    departAt: post.departAt,
    targetArrivalAt,
    cost: post.cost,
  });
  await JoinRequest.updateMany({ post: post._id, status: 'pending', _id: { $ne: r._id } }, { status: 'rejected' });
  const conv = await notifyBetween(
    post.author,
    r.sender,
    `Lịch đi chung đã được xác nhận: ${post.from} → ${post.to}, ${fmtVN(post.departAt)}. Hãy thống nhất điểm hẹn cụ thể tại đây.`,
  );
  res.json({ trip, conversationId: conv._id });
}
