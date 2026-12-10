# Phân tích nghiệp vụ — Kết Nối Sinh Viên

Website giúp sinh viên **cùng trường** tìm người đi chung xe máy đến trường: người có xe chia sẻ chỗ trống, người không có xe tìm được người chở, hai bên chia sẻ chi phí (có thể bằng 0).

## 1. Tác nhân (theo sơ đồ use case)

| Tác nhân | Mô tả | Quyền |
|---|---|---|
| Người chưa đăng nhập | Chưa xác thực tài khoản sinh viên | Không được phép sử dụng hệ thống; chỉ được truy cập màn hình Đăng nhập và Đăng ký |
| Sinh viên | Actor cha, tài khoản đã đăng nhập | Đăng ký / Đăng nhập, Quản lý hồ sơ cá nhân, Nhắn tin, Xem / Hủy lịch đi chung, Đánh giá người đi cùng, Báo cáo vi phạm |
| Sinh viên có xe máy | Kế thừa Sinh viên | Quản lý tin có xe (đăng / sửa / bật-tắt / gỡ), Tìm kiếm và xem nhu cầu đi chung, Xem và chấp nhận / từ chối đề nghị |
| Sinh viên muốn đi chung | Kế thừa Sinh viên | Quản lý nhu cầu đi chung (đăng / sửa / bật-tắt / gỡ), Tìm kiếm và xem tin có xe, Gửi / Rút đề nghị đi chung (extend từ "Tìm kiếm và xem tin có xe") |
| Quản trị viên | Tài khoản `role = admin` | Dashboard thống kê, Quản lý tài khoản (khóa / mở khóa) & kiểm duyệt tin, Xử lý báo cáo vi phạm |

> Một tài khoản sinh viên có thể lúc là người có xe, lúc là người đi chung, nên hệ thống chỉ có 1 vai trò `student`. "Có xe" hay "đi chung" được xác định theo từng tin đăng (`type = ride | request`).

## 2. Luồng hoạt động chính

### 2.1 Luồng đi chung (người muốn đi chung chủ động)
```
Tìm tin có xe → Xem chi tiết → Gửi đề nghị (kèm lời nhắn)
  → [Chờ phản hồi] ── Rút đề nghị (chỉ khi đang chờ)
  → Người có xe Chấp nhận → Tạo LỊCH (Đã xác nhận), tin chuyển "Đã đủ người",
     các đề nghị khác của tin bị từ chối tự động, hệ thống mở cuộc trò chuyện
  → Hai bên nhắn tin thống nhất điểm hẹn
  → Sau giờ khởi hành: Xác nhận hoàn tất → Đánh giá lẫn nhau (1 lần / người / lịch)
  → Hoặc Hủy lịch (bắt buộc lý do) → bên kia nhận thông báo, tin mở lại nếu chưa qua giờ
```

### 2.2 Luồng người có xe chủ động
```
Tìm nhu cầu đi chung → Xem chi tiết → Nhắn tin cho người cần đi
  → Mời họ gửi đề nghị vào tin có xe của mình → (quay về luồng 2.1)
```

### 2.3 Luồng kiểm duyệt
```
Sinh viên đăng / sửa tin → Tin ở trạng thái "Chờ duyệt" (không hiển thị công khai)
  → Admin Duyệt → tin hiển thị khi tìm kiếm
  → Admin Từ chối (kèm ghi chú) → chủ tin thấy lý do, sửa lại và gửi duyệt lại
```
Có thể bỏ kiểm duyệt khi demo bằng `AUTO_APPROVE=true` trong `backend/.env`.

### 2.4 Luồng báo cáo vi phạm
```
Sinh viên báo cáo (người dùng / tin / lịch) + lý do → "Chờ xử lý"
  → Admin: Bỏ qua | Nhắc nhở | Khóa tài khoản | Gỡ tin  (+ ghi chú) → "Đã xử lý / Đã bỏ qua"
```

## 3. Quy tắc nghiệp vụ (backend luôn kiểm tra lại)

1. Mỗi tin xe máy chỉ nhận **1** người đi cùng.
2. Không gửi đề nghị cho tin của chính mình, tin chưa duyệt, tin đã ẩn / đủ người / qua giờ.
3. Mỗi sinh viên chỉ có 1 đề nghị đang chờ hoặc đã chấp nhận cho một tin.
4. Chỉ **rút** đề nghị khi còn "Chờ phản hồi"; chỉ người nhận mới chấp nhận / từ chối.
5. Chấp nhận dùng cập nhật nguyên tử `status: open → full` để tránh nhận 2 người cùng lúc.
6. Hủy lịch phải có lý do (≥ 5 ký tự) và gửi thông báo cho bên còn lại.
7. Chỉ xác nhận hoàn tất sau giờ khởi hành; chỉ đánh giá khi lịch đã hoàn tất, mỗi người 1 lần.
8. Chi phí là số nguyên 0 – 1.000.000đ; thời gian đi phải ở tương lai (giờ Việt Nam UTC+7).
9. Chỉ sửa tin khi tin còn mở / đang ẩn; sửa xong tin quay lại "Chờ duyệt".
10. Không gỡ tin đang có lịch đã xác nhận (phải hủy lịch trước).
11. Tin công khai chỉ hiển thị **khu vực** đón; số điện thoại chỉ người dùng tự thấy trên hồ sơ của mình.
12. Tài khoản bị khóa không đăng nhập được, phiên đăng nhập bị xóa, tin của họ bị ẩn khỏi kết quả tìm kiếm.
13. Admin không thể khóa chính mình hoặc admin khác.
14. Ảnh tải lên: PNG / JPG / WebP ≤ 5 MB, được Sharp chuẩn hóa thành WebP (avatar 256×256, ảnh xe rộng tối đa 1200px).

## 4. Màn hình

| Nhóm | Màn hình | Đường dẫn | Use case |
|---|---|---|---|
| Chung | Trang chủ / Tìm kiếm (2 chế độ: tin có xe, nhu cầu đi chung) | `/` | Tìm kiếm và xem tin có xe / nhu cầu đi chung |
| | Chi tiết tin | `/posts/:id` | Gửi / Rút đề nghị, Nhắn tin, Báo cáo |
| | Hồ sơ công khai | `/users/:id` | Xem đánh giá, Nhắn tin, Báo cáo |
| | Đăng nhập, Đăng ký | `/login`, `/register` | Đăng ký / Đăng nhập |
| Sinh viên | Đăng / sửa tin | `/posts/new`, `/posts/:id/edit` | Quản lý tin có xe / nhu cầu đi chung |
| | Tin của tôi | `/my-posts` | Sửa, bật/tắt, gỡ tin |
| | Đề nghị (nhận / đã gửi) | `/requests` | Chấp nhận / Từ chối, Rút đề nghị |
| | Lịch của tôi | `/trips` | Xem / Hủy lịch, Hoàn tất, Đánh giá |
| | Tin nhắn | `/messages/:id?` | Nhắn tin, thống nhất việc đi chung |
| | Hồ sơ của tôi | `/profile` | Quản lý hồ sơ, đổi ảnh, đổi mật khẩu |
| Admin | Dashboard | `/admin` | Thống kê |
| | Kiểm duyệt tin | `/admin/posts` | Kiểm duyệt tin |
| | Tài khoản | `/admin/users` | Quản lý tài khoản (bật / tắt) |
| | Báo cáo vi phạm | `/admin/reports` | Xử lý báo cáo vi phạm |

## 5. Dữ liệu (MongoDB / Mongoose)

```mermaid
erDiagram
  User ||--o{ Post : "đăng"
  User ||--o{ JoinRequest : "gửi / nhận"
  Post ||--o{ JoinRequest : "có"
  Post ||--o| Trip : "tạo"
  User ||--o{ Trip : "người có xe / người đi cùng"
  Trip ||--o{ Review : "được đánh giá"
  User ||--o{ Conversation : "tham gia"
  Conversation ||--o{ Message : "chứa"
  User ||--o{ Report : "báo cáo / bị báo cáo"
  User ||--o{ Session : "phiên"
```

| Collection | Trường chính |
|---|---|
| User | name, email (unique), passwordHash (scrypt), role (student/admin), faculty, year, phone, bio, avatar, status (active/locked), lockReason |
| Session | tokenHash (SHA-256 của token cookie), user, expiresAt (TTL index) |
| Post | author, type (ride/request), from, to, date, time, departAt, vehicle, helmet, cost, note, image, status (open/hidden/full/closed/removed), moderation (pending/approved/rejected), moderationNote |
| JoinRequest | post, sender, receiver, message, status (pending/accepted/rejected/withdrawn) |
| Trip | post, request, driver, passenger, from, to, departAt, cost, status (confirmed/completed/cancelled), cancelReason, cancelledBy, completedAt |
| Conversation | key (2 userId đã sắp xếp, unique), participants, lastMessage, lastMessageAt, lastSender, lastReadAt (Map) |
| Message | conversation, sender (null = tin hệ thống), text, system |
| Review | trip, reviewer, reviewee, rating 1–5, comment — unique (trip, reviewer) |
| Report | reporter, targetUser, targetPost, trip, reason, details, status, action, adminNote, handledBy, handledAt |

## 6. Kiến trúc

```
React (pages → hooks → services/fetch)  ──JSON + cookie HttpOnly──▶  Express
  routes → middlewares (auth, upload) → validators → controllers → services → models (Mongoose) → MongoDB
```
- Bảo mật: mật khẩu băm scrypt + salt; cookie `HttpOnly`, `SameSite=Lax`, `Secure` khi production; token phiên chỉ lưu dạng băm; mọi API kiểm tra quyền ở backend.
- Không tích hợp bản đồ, AI hay thanh toán: chi phí được hai bên trả trực tiếp, điểm đón là văn bản khu vực.
