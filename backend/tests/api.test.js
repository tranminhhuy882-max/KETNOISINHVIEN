import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { connectDB, closeDB } from '../config/db.js';
import { ensureSeed } from '../config/seed.js';
import { createApp } from '../app.js';
import { vnDate } from '../services/common.js';

let server;
let baseUrl;

async function api(path, { method = 'GET', body, cookie = '', isForm = false } = {}) {
  const headers = {};
  if (cookie) headers.cookie = cookie;
  const opts = { method, headers };
  if (body !== undefined) {
    if (isForm) {
      opts.body = body;
    } else {
      headers['content-type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
  }
  const res = await fetch(`${baseUrl}${path}`, opts);
  const data = await res.json().catch(() => ({}));
  const setCookie = res.headers.get('set-cookie') || '';
  const nextCookie = setCookie.split(';')[0] || cookie;
  return { status: res.status, data, cookie: nextCookie };
}

before(async () => {
  process.env.SKIP_REAL_EMAIL = 'true';
  await connectDB({ ephemeral: true });
  await ensureSeed();
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}/api`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server?.close(resolve));
  await closeDB({ cleanup: true });
});

describe('API Kết Nối Sinh Viên', () => {
  let driverCookie = '';
  let passengerCookie = '';
  let adminCookie = '';
  let createdPostId = '';

  it('Khách chưa đăng nhập bị chặn 401 khi truy cập API hệ thống', async () => {
    const rPosts = await api('/posts');
    assert.equal(rPosts.status, 401);
    const rMap = await api('/map/config');
    assert.equal(rMap.status, 401);
  });

  it('Đăng nhập tài khoản mẫu & nhận cookie HttpOnly', async () => {
    const r1 = await api('/auth/login', { method: 'POST', body: { email: 'nam@sv.edu.vn', password: '123456' } });
    assert.equal(r1.status, 200);
    assert.match(r1.cookie, /^knsv_sid=/);
    driverCookie = r1.cookie;

    const r2 = await api('/auth/login', { method: 'POST', body: { email: 'anh@sv.edu.vn', password: '123456' } });
    assert.equal(r2.status, 200);
    passengerCookie = r2.cookie;

    const r3 = await api('/auth/login', { method: 'POST', body: { email: 'admin@knsv.edu.vn', password: 'admin123' } });
    assert.equal(r3.status, 200);
    assert.equal(r3.data.user.role, 'admin');
    adminCookie = r3.cookie;
  });

  it('Đăng ký tài khoản mới yêu cầu xác thực OTP 6 chữ số qua email', async () => {
    const newAcc = {
      name: 'Nguyễn Văn OTP',
      email: 'otp.test@gmail.com',
      password: 'Password123',
      faculty: 'Công nghệ thông tin',
      year: 'Năm 3',
    };
    const rNoOtp = await api('/auth/register', { method: 'POST', body: newAcc });
    assert.equal(rNoOtp.status, 400);

    const rSend = await api('/auth/register/send-otp', { method: 'POST', body: newAcc });
    assert.equal(rSend.status, 200);
    assert.match(rSend.data.devOtp, /^\d{6}$/);

    const rCooldown = await api('/auth/register/send-otp', { method: 'POST', body: newAcc });
    assert.equal(rCooldown.status, 429);

    const rWrong = await api('/auth/register', { method: 'POST', body: { ...newAcc, otp: '000000' } });
    assert.equal(rWrong.status, 400);

    const rOk = await api('/auth/register', { method: 'POST', body: { ...newAcc, otp: rSend.data.devOtp } });
    assert.equal(rOk.status, 201);
    assert.equal(rOk.data.user.email, 'otp.test@gmail.com');
    assert.equal(rOk.data.user.canDemoSwitch, false);
    assert.match(rOk.cookie, /^knsv_sid=/);

    // Sinh viên thường bị chặn dùng chức năng Đổi TK (chỉ Admin được phép)
    const rStudentDemo = await api('/auth/demo-accounts', { cookie: rOk.cookie });
    assert.equal(rStudentDemo.status, 403);

    // Admin được dùng Đổi TK và vẫn giữ quyền khi đóng vai sinh viên
    const rAdminDemo = await api('/auth/demo-accounts', { cookie: adminCookie });
    assert.equal(rAdminDemo.status, 200);
    assert.ok(rAdminDemo.data.accounts.length >= 2);
    const rSwitch = await api('/auth/demo-switch', {
      method: 'POST',
      cookie: adminCookie,
      body: { userId: rOk.data.user._id },
    });
    assert.equal(rSwitch.status, 200);
    assert.equal(rSwitch.data.user.canDemoSwitch, true);
    const rStillAllowed = await api('/auth/demo-accounts', { cookie: rSwitch.cookie });
    assert.equal(rStillAllowed.status, 200);
    // Đăng nhập lại adminCookie cho các ca kiểm thử phía sau
    const rAdminRelogin = await api('/auth/login', {
      method: 'POST',
      body: { email: 'admin@knsv.edu.vn', password: 'admin123' },
    });
    adminCookie = rAdminRelogin.cookie;

    // Luồng Quên mật khẩu gửi OTP -> đặt lại mật khẩu & tự đăng nhập
    const rResetSend = await api('/auth/forgot-password/send-otp', {
      method: 'POST',
      body: { email: 'otp.test@gmail.com' },
    });
    assert.equal(rResetSend.status, 200);
    assert.match(rResetSend.data.devOtp, /^\d{6}$/);

    const rResetWrong = await api('/auth/forgot-password/reset', {
      method: 'POST',
      body: { email: 'otp.test@gmail.com', otp: '000000', newPassword: 'NewPassword99' },
    });
    assert.equal(rResetWrong.status, 400);

    const rResetOk = await api('/auth/forgot-password/reset', {
      method: 'POST',
      body: { email: 'otp.test@gmail.com', otp: rResetSend.data.devOtp, newPassword: 'NewPassword99' },
    });
    assert.equal(rResetOk.status, 200);
    assert.match(rResetOk.cookie, /^knsv_sid=/);

    const rOldPass = await api('/auth/login', {
      method: 'POST',
      body: { email: 'otp.test@gmail.com', password: 'Password123' },
    });
    assert.equal(rOldPass.status, 401);

    const rNewPass = await api('/auth/login', {
      method: 'POST',
      body: { email: 'otp.test@gmail.com', password: 'NewPassword99' },
    });
    assert.equal(rNewPass.status, 200);
  });

  it('Upload avatar qua Multer + Sharp trả về file .webp', async () => {
    const png = await sharp({
      create: { width: 64, height: 64, channels: 3, background: { r: 23, g: 104, b: 77 } },
    })
      .png()
      .toBuffer();
    const fd = new FormData();
    fd.append('avatar', new Blob([png], { type: 'image/png' }), 'test.png');
    const r = await api('/users/me/avatar', { method: 'POST', body: fd, isForm: true, cookie: driverCookie });
    assert.equal(r.status, 200);
    assert.match(r.data.user.avatar, /^\/uploads\/avatars\/.+\.webp$/);
  });

  it('Đăng tin có xe (kèm ảnh), bật/tắt hiển thị, kiểm duyệt bởi admin', async () => {
    const fd = new FormData();
    fd.append('type', 'ride');
    fd.append('from', 'KTX khu A');
    fd.append('to', 'Cổng A · Trường');
    fd.append('date', vnDate(2));
    fd.append('time', '07:20');
    fd.append('vehicle', 'Honda Wave');
    fd.append('cost', '12000');
    fd.append('helmet', 'true');
    const created = await api('/posts', { method: 'POST', body: fd, isForm: true, cookie: driverCookie });
    assert.equal(created.status, 201);
    assert.equal(created.data.post.moderation, 'pending');
    createdPostId = created.data.post._id;

    // Chống trùng lịch: đăng thêm tin cách chỉ 5 phút (07:25) phải bị chặn 409
    const fdConflict = new FormData();
    fdConflict.append('type', 'ride');
    fdConflict.append('from', 'Tháp Đôi');
    fdConflict.append('to', 'Cổng chính · ĐH Quy Nhơn');
    fdConflict.append('date', vnDate(2));
    fdConflict.append('time', '07:25');
    fdConflict.append('vehicle', 'Honda Wave');
    fdConflict.append('cost', '10000');
    fdConflict.append('helmet', 'true');
    const conflictRes = await api('/posts', { method: 'POST', body: fdConflict, isForm: true, cookie: driverCookie });
    assert.equal(conflictRes.status, 409);

    // Tin chưa duyệt không được gửi đề nghị
    const earlyReq = await api('/requests', {
      method: 'POST',
      body: { postId: createdPostId, message: 'Xin đi chung' },
      cookie: passengerCookie,
    });
    assert.equal(earlyReq.status, 404);

    // Admin duyệt tin
    const mod = await api(`/admin/posts/${createdPostId}/moderate`, {
      method: 'POST',
      body: { decision: 'approved' },
      cookie: adminCookie,
    });
    assert.equal(mod.status, 200);
    assert.equal(mod.data.post.moderation, 'approved');

    // Tạm ẩn và bật lại
    const hide = await api(`/posts/${createdPostId}/visibility`, {
      method: 'PATCH',
      body: { hidden: true },
      cookie: driverCookie,
    });
    assert.equal(hide.status, 200);
    assert.equal(hide.data.post.status, 'hidden');

    const show = await api(`/posts/${createdPostId}/visibility`, {
      method: 'PATCH',
      body: { hidden: false },
      cookie: driverCookie,
    });
    assert.equal(show.status, 200);
    assert.equal(show.data.post.status, 'open');

    // Nghiệp vụ: trang tìm chuyến không hiện tin của chính người đang đăng nhập, nhưng hiện cho sinh viên khác
    const ownFeed = await api('/posts?type=ride', { cookie: driverCookie });
    assert.equal(ownFeed.status, 200);
    assert.equal(ownFeed.data.posts.some((p) => p._id === createdPostId), false);

    const otherFeed = await api('/posts?type=ride', { cookie: passengerCookie });
    assert.equal(otherFeed.status, 200);
    assert.equal(otherFeed.data.posts.some((p) => p._id === createdPostId), true);
  });

  it('Luồng gửi đề nghị → chấp nhận → tạo lịch → nhắn tin → hủy lịch có lý do', async () => {
    const reqRes = await api('/requests', {
      method: 'POST',
      body: { postId: createdPostId, message: 'Mình chờ ở cổng KTX A' },
      cookie: passengerCookie,
    });
    assert.equal(reqRes.status, 201);
    const reqId = reqRes.data.request._id;

    // Không cho tự chấp nhận bằng tài khoản người gửi
    const wrongAccept = await api(`/requests/${reqId}/accept`, { method: 'POST', cookie: passengerCookie });
    assert.equal(wrongAccept.status, 404);

    // Chủ tin chấp nhận
    const acc = await api(`/requests/${reqId}/accept`, { method: 'POST', cookie: driverCookie });
    assert.equal(acc.status, 200);
    assert.ok(acc.data.trip._id);
    assert.ok(acc.data.conversationId);

    // Gửi tin nhắn trong cuộc trò chuyện
    const msg = await api(`/conversations/${acc.data.conversationId}/messages`, {
      method: 'POST',
      body: { text: 'Hẹn bạn 7h15 ở cổng nhé!' },
      cookie: driverCookie,
    });
    assert.equal(msg.status, 201);

    // Hủy lịch thiếu lý do phải bị chặn
    const badCancel = await api(`/trips/${acc.data.trip._id}/cancel`, {
      method: 'POST',
      body: { reason: 'bận' },
      cookie: passengerCookie,
    });
    assert.equal(badCancel.status, 400);

    // Hủy lịch hợp lệ
    const okCancel = await api(`/trips/${acc.data.trip._id}/cancel`, {
      method: 'POST',
      body: { reason: 'Mình đổi ca học đột xuất, xin lỗi bạn' },
      cookie: passengerCookie,
    });
    assert.equal(okCancel.status, 200);
    assert.equal(okCancel.data.trip.status, 'cancelled');
  });

  it('Admin xem thống kê, sinh viên không được vào trang admin', async () => {
    const denied = await api('/admin/stats', { cookie: driverCookie });
    assert.equal(denied.status, 403);

    const stats = await api('/admin/stats', { cookie: adminCookie });
    assert.equal(stats.status, 200);
    assert.equal(stats.data.last7Days.length, 7);
    assert.ok(stats.data.users >= 5);
  });

  it('AI kiểm duyệt tin: chặn khách (401), chặn sinh viên (403), báo 503 khi chưa cấu hình key', async () => {
    const guestAi = await api('/ai/check-post', { method: 'POST', body: { postId: createdPostId } });
    assert.equal(guestAi.status, 401);

    const studentAi = await api('/ai/check-post', {
      method: 'POST',
      body: { postId: createdPostId },
      cookie: driverCookie,
    });
    assert.equal(studentAi.status, 403);

    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const noKeyAi = await api('/ai/check-post', {
        method: 'POST',
        body: { postId: createdPostId },
        cookie: adminCookie,
      });
      assert.equal(noKeyAi.status, 503);
    } finally {
      if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    }
  });

  it('Ràng buộc thời gian (đăng trước 15p, tốc độ <= 40 km/h) & chặn điểm đón lệch > 2 km', async () => {
    // 1. Đăng tin cách hiện tại chỉ 5 phút -> chặn 400
    const soon = new Date(Date.now() + 5 * 60 * 1000);
    const vnSoon = new Date(soon.getTime() + 7 * 3600e3);
    const fdSoon = new FormData();
    fdSoon.append('type', 'ride');
    fdSoon.append('from', 'Tháp Đôi');
    fdSoon.append('to', 'Cổng chính · ĐH Quy Nhơn');
    fdSoon.append('date', vnSoon.toISOString().slice(0, 10));
    fdSoon.append('time', vnSoon.toISOString().slice(11, 16));
    fdSoon.append('vehicle', 'Honda Vision');
    fdSoon.append('cost', '10000');
    const rSoon = await api('/posts', { method: 'POST', body: fdSoon, isForm: true, cookie: driverCookie });
    assert.equal(rSoon.status, 400);

    // 2. Giờ cần có mặt không đủ thời gian chạy xe ở tốc độ <= 40 km/h -> chặn 400
    const fdTight = new FormData();
    fdTight.append('type', 'ride');
    fdTight.append('from', 'Phú Tài');
    fdTight.append('to', 'Cổng chính · ĐH Quy Nhơn');
    fdTight.append('date', vnDate(3));
    fdTight.append('time', '07:00');
    fdTight.append('targetArrivalTime', '07:03');
    fdTight.append('distanceMeters', '5000');
    fdTight.append('durationSeconds', '570');
    fdTight.append('vehicle', 'Honda Vision');
    fdTight.append('cost', '10000');
    const rTight = await api('/posts', { method: 'POST', body: fdTight, isForm: true, cookie: driverCookie });
    assert.equal(rTight.status, 400);

    // 3. Gửi đề nghị có điểm đón lệch tuyến > 2000m (không thuận đường) -> chặn 400
    const rOff = await api('/requests', {
      method: 'POST',
      body: {
        postId: createdPostId,
        message: 'Đón mình ở Phú Tài nhé',
        pickupPoint: { latitude: 13.765, longitude: 109.18 },
        pickupAddress: 'Ngã ba Phú Tài, Quy Nhơn',
        detourMeters: 3500,
      },
      cookie: passengerCookie,
    });
    assert.equal(rOff.status, 400);
  });

  it('Báo đến trễ, xác nhận đồng ý chờ & hủy do không đến điểm đón bắt buộc ảnh minh chứng .webp', async () => {
    // Sinh viên thứ hai (ha@sv.edu.vn) gửi đề nghị vào tin đã tự mở lại sau khi hành khách trước hủy
    const loginHa = await api('/auth/login', { method: 'POST', body: { email: 'ha@sv.edu.vn', password: '123456' } });
    assert.equal(loginHa.status, 200);
    const haCookie = loginHa.cookie;

    const req2 = await api('/requests', {
      method: 'POST',
      body: {
        postId: createdPostId,
        message: 'Mình chờ sẵn ở điểm đón',
        pickupPoint: { latitude: 13.765, longitude: 109.215 },
        pickupAddress: 'Ngã tư Ngô Mây, Quy Nhơn',
        detourMeters: 250,
        leg1DistanceMeters: 1500,
        leg1DurationSeconds: 260,
        leg2DistanceMeters: 2200,
        leg2DurationSeconds: 320,
      },
      cookie: haCookie,
    });
    assert.equal(req2.status, 201);

    const acc2 = await api(`/requests/${req2.data.request._id}/accept`, { method: 'POST', cookie: driverCookie });
    assert.equal(acc2.status, 200);
    const tripId = acc2.data.trip._id;

    // Tài xế báo trễ 10 phút
    const lateRes = await api(`/trips/${tripId}/late`, {
      method: 'POST',
      body: { minutes: 10, note: 'Kẹt đèn đỏ ngã tư' },
      cookie: driverCookie,
    });
    assert.equal(lateRes.status, 200);
    assert.equal(lateRes.data.trip.lateNotice.status, 'pending');

    // Hành khách xác nhận đồng ý chờ
    const respLate = await api(`/trips/${tripId}/late/respond`, {
      method: 'POST',
      body: { decision: 'accepted' },
      cookie: haCookie,
    });
    assert.equal(respLate.status, 200);
    assert.equal(respLate.data.trip.lateNotice.status, 'accepted');

    // Hủy do không đến điểm đón (no_show) mà KHÔNG gửi ảnh minh chứng -> chặn 400
    const noPhoto = await api(`/trips/${tripId}/cancel`, {
      method: 'POST',
      body: { cancelType: 'no_show', reason: 'Đã đến điểm đón nhưng không thấy đối phương' },
      cookie: driverCookie,
    });
    assert.equal(noPhoto.status, 400);

    // Hủy no_show CÓ ảnh minh chứng -> thành công 200 và lưu file .webp
    const proofPng = await sharp({
      create: { width: 80, height: 80, channels: 3, background: { r: 20, g: 98, b: 74 } },
    })
      .png()
      .toBuffer();
    const fdProof = new FormData();
    fdProof.append('cancelType', 'no_show');
    fdProof.append('reason', 'Đã chờ quá 10 phút tại điểm đón nhưng không thấy bạn ra');
    fdProof.append('proof', new Blob([proofPng], { type: 'image/png' }), 'proof.png');
    const okProof = await api(`/trips/${tripId}/cancel`, {
      method: 'POST',
      body: fdProof,
      isForm: true,
      cookie: driverCookie,
    });
    assert.equal(okProof.status, 200);
    assert.equal(okProof.data.trip.cancelType, 'no_show');
    assert.match(okProof.data.trip.cancelProofImage, /^\/uploads\/proofs\/.+\.webp$/);
  });

  it('Báo cáo vi phạm -> Admin gửi nhắc nhở -> sinh viên nhận cảnh báo qua API /users/me/warnings', async () => {
    const meDriver = await api('/auth/me', { cookie: driverCookie });
    const driverId = meDriver.data.user._id;

    const rep = await api('/reports', {
      method: 'POST',
      body: { targetUserId: driverId, reason: 'no_show', details: 'Hẹn nhưng không đến đúng giờ' },
      cookie: passengerCookie,
    });
    assert.equal(rep.status, 201);

    const resolve = await api(`/admin/reports/${rep.data.report._id}/resolve`, {
      method: 'POST',
      body: { action: 'warn', note: 'Vui lòng tuân thủ giờ hẹn đi chung' },
      cookie: adminCookie,
    });
    assert.equal(resolve.status, 200);

    const warns = await api('/users/me/warnings', { cookie: driverCookie });
    assert.equal(warns.status, 200);
    assert.ok(warns.data.warnings.some((w) => w.adminNote.includes('tuân thủ giờ hẹn')));
  });
});
