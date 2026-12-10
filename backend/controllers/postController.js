import { JoinRequest, Post } from '../models/index.js';
import { env } from '../config/env.js';
import { bad, escapeRegex, forbidden, notFound, sameId, text } from '../services/common.js';
import { removeUpload, savePostImage } from '../services/imageService.js';
import { AUTHOR_FIELDS, publicUser, ratingsFor } from '../services/userService.js';
import { assertNoScheduleConflict } from '../services/scheduleService.js';
import { validatePostInput } from '../validators/postValidator.js';

const initialModeration = () => (env.autoApprove ? 'approved' : 'pending');
export const BOOKING_CUTOFF_MINUTES = 10;

export async function autoExpireUnmatchedPosts() {
  const now = new Date();
  const expired = await Post.find({
    status: { $in: ['open', 'hidden'] },
    departAt: { $lte: now },
  })
    .select('_id')
    .lean();
  if (!expired.length) return;
  const ids = expired.map((p) => p._id);
  await Post.updateMany({ _id: { $in: ids }, status: { $in: ['open', 'hidden'] } }, { $set: { status: 'closed' } });
  await JoinRequest.updateMany({ post: { $in: ids }, status: 'pending' }, { $set: { status: 'rejected' } });
}

async function attachAuthors(posts) {
  const ratings = await ratingsFor(posts.map((p) => p.author?._id));
  return posts.map((p) => ({ ...p, author: publicUser(p.author, ratings[String(p.author?._id)]) }));
}

export async function listPosts(req, res) {
  await autoExpireUnmatchedPosts();
  const { type, from, to, date } = req.query;
  const cutoff = new Date(Date.now() + BOOKING_CUTOFF_MINUTES * 60 * 1000);
  const q = {
    moderation: 'approved',
    status: 'open',
    departAt: { $gt: cutoff },
    author: { $ne: req.user._id },
  };
  if (['ride', 'request'].includes(type)) q.type = type;
  if (from) q.from = { $regex: escapeRegex(text(from, 120)), $options: 'i' };
  if (to) q.to = { $regex: escapeRegex(text(to, 120)), $options: 'i' };
  if (/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) q.date = date;

  const posts = await Post.find(q).sort({ departAt: 1 }).limit(60).populate('author', AUTHOR_FIELDS).lean();
  const visible = posts.filter((p) => p.author && p.author.status === 'active');
  res.json({ posts: await attachAuthors(visible) });
}

export async function listMyPosts(req, res) {
  await autoExpireUnmatchedPosts();
  const [posts, removedPosts] = await Promise.all([
    Post.find({ author: req.user._id, status: { $ne: 'removed' } })
      .sort({ departAt: -1 })
      .lean(),
    Post.find({ author: req.user._id, status: 'removed', moderationNote: { $ne: '' } })
      .sort({ updatedAt: -1 })
      .limit(20)
      .lean(),
  ]);
  const counts = await JoinRequest.aggregate([
    { $match: { post: { $in: posts.map((p) => p._id) }, status: 'pending' } },
    { $group: { _id: '$post', n: { $sum: 1 } } },
  ]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json({
    posts: posts.map((p) => ({ ...p, pendingRequests: map[String(p._id)] || 0 })),
    removedPosts,
  });
}

export async function getPost(req, res) {
  await autoExpireUnmatchedPosts();
  const post = await Post.findById(req.params.id).populate('author', AUTHOR_FIELDS).lean();
  if (!post || !post.author) throw notFound('Không tìm thấy tin');
  const isOwner = sameId(post.author, req.user);
  const isAdmin = req.user?.role === 'admin';
  const visible =
    post.moderation === 'approved' &&
    !['removed', 'hidden'].includes(post.status) &&
    post.author.status === 'active';
  if (!visible && !isOwner && !isAdmin) throw notFound('Tin không tồn tại hoặc đã bị gỡ');

  let myRequest = null;
  let requests = [];
  if (req.user && !isOwner) {
    myRequest = await JoinRequest.findOne({ post: post._id, sender: req.user._id })
      .sort({ createdAt: -1 })
      .lean();
  }
  if (isOwner) {
    requests = await JoinRequest.find({ post: post._id })
      .sort({ createdAt: -1 })
      .populate('sender', AUTHOR_FIELDS)
      .lean();
    const r = await ratingsFor(requests.map((x) => x.sender?._id));
    requests = requests.map((x) => ({ ...x, sender: publicUser(x.sender, r[String(x.sender?._id)]) }));
  }
  const [withAuthor] = await attachAuthors([post]);
  res.json({ post: withAuthor, isOwner, myRequest, requests });
}

export async function createPost(req, res) {
  const data = validatePostInput(req.body);
  await assertNoScheduleConflict(req.user._id, data.departAt);
  let image = '';
  if (req.file) image = await savePostImage(req.file.buffer, req.user._id);
  const post = await Post.create({
    ...data,
    image,
    author: req.user._id,
    moderation: initialModeration(),
  });
  res.status(201).json({ post });
}

export async function updatePost(req, res) {
  const post = await Post.findById(req.params.id);
  if (!post || post.status === 'removed') throw notFound('Không tìm thấy tin');
  if (!sameId(post.author, req.user)) throw forbidden();
  if (!['open', 'hidden'].includes(post.status)) {
    throw bad('Chỉ sửa được tin chưa có người đi cùng');
  }
  const data = validatePostInput(req.body, post.type);
  await assertNoScheduleConflict(req.user._id, data.departAt, { excludePostId: post._id });
  let nextImage = post.image;
  const removeFlag = req.body?.removeImage === true || req.body?.removeImage === 'true';
  if (req.file) {
    nextImage = await savePostImage(req.file.buffer, req.user._id);
    if (post.image) removeUpload(post.image);
  } else if (removeFlag && post.image) {
    removeUpload(post.image);
    nextImage = '';
  }
  Object.assign(post, data, {
    image: nextImage,
    moderation: initialModeration(),
    moderationNote: '',
  });
  await post.save();
  res.json({ post });
}

export async function toggleVisibility(req, res) {
  const post = await Post.findById(req.params.id);
  if (!post || post.status === 'removed') throw notFound('Không tìm thấy tin');
  if (!sameId(post.author, req.user)) throw forbidden();
  if (!['open', 'hidden'].includes(post.status)) {
    throw bad('Chỉ bật/tắt được tin chưa đủ người');
  }
  const hidden = Boolean(req.body?.hidden);
  post.status = hidden ? 'hidden' : 'open';
  await post.save();
  res.json({ post });
}

export async function deletePost(req, res) {
  const post = await Post.findById(req.params.id);
  if (!post || post.status === 'removed') throw notFound('Không tìm thấy tin');
  if (!sameId(post.author, req.user)) throw forbidden();
  if (post.status === 'full') throw bad('Tin đã có lịch đi chung. Hãy hủy lịch trước khi gỡ tin');
  if (post.image) removeUpload(post.image);
  post.status = 'removed';
  await post.save();
  await JoinRequest.updateMany({ post: post._id, status: 'pending' }, { status: 'rejected' });
  res.json({ ok: true });
}
