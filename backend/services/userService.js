import mongoose from 'mongoose';
import { Review } from '../models/index.js';

export const AUTHOR_FIELDS = 'name faculty year avatar bio role status createdAt';

export function publicUser(u, rating) {
  if (!u || !u._id) return null;
  return {
    _id: u._id,
    name: u.name,
    faculty: u.faculty,
    year: u.year,
    avatar: u.avatar,
    bio: u.bio,
    role: u.role,
    status: u.status,
    createdAt: u.createdAt,
    rating: rating || { avg: 0, count: 0 },
  };
}

export function selfUser(u, rating) {
  return { ...publicUser(u, rating), email: u.email, phone: u.phone };
}

export async function ratingsFor(ids) {
  const list = [...new Set(ids.filter(Boolean).map(String))].map((id) => new mongoose.Types.ObjectId(id));
  if (!list.length) return {};
  const agg = await Review.aggregate([
    { $match: { reviewee: { $in: list } } },
    { $group: { _id: '$reviewee', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(
    agg.map((a) => [String(a._id), { avg: Math.round(a.avg * 10) / 10, count: a.count }]),
  );
}
