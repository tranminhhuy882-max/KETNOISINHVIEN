import { JoinRequest, Post, Report, Trip, User } from '../models/index.js';
import { adminRemovePost, lockUserAccount, unlockUserAccount } from '../services/adminService.js';
import { notifyBetween } from '../services/conversationService.js';
import { bad, escapeRegex, notFound, text, vnDate } from '../services/common.js';
import { AUTHOR_FIELDS, publicUser, selfUser } from '../services/userService.js';

export async function getStats(req, res) {
  const sevenDaysAgo = new Date(Date.now() - 7 * 86400e3);
  const [
    users,
    locked,
    pendingPosts,
    openPosts,
    ridePosts,
    requestPosts,
    trips,
    completedTrips,
    cancelledTrips,
    pendingReports,
    recentPosts,
    recentTrips,
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ status: 'locked' }),
    Post.countDocuments({ moderation: 'pending', status: { $ne: 'removed' } }),
    Post.countDocuments({ moderation: 'approved', status: 'open', departAt: { $gt: new Date() } }),
    Post.countDocuments({ type: 'ride', status: { $ne: 'removed' } }),
    Post.countDocuments({ type: 'request', status: { $ne: 'removed' } }),
    Trip.countDocuments(),
    Trip.countDocuments({ status: 'completed' }),
    Trip.countDocuments({ status: 'cancelled' }),
    Report.countDocuments({ status: 'pending' }),
    Post.find({ createdAt: { $gte: sevenDaysAgo } }).select('createdAt').lean(),
    Trip.find({ createdAt: { $gte: sevenDaysAgo } }).select('createdAt').lean(),
  ]);

  const toDay = (d) => new Date(new Date(d).getTime() + 7 * 3600e3).toISOString().slice(0, 10);
  const postByDay = {};
  const tripByDay = {};
  for (const p of recentPosts) postByDay[toDay(p.createdAt)] = (postByDay[toDay(p.createdAt)] || 0) + 1;
  for (const t of recentTrips) tripByDay[toDay(t.createdAt)] = (tripByDay[toDay(t.createdAt)] || 0) + 1;

  const last7Days = [];
  for (let i = -6; i <= 0; i++) {
    const date = vnDate(i);
    last7Days.push({ date, posts: postByDay[date] || 0, trips: tripByDay[date] || 0 });
  }

  res.json({
    users,
    locked,
    pendingPosts,
    openPosts,
    trips,
    completedTrips,
    cancelledTrips,
    pendingReports,
    postsByType: { ride: ridePosts, request: requestPosts },
    last7Days,
  });
}

export async function listPosts(req, res) {
  const moderation = ['pending', 'approved', 'rejected'].includes(req.query.moderation)
    ? req.query.moderation
    : 'pending';
  const posts = await Post.find({ moderation, status: { $ne: 'removed' } })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('author', `${AUTHOR_FIELDS} email`)
    .lean();
  res.json({
    posts: posts.map((p) => ({
      ...p,
      author: p.author ? { ...publicUser(p.author), email: p.author.email } : null,
    })),
  });
}

export async function moderatePost(req, res) {
  const post = await Post.findById(req.params.id);
  if (!post || post.status === 'removed') throw notFound('Không tìm thấy tin');
  const decision = req.body?.decision;
  if (!['approved', 'rejected'].includes(decision)) throw bad('Quyết định không hợp lệ');
  post.moderation = decision;
  post.moderationNote = text(req.body?.note, 300);
  await post.save();
  if (decision === 'rejected') {
    await JoinRequest.updateMany({ post: post._id, status: 'pending' }, { status: 'rejected' });
  }
  res.json({ post });
}

export async function removePost(req, res) {
  const post = await Post.findById(req.params.id);
  if (!post || post.status === 'removed') throw notFound('Không tìm thấy tin');
  await adminRemovePost(post, text(req.body?.note, 300));
  res.json({ ok: true });
}

export async function listUsers(req, res) {
  const q = {};
  const s = text(req.query.q, 80);
  if (s) {
    q.$or = [
      { name: { $regex: escapeRegex(s), $options: 'i' } },
      { email: { $regex: escapeRegex(s), $options: 'i' } },
    ];
  }
  if (['active', 'locked'].includes(req.query.status)) q.status = req.query.status;
  const users = await User.find(q).sort({ createdAt: -1 }).limit(200);
  res.json({ users: users.map((u) => ({ ...selfUser(u), lockReason: u.lockReason })) });
}

export async function updateUserStatus(req, res) {
  const user = await User.findById(req.params.id);
  if (!user) throw notFound('Không tìm thấy người dùng');
  const status = req.body?.status;
  if (!['active', 'locked'].includes(status)) throw bad('Trạng thái không hợp lệ');
  if (status === 'locked') {
    await lockUserAccount(user, text(req.body?.reason, 300), req.user);
  } else {
    await unlockUserAccount(user);
  }
  res.json({ user: { ...selfUser(user), lockReason: user.lockReason } });
}

export async function listReports(req, res) {
  const status = ['pending', 'resolved', 'dismissed'].includes(req.query.status)
    ? req.query.status
    : 'pending';
  const reports = await Report.find({ status })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('reporter', 'name email')
    .populate('targetUser', 'name email status')
    .populate('targetPost', 'type from to date time status')
    .populate('handledBy', 'name')
    .lean();
  res.json({ reports });
}

export async function resolveReport(req, res) {
  const report = await Report.findById(req.params.id);
  if (!report) throw notFound('Không tìm thấy báo cáo');
  if (report.status !== 'pending') throw bad('Báo cáo đã được xử lý');
  const action = req.body?.action;
  if (!['dismiss', 'warn', 'lock_user', 'remove_post'].includes(action)) throw bad('Hành động không hợp lệ');
  const note = text(req.body?.note, 300);

  if (action === 'lock_user') {
    const user = await User.findById(report.targetUser);
    if (user && user.status === 'active') {
      await lockUserAccount(user, note || 'Vi phạm quy định (từ báo cáo)', req.user);
    }
  }
  if (action === 'remove_post') {
    if (!report.targetPost) throw bad('Báo cáo này không gắn với tin đăng');
    const post = await Post.findById(report.targetPost);
    if (post && post.status !== 'removed') await adminRemovePost(post, note);
  }
  Object.assign(report, {
    status: action === 'dismiss' ? 'dismissed' : 'resolved',
    action: action === 'dismiss' ? 'none' : action,
    adminNote: note,
    handledBy: req.user._id,
    handledAt: new Date(),
  });
  await report.save();
  if (action === 'warn' && report.targetUser) {
    await notifyBetween(
      req.user._id,
      report.targetUser,
      `⚠ Cảnh báo từ Quản trị viên: Tài khoản của bạn nhận nhắc nhở vi phạm.${note ? ` Nội dung: ${note}` : ' Vui lòng tuân thủ quy định cộng đồng.'}`,
    );
  }
  res.json({ report });
}
