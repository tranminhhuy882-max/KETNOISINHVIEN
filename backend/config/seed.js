import { JoinRequest, Post, Report, Review, Trip, User } from '../models/index.js';
import { hashPassword, toDepartAt, vnDate } from '../services/common.js';
import { addMessage, ensureConversation } from '../services/conversationService.js';

// Chỉ đảm bảo có 1 tài khoản Quản trị viên (không tạo dữ liệu mẫu ảo)
export async function ensureAdmin() {
  const exists = await User.exists({ role: 'admin' });
  if (exists) return;
  await User.create({
    name: 'Quản trị viên',
    email: 'admin@knsv.edu.vn',
    role: 'admin',
    passwordHash: await hashPassword('admin123'),
  });
  console.log('[seed] Đã tạo tài khoản Quản trị viên: admin@knsv.edu.vn / admin123');
}

// Dữ liệu mẫu chỉ dùng cho kiểm thử tự động (tests)
export async function ensureSeed() {
  if (await User.estimatedDocumentCount()) return;
  console.log('[seed] Database trống → tạo dữ liệu mẫu');

  const pw = await hashPassword('123456');
  const mk = (name, email, faculty, year, bio = '') => ({ name, email, faculty, year, bio, passwordHash: pw });

  await User.create({
    name: 'Quản trị viên',
    email: 'admin@knsv.edu.vn',
    role: 'admin',
    passwordHash: await hashPassword('admin123'),
  });

  const [nam, ha, huy, linh, anh] = await User.create([
    mk('Trần Hoàng Nam', 'nam@sv.edu.vn', 'Công nghệ thông tin', 'Năm 3', 'Đi học buổi sáng, luôn có sẵn mũ bảo hiểm.'),
    mk('Lê Thu Hà', 'ha@sv.edu.vn', 'Kinh tế', 'Năm 2', 'Tìm bạn cùng đường đi học.'),
    mk('Phạm Đức Huy', 'huy@sv.edu.vn', 'Điện – Điện tử', 'Năm 4'),
    mk('Võ Ngọc Linh', 'linh@sv.edu.vn', 'Ngoại ngữ', 'Năm 2', 'Ở KTX khu B, có tiết sáng.'),
    mk('Nguyễn Minh Anh', 'anh@sv.edu.vn', 'Công nghệ thông tin', 'Năm 2', 'Thích đúng giờ.'),
  ]);

  const post = (author, type, from, to, day, time, extra = {}) => {
    const date = vnDate(day);
    return {
      author: author._id,
      type,
      from,
      to,
      date,
      time,
      departAt: toDepartAt(date, time),
      moderation: 'approved',
      ...extra,
    };
  };

  const [, rideHa] = await Post.create([
    post(nam, 'ride', 'Làng Đại học', 'Cổng A · Trường', 1, '07:00', {
      vehicle: 'Honda Wave',
      helmet: true,
      cost: 10000,
      note: 'Có thể đón ở khu vực KTX B. Có sẵn mũ bảo hiểm cho bạn.',
    }),
    post(ha, 'ride', 'Khu trọ Linh Trung', 'Cổng B · Trường', 1, '07:15', {
      vehicle: 'Honda Vision',
      helmet: true,
      cost: 0,
      note: 'Mình xuất phát đúng giờ, bạn nhắn trước nhé.',
    }),
    post(huy, 'ride', 'Ngã tư Thủ Đức', 'Cổng A · Trường', 2, '07:30', {
      vehicle: 'Yamaha Sirius',
      cost: 15000,
      note: 'Có thể đón dọc đường đến trường.',
    }),
    post(linh, 'request', 'KTX khu B', 'Cổng A · Trường', 1, '06:50', {
      cost: 10000,
      note: 'Mình có tiết lúc 7:30, có thể chia sẻ 10.000đ.',
    }),
    post(anh, 'request', 'Chung cư Bình Thọ', 'Cổng B · Trường', 2, '12:30', {
      cost: 5000,
      note: 'Cần đi học ca chiều.',
    }),
    post(huy, 'ride', 'Bến xe Miền Đông', 'Cổng B · Trường', 3, '06:45', {
      vehicle: 'Honda Air Blade',
      cost: 20000,
      moderation: 'pending',
      note: 'Tin mới, đang chờ quản trị viên duyệt.',
    }),
  ]);

  await JoinRequest.create({
    post: rideHa._id,
    sender: anh._id,
    receiver: ha._id,
    message: 'Mình chờ ở đầu hẻm khu trọ được không bạn?',
  });

  const pastNam = await Post.create(
    post(nam, 'ride', 'Làng Đại học', 'Cổng A · Trường', -1, '07:00', {
      vehicle: 'Honda Wave',
      cost: 10000,
      status: 'full',
    }),
  );
  await Trip.create({
    post: pastNam._id,
    driver: nam._id,
    passenger: anh._id,
    from: pastNam.from,
    to: pastNam.to,
    departAt: pastNam.departAt,
    cost: pastNam.cost,
  });

  const pastHa = await Post.create(
    post(ha, 'ride', 'Khu trọ Linh Trung', 'Cổng B · Trường', -3, '07:15', {
      vehicle: 'Honda Vision',
      status: 'closed',
    }),
  );
  const done = await Trip.create({
    post: pastHa._id,
    driver: ha._id,
    passenger: linh._id,
    from: pastHa.from,
    to: pastHa.to,
    departAt: pastHa.departAt,
    cost: 0,
    status: 'completed',
    completedAt: new Date(),
  });
  await Review.create({
    trip: done._id,
    reviewer: linh._id,
    reviewee: ha._id,
    rating: 5,
    comment: 'Bạn đến đúng giờ, chạy xe cẩn thận. Rất vui được đi cùng!',
  });

  const conv = await ensureConversation(nam._id, anh._id);
  await addMessage(conv, anh._id, 'Chào bạn, mình thấy bạn cũng đi từ Làng Đại học đến trường.');
  await addMessage(conv, nam._id, 'Đúng rồi, mình chờ bạn ở cổng KTX B trước 7 giờ nhé.');

  await Report.create({
    reporter: linh._id,
    targetUser: huy._id,
    reason: 'no_show',
    details: 'Hẹn nhưng không đến và không báo trước.',
  });

  console.log('[seed] Xong. Admin: admin@knsv.edu.vn / admin123 — Sinh viên: nam|ha|huy|linh|anh@sv.edu.vn / 123456');
}
