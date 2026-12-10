import { Post, Report, Trip, User } from '../models/index.js';
import { bad, notFound, sameId } from '../services/common.js';
import { validateReport } from '../validators/interactionValidator.js';

export async function createReport(req, res) {
  const data = validateReport(req.body);
  let post = null;
  if (data.postId) {
    post = await Post.findById(data.postId);
    if (!post) throw notFound('Không tìm thấy tin');
  }
  let trip = null;
  if (data.tripId) {
    trip = await Trip.findById(data.tripId);
    if (!trip || !(sameId(trip.driver, req.user) || sameId(trip.passenger, req.user))) {
      throw notFound('Không tìm thấy lịch');
    }
  }
  const targetId = data.targetUserId || post?.author;
  const target = targetId ? await User.findById(targetId) : null;
  if (!target) throw notFound('Không tìm thấy người bị báo cáo');
  if (sameId(target, req.user)) throw bad('Không thể tự báo cáo chính mình');
  const dup = await Report.exists({
    reporter: req.user._id,
    targetUser: target._id,
    targetPost: post?._id ?? null,
    status: 'pending',
  });
  if (dup) throw bad('Bạn đã báo cáo trường hợp này, quản trị viên đang xử lý');
  const report = await Report.create({
    reporter: req.user._id,
    targetUser: target._id,
    targetPost: post?._id,
    trip: trip?._id,
    reason: data.reason,
    details: data.details,
  });
  res.status(201).json({ report });
}
