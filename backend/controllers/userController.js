import { Report, Review, Session, Trip, User } from '../models/index.js';
import { endSession } from '../middlewares/auth.js';
import { bad, hashPassword, notFound, verifyPassword } from '../services/common.js';
import { removeUpload, saveAvatar } from '../services/imageService.js';
import { publicUser, ratingsFor, selfUser } from '../services/userService.js';
import { validatePasswordChange, validateProfile } from '../validators/authValidator.js';

export async function getMe(req, res) {
  const ratings = await ratingsFor([req.user._id]);
  res.json({ user: selfUser(req.user, ratings[String(req.user._id)]) });
}

export async function listMyWarnings(req, res) {
  const warnings = await Report.find({
    targetUser: req.user._id,
    status: 'resolved',
    action: 'warn',
  })
    .select('reason adminNote handledAt createdAt')
    .sort({ handledAt: -1 })
    .limit(10)
    .lean();
  res.json({ warnings });
}

export async function updateMe(req, res) {
  const data = validateProfile(req.body);
  Object.assign(req.user, data);
  await req.user.save();
  const ratings = await ratingsFor([req.user._id]);
  res.json({ user: selfUser(req.user, ratings[String(req.user._id)]) });
}

export async function uploadAvatar(req, res) {
  if (!req.file) throw bad('Vui lòng chọn ảnh');
  const nextAvatar = await saveAvatar(req.file.buffer, req.user._id);
  const prev = req.user.avatar;
  req.user.avatar = nextAvatar;
  await req.user.save();
  if (prev) removeUpload(prev);
  const ratings = await ratingsFor([req.user._id]);
  res.json({ user: selfUser(req.user, ratings[String(req.user._id)]) });
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = validatePasswordChange(req.body);
  if (!(await verifyPassword(currentPassword, req.user.passwordHash))) {
    throw bad('Mật khẩu hiện tại không đúng');
  }
  req.user.passwordHash = await hashPassword(newPassword);
  await req.user.save();
  await Session.deleteMany({ user: req.user._id });
  await endSession(req, res);
  res.json({ ok: true, message: 'Đã đổi mật khẩu, vui lòng đăng nhập lại' });
}

export async function getPublicProfile(req, res) {
  const user = await User.findById(req.params.id);
  if (!user || (user.status !== 'active' && req.user?.role !== 'admin')) {
    throw notFound('Không tìm thấy người dùng');
  }
  const [ratings, reviews, completedTrips] = await Promise.all([
    ratingsFor([user._id]),
    Review.find({ reviewee: user._id }).sort({ createdAt: -1 }).limit(30).populate('reviewer', 'name avatar').lean(),
    Trip.countDocuments({ status: 'completed', $or: [{ driver: user._id }, { passenger: user._id }] }),
  ]);
  res.json({
    user: publicUser(user, ratings[String(user._id)]),
    completedTrips,
    reviews: reviews.map((r) => ({
      ...r,
      reviewer: r.reviewer ? { _id: r.reviewer._id, name: r.reviewer.name, avatar: r.reviewer.avatar } : null,
    })),
  });
}
