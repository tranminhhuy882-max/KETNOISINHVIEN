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
});
