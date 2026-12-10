import { JoinRequest, Session, Trip } from '../models/index.js';
import { bad, sameId } from './common.js';
import { notifyBetween } from './conversationService.js';

export async function lockUserAccount(user, reason, admin) {
  if (sameId(user, admin)) throw bad('Không thể tự khóa tài khoản của mình');
  if (user.role === 'admin') throw bad('Không thể khóa tài khoản quản trị viên');
  user.status = 'locked';
  user.lockReason = reason || 'Vi phạm quy định';
  await user.save();
  await Session.deleteMany({ user: user._id });
  await JoinRequest.updateMany({ sender: user._id, status: 'pending' }, { status: 'withdrawn' });
  return user;
}

export async function unlockUserAccount(user) {
  user.status = 'active';
  user.lockReason = '';
  await user.save();
  return user;
}

export async function adminRemovePost(post, note) {
  if (post.status === 'full') {
    const trip = await Trip.findOne({ post: post._id, status: 'confirmed' });
    if (trip) {
      const reason = `Quản trị viên gỡ tin: ${note || 'vi phạm quy định'}`;
      Object.assign(trip, { status: 'cancelled', cancelReason: reason });
      await trip.save();
      await notifyBetween(trip.driver, trip.passenger, `Lịch đi chung ${trip.from} → ${trip.to} đã bị hủy. ${reason}`);
    }
  }
  post.status = 'removed';
  post.moderationNote = note;
  await post.save();
  await JoinRequest.updateMany({ post: post._id, status: 'pending' }, { status: 'rejected' });
}
