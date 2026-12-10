# TIỂU LUẬN CUỐI KỲ
## XÂY DỰNG WEBSITE "KẾT NỐI SINH VIÊN" HỖ TRỢ ĐI CHUNG XE MÁY ĐẾN TRƯỜNG

> **Ghi chú dàn trang:** Khi đưa sang Word (font Times New Roman cỡ 13, giãn dòng 1.3–1.5, lề chuẩn) kèm các ảnh chụp màn hình được đánh dấu `[CHÈN ẢNH ...]`, tài liệu có độ dài khoảng **22–26 trang** (đảm bảo dưới 30 trang và đúng tỷ lệ 5 chương theo yêu cầu).

---

### THÔNG TIN ĐỀ TÀI *(điền thông tin nhóm/cá nhân của bạn)*
- **Tên đề tài:** Website Kết Nối Sinh Viên đi chung xe máy đến trường (khu vực Quy Nhơn).
- **Sinh viên thực hiện:** `[Họ và tên — MSSV]`
- **Giảng viên hướng dẫn:** `[Tên giảng viên]`
- **Học phần / Năm học:** `[Tên môn học — Năm học 2026]`

---

## MỤC LỤC
1. **Chương 1: Vấn đề** *(~2–3 trang)*
2. **Chương 2: Bài toán** *(~2–3 trang)*
3. **Chương 3: Giải quyết thế nào** *(~8–10 trang)*
4. **Chương 4: Kết quả** *(~7–9 trang)*
5. **Chương 5: Tổng kết** *(~2–3 trang)*

---

# CHƯƠNG 1: VẤN ĐỀ
*(Ai đang gặp khó khăn gì?)*

## 1.1. Bối cảnh thực tế tại khu vực sinh viên Quy Nhơn
Hằng ngày, hàng nghìn sinh viên tại khu vực Quy Nhơn (đặc biệt quanh Trường Đại học Quy Nhơn — 170 An Dương Vương và các khu vực sinh viên trọ đông như KTX, Ghềnh Ráng, Ngô Mây, Đống Đa, Nhơn Bình, Phú Tài) di chuyển lặp đi lặp lại trên cùng các khung giờ học sáng (06:45–07:30) và chiều (12:30–13:15).

Quan sát thực tế cho thấy một nghịch lý phổ biến:
- Rất nhiều sinh viên **có xe máy** chạy một mình đến trường với **1 chỗ trống phía sau**, tự gánh toàn bộ chi phí xăng xe.
- Cùng tuyến đường và cùng giờ đó, nhiều sinh viên **không có xe máy** (sinh viên năm nhất, xe hỏng, hoặc ở trọ xa) phải đi bộ xa, chờ xe buýt lâu hoặc tốn chi phí cao cho xe ôm công nghệ (thường 15.000đ–35.000đ/lượt cho quãng đường 3–7 km).

## 1.2. Ai đang gặp khó khăn gì?

| Nhóm đối tượng | Khó khăn cụ thể hiện tại |
|---|---|
| **Sinh viên cần đi nhờ (không có xe)** | Tốn chi phí đi lại hằng ngày; đi xe công nghệ giờ cao điểm khó đặt hoặc tăng giá; tìm người đi nhờ trên nhóm Facebook/Zalo bị trôi bài nhanh, khó lọc theo đúng tuyến đường và giờ học, lại thiếu thông tin đánh giá độ uy tín. |
| **Sinh viên có xe máy** | Muốn chia sẻ chỗ trống để giảm tiền xăng (hoặc chở giúp bạn cùng trường) nhưng không có kênh tìm người cùng giờ, cùng tuyến; ngại công khai số điện thoại cá nhân lên mạng xã hội công khai. |
| **Người quản trị cộng đồng** | Trên các nhóm mạng xã hội tự phát, tin đăng quảng cáo/spam lẫn lộn với tin thật; khi xảy ra sự cố (hẹn nhưng không đến, thông tin giả mạo) không có lịch sử chuyến đi hay cơ chế báo cáo — khóa tài khoản bài bản. |

## 1.3. Hạn chế của các cách làm hiện có
1. **Nhóm Facebook / Zalo:** Bài đăng dạng văn bản tự do, không lọc được theo ngày/tuyến đường, không biết tin nào đã đủ người hay chưa, không có trạng thái xác nhận lịch.
2. **Ứng dụng gọi xe thương mại (Grab, Be, Xanh SM):** Tối ưu cho mục đích thương mại với tài xế chuyên nghiệp, chi phí cao đối với sinh viên đi học hằng ngày và không hướng tới việc kết nối bạn học cùng trường.

Từ những khó khăn thực tế trên, nhóm đặt mục tiêu xây dựng **Website Kết Nối Sinh Viên** chuyên biệt cho việc đi chung xe máy trong cộng đồng sinh viên cùng trường.

---

# CHƯƠNG 2: BÀI TOÁN
*(Nhóm giải quyết bài toán nào?)*

## 2.1. Phát biểu bài toán
Xây dựng một ứng dụng web đầy đủ (Full-stack) cho phép sinh viên cùng trường:
- **Người có xe máy** đăng tin chia sẻ **1 chỗ trống** (chọn điểm xuất phát, điểm đến trên bản đồ, ngày giờ, dòng xe, chi phí chia sẻ có thể bằng 0đ), xem nhu cầu đi chung và chấp nhận/từ chối đề nghị.
- **Người cần đi nhờ** tìm kiếm tin có xe theo tuyến đường/ngày, đăng nhu cầu đi chung, gửi hoặc rút đề nghị.
- **Hai bên** nhắn tin thống nhất điểm hẹn cụ thể, quản lý lịch đi chung (hủy phải có lý do), xác nhận hoàn tất và đánh giá lẫn nhau sau chuyến đi.
- **Quản trị viên** thống kê hệ thống, kiểm duyệt tin đăng, khóa/mở khóa tài khoản và xử lý báo cáo vi phạm.

## 2.2. Đối tượng sử dụng và phân quyền (Use Case)
Hệ thống tổ chức theo 4 tác nhân chính (trong đó `Sinh viên có xe máy` và `Sinh viên muốn đi chung` kế thừa từ tác nhân cha `Sinh viên` vì thực tế một sinh viên có thể đóng cả hai vai trò ở các ngày khác nhau):

- **Người chưa đăng nhập:** Không được phép truy cập hay sử dụng bất kỳ chức năng nào bên trong hệ thống (toàn bộ API tin đăng, hồ sơ, bản đồ đều yêu cầu đăng nhập và trả về mã `401` nếu chưa xác thực). Người dùng bắt buộc phải **Đăng nhập** hoặc **Đăng ký** tài khoản sinh viên trước khi sử dụng.
- **Sinh viên (tác nhân cha):** Đăng ký, đăng nhập, quản lý hồ sơ cá nhân (đổi ảnh đại diện, đổi mật khẩu), nhắn tin, xem/hủy lịch đi chung, đánh giá người đi cùng, báo cáo vi phạm.
- **Sinh viên có xe máy:** Quản lý tin có xe (đăng / sửa / tạm ẩn / gỡ), tìm kiếm nhu cầu đi chung, xem và chấp nhận / từ chối đề nghị.
- **Sinh viên muốn đi chung:** Quản lý nhu cầu đi chung (đăng / sửa / tạm ẩn / gỡ), tìm kiếm tin có xe, gửi / rút đề nghị đi chung (`<<extend>>` từ tìm kiếm tin có xe).
- **Quản trị viên:** Xem dashboard thống kê, kiểm duyệt tin đăng, quản lý tài khoản (khóa/mở khóa), xử lý báo cáo vi phạm.

`[CHÈN ẢNH HÌNH 2.1: Sơ đồ Use Case của hệ thống Website kết nối sinh viên đi chung xe]`

## 2.3. Phạm vi bài toán và các quy tắc nghiệp vụ cốt lõi
Để bài toán thực tế, an toàn và khả thi trong phạm vi học kỳ, nhóm chốt **10 quy tắc nghiệp vụ** (đều được kiểm tra lại bắt buộc ở Backend):
1. Mỗi tin xe máy chỉ nhận **tối đa 1 người đi chung**.
2. Khi người có xe **chấp nhận** đề nghị, hệ thống tự tạo lịch đi chung (`confirmed`), đóng chỗ tin (`full`), tự từ chối các đề nghị chờ khác của tin đó và tự mở cuộc trò chuyện giữa hai người.
3. Chỉ được **rút** đề nghị khi đề nghị đang ở trạng thái `pending` (chờ phản hồi).
4. **Hủy lịch** bắt buộc nhập lý do (≥ 5 ký tự), gửi tin nhắn thông báo tự động cho bên còn lại và mở lại tin nếu chưa qua giờ khởi hành.
5. Chỉ được **xác nhận hoàn tất** sau giờ khởi hành và chỉ được **đánh giá** (1–5 sao, mỗi người 1 lần/chuyến) khi lịch đã ở trạng thái `completed`.
6. **Quyền riêng tư:** Tin công khai chỉ hiển thị khu vực đón; số điện thoại không công khai cho người khác.
7. **Chi phí minh bạch:** Số nguyên từ 0 đến 1.000.000đ (0đ hiển thị là "Miễn phí"), thanh toán trực tiếp giữa hai sinh viên.
8. **Kiểm duyệt tin:** Tin đăng mới hoặc sau khi sửa ở trạng thái `pending` (chờ duyệt) trước khi hiển thị công khai (có cờ `AUTO_APPROVE` trong `.env` nếu muốn bật duyệt tự động).
9. **Khóa tài khoản:** Tài khoản bị khóa bị xóa toàn bộ phiên đăng nhập (`sessions`), không thể đăng nhập lại và tin của họ bị ẩn khỏi kết quả tìm kiếm. Admin không thể tự khóa chính mình hoặc khóa admin khác.
10. **Ngoài phạm vi học kỳ này (ghi rõ chưa làm):** Không tích hợp thanh toán trực tuyến, không dùng AI gợi ý ghép chuyến, chưa gửi email OTP xác thực tên miền trường thật.

---

# CHƯƠNG 3: GIẢI QUYẾT THẾ NÀO
*(Quy trình, kiến trúc, dữ liệu, chỗ khó)*

## 3.1. Công nghệ sử dụng (chỉ trình bày những phần dự án thực sự dùng)

| Thành phần | Công nghệ / Thư viện thực tế | Vai trò trong dự án |
|---|---|---|
| **Frontend** | React 19, Vite 6, React Router 7, CSS thuần | Xây dựng SPA responsive, tách component, layout, custom hooks và Context (`AuthContext`, `ToastContext`). |
| **Gọi API** | `fetch()` với `credentials: 'include'` | Gửi/nhận JSON và `FormData` kèm cookie phiên `HttpOnly`. |
| **Bản đồ** | Leaflet 1.9 + Geoapify API (proxy qua Backend) | Chọn 2 ghim (xuất phát & điểm đến), tìm địa chỉ tiếng Việt, reverse geocoding, vẽ tuyến đường GeoJSON và tính km / phút. |
| **Backend** | Node.js 24, Express 5, `cookie-parser` | Xây dựng REST API phân tầng: `routes → middlewares → validators → controllers → services → models`. |
| **Cơ sở dữ liệu** | MongoDB 8.2 + Mongoose 8 | Lưu trữ 9 collection với ràng buộc index, unique và TTL tự dọn phiên hết hạn. |
| **Bảo mật** | `node:crypto` (`scrypt`, `randomBytes`, `sha256`, `timingSafeEqual`) | Băm mật khẩu có salt bằng `scrypt`; sinh token phiên ngẫu nhiên lưu dạng băm SHA-256; cookie `HttpOnly` + `SameSite=Lax`. |
| **Xử lý ảnh** | Multer 2 (`memoryStorage`) + Sharp 0.34 | Nhận file ảnh tối đa 5 MB (PNG/JPG/WebP), xoay đúng hướng, resize (avatar 256×256, ảnh tin tối đa 1200×900) và nén thành `.webp`. |
| **Kiểm thử** | `node:test`, `node:assert`, `mongodb-memory-server` | Viết test tích hợp API chạy độc lập trên DB tạm. |

## 3.2. Kiến trúc hệ thống và tổ chức mã nguồn

Hệ thống hoạt động theo mô hình Client–Server tách biệt rõ ràng:

```mermaid
flowchart LR
  FE["Frontend (React + Vite)\nPages · Hooks · Context · fetch()"]
  API["Backend (Express 5)\nRoutes → Middlewares → Validators\n→ Controllers → Services"]
  DB[("MongoDB 8.2\n9 Collections (Mongoose)")]
  FS["Ổ đĩa cục bộ\nbackend/uploads/*.webp"]
  GEO["Geoapify API\nTiles · Search · Reverse · Route"]

  FE -->|"HTTP JSON / FormData\n+ Cookie HttpOnly (knsv_sid)"| API
  API -->|"Mongoose ODM"| DB
  API -->|"Sharp WebP"| FS
  API -->|"Proxy + Rate Limit\n(giấu GEOAPIFY_API_KEY)"| GEO
```

Cấu trúc thư mục thực tế của dự án (`C:\KETNOISINHVIEN`):
- `frontend/src/`: tách rõ `components/` (Avatar, HandsHero, LocationMap, Modal, PostCard, ReportModal, Ui), `pages/customer/` (11 trang), `pages/admin/` (4 trang), `layouts/` (CustomerLayout, AdminLayout), `routes/`, `context/`, `hooks/` (`useAsync`, `usePosts`, `useMessages`), `services/api.js`, `constants/`, `utils/`, `styles/`.
- `backend/`: tách rõ `server.js`, `app.js`, `config/` (`env.js`, `db.js`, `seed.js`), `models/` (9 model), `routes/` (9 file route), `controllers/` (8 controller), `services/` (6 service gồm `mapService.js`, `imageService.js`, `adminService.js`, `conversationService.js`, `userService.js`, `common.js`), `middlewares/` (`auth.js`, `upload.js`, `errorHandler.js`), `validators/` (3 bộ validator), `uploads/`, `tests/api.test.js`.
- `shared/constants.js`: hằng số trạng thái, lý do báo cáo và giới hạn độ dài dùng chung cho cả Frontend và Backend.

## 3.3. Thiết kế cơ sở dữ liệu (9 Collections trong MongoDB)

```mermaid
erDiagram
  User ||--o{ Session : "có phiên"
  User ||--o{ Post : "đăng"
  User ||--o{ JoinRequest : "gửi / nhận"
  Post ||--o{ JoinRequest : "nhận"
  Post ||--o| Trip : "tạo lịch"
  User ||--o{ Trip : "driver / passenger"
  Trip ||--o{ Review : "đánh giá"
  User ||--o{ Conversation : "tham gia"
  Conversation ||--o{ Message : "chứa"
  User ||--o{ Report : "báo cáo / bị báo cáo"
```

| Collection | Các trường chính & Ràng buộc quan trọng |
|---|---|
| `users` | `name`, `email` (unique), `passwordHash` (`salt:hash` bằng scrypt), `role` (`student`/`admin`), `faculty`, `year`, `phone`, `bio`, `avatar`, `status` (`active`/`locked`), `lockReason`. |
| `sessions` | `tokenHash` (unique, SHA-256), `user`, `expiresAt` (**TTL Index** tự xóa sau 7 ngày). |
| `posts` | `author`, `type` (`ride`/`request`), `from`, `to`, `fromPoint {lat, lng}`, `toPoint {lat, lng}`, `distanceMeters`, `durationSeconds`, `date`, `time`, `departAt`, `vehicle`, `helmet`, `cost`, `note`, `image`, `status` (`open`/`hidden`/`full`/`closed`/`removed`), `moderation` (`pending`/`approved`/`rejected`), `moderationNote`. |
| `joinrequests` | `post`, `sender`, `receiver`, `message`, `status` (`pending`/`accepted`/`rejected`/`withdrawn`). |
| `trips` | `post`, `request`, `driver`, `passenger`, `from`, `to`, `departAt`, `cost`, `status` (`confirmed`/`completed`/`cancelled`), `cancelReason`, `cancelledBy`, `completedAt`. |
| `conversations` | `key` (2 `userId` sắp xếp nối nhau, **unique** để 2 người chỉ có 1 hộp thoại), `participants`, `lastMessage`, `lastMessageAt`, `lastSender`, `lastReadAt` (Map). |
| `messages` | `conversation`, `sender` (`null` nếu là tin thông báo hệ thống), `text`, `system`. |
| `reviews` | `trip`, `reviewer`, `reviewee`, `rating` (1–5), `comment` — **Unique compound index `(trip, reviewer)`**. |
| `reports` | `reporter`, `targetUser`, `targetPost`, `trip`, `reason`, `details`, `status` (`pending`/`resolved`/`dismissed`), `action`, `adminNote`, `handledBy`, `handledAt`. |

## 3.4. Quy trình nghiệp vụ và thiết kế REST API
Hệ thống cung cấp **27 endpoint REST API** dưới tiền tố `/api` (chi tiết trong `docs/api.md`):
- `/api/auth` (4 API): đăng ký, đăng nhập, đăng xuất, lấy phiên hiện tại.
- `/api/users` (5 API): xem/sửa hồ sơ, tải avatar qua Sharp, đổi mật khẩu (xóa toàn bộ session cũ), xem hồ sơ công khai + đánh giá.
- `/api/posts` (7 API): tìm kiếm & lọc, tin của tôi, chi tiết tin, đăng tin (multipart + ảnh + tọa độ), sửa tin, bật/tắt hiển thị (`PATCH /visibility`), gỡ tin.
- `/api/requests` (6 API): xem đề nghị gửi/nhận, gửi đề nghị, rút, chấp nhận, từ chối.
- `/api/trips` (4 API): danh sách lịch, hủy lịch có lý do, xác nhận hoàn tất, đánh giá.
- `/api/conversations` (5 API): danh sách hội thoại, đếm chưa đọc, mở hội thoại, tải tin nhắn, gửi tin nhắn.
- `/api/reports` (1 API): gửi báo cáo vi phạm.
- `/api/admin` (8 API): thống kê + biểu đồ 7 ngày, kiểm duyệt/gỡ tin, tìm/khóa/mở khóa tài khoản, xử lý báo cáo.
- `/api/map` (5 API): cấu hình tâm bản đồ ĐH Quy Nhơn, tìm địa chỉ, reverse geocode, tính tuyến đường & khoảng cách, proxy tile bản đồ PNG.

## 3.5. Những chỗ khó đã gặp và cách nhóm giải quyết

### Khó khăn 1: Tránh nhận trùng 2 người vào cùng 1 tin xe máy (Race Condition)
- **Vấn đề:** Nếu có 2 đề nghị gửi vào cùng 1 tin có xe và chủ tin (hoặc 2 tab mở song song) bấm "Chấp nhận" gần như cùng lúc, cách kiểm tra `if (post.status === 'open')` thông thường có thể tạo ra 2 chuyến đi cho cùng 1 chỗ ngồi.
- **Cách giải quyết:** Trong `backend/controllers/requestController.js`, nhóm dùng thao tác cập nhật nguyên tử của MongoDB:
  ```js
  const post = await Post.findOneAndUpdate(
    { _id: r.post, status: 'open' },
    { status: 'full' },
    { new: true }
  );
  if (!post) throw bad('Tin đã đủ người hoặc không còn mở');
  ```
  Chỉ duy nhất 1 request cập nhật thành công; các đề nghị chờ còn lại được chuyển sang `rejected` ngay lập tức.

### Khó khăn 2: Giấu `GEOAPIFY_API_KEY` và kiểm soát hiệu năng bản đồ
- **Vấn đề:** Nếu gọi Geoapify trực tiếp từ React, `API Key` sẽ lộ công khai trong mã nguồn trình duyệt và dễ bị lạm dụng hết hạn mức miễn phí.
- **Cách giải quyết:** Xây dựng proxy hoàn toàn ở Backend (`backend/services/mapService.js` và `backend/routes/mapRoutes.js`):
  - Giữ `GEOAPIFY_API_KEY` duy nhất trong file `backend/.env` (đã thêm vào `.gitignore`).
  - Áp dụng **Rate Limiter** theo người dùng/IP: tối đa `60 lượt/phút` cho tìm kiếm/tính tuyến và `300 ô/phút` cho ảnh nền tile.
  - Cache tối đa `192` ô tile PNG trong RAM suốt 10 phút kèm kiểm tra chữ ký file PNG (`89 50 4E 47`) và giới hạn dung lượng `512 KB/tile`.
  - Bổ sung chuẩn hóa tiếng Việt không dấu (mở rộng từ viết tắt `thpt`, `thcs`, `dh`) giúp lọc kết quả tìm kiếm địa điểm chính xác hơn.

### Khó khăn 3: Đảm bảo an toàn dữ liệu và ảnh tải lên
- **Vấn đề:** Người dùng có thể chỉnh sửa request bằng DevTools để gửi giá âm, ngày trong quá khứ, hoặc tải file giả mạo ảnh/dung lượng lớn.
- **Cách giải quyết:**
  - Tập trung toàn bộ kiểm tra đầu vào ở thư mục `backend/validators/` (kiểm tra ngày giờ theo múi giờ Việt Nam `UTC+7`, chi phí `0–1.000.000đ`, lý do hủy ≥ 5 ký tự).
  - Ảnh tải lên qua Multer `memoryStorage` (giới hạn 5 MB) được đưa qua **Sharp** giải mã và mã hóa lại hoàn toàn sang `.webp`, loại bỏ rủi ro file giả mạo đuôi ảnh và giảm dung lượng lưu trữ.

### Khó khăn 4: Tối ưu trải nghiệm giao diện (UI/UX) sau khi tự đánh giá
- **Vấn đề ban đầu:** Phiên bản đầu có phần Hero quá cao đẩy thanh tìm kiếm xuống dưới màn hình đầu, chấm nền đè lên chữ gây khó đọc, và màu sắc nút chưa đồng bộ.
- **Cách giải quyết:** Rút gọn chiều cao Hero xuống ~`350px` trên nền xanh ngọc đậm (`#14624a`), vẽ bản đồ chấm LED khu vực Quy Nhơn có lớp gradient mask gọn quanh chữ, rút gọn 2 tab thành **"Tôi cần đi nhờ"** / **"Tôi có xe"**, bổ sung 4 chip tín hiệu an toàn, và thiết kế lại **Floating Glass Header** tự thu gọn `72px → 60px` khi cuộn trang.

---

# CHƯƠNG 4: KẾT QUẢ
*(Ảnh màn hình, số đo, dùng thử)*

## 4.1. Sản phẩm giao diện đã hoàn thiện

### 4.1.1. Trang chủ, Floating Glass Header và Tìm kiếm
- Header dạng kính mờ nổi (`backdrop-filter: blur(14px)`), tự thu gọn khi cuộn trang, hỗ trợ menu di động dạng sheet trượt.
- Hero bản đồ chấm LED khu vực Quy Nhơn (ĐH Quy Nhơn, KTX, Ghềnh Ráng, Ngô Mây, Đống Đa, Phú Tài, Nhơn Bình) kèm 4 tín hiệu an toàn.
- Hai tab chọn nhanh **"Tôi cần đi nhờ"** và **"Tôi có xe"** cùng thanh lọc theo khu vực xuất phát, điểm đến và ngày đi hiển thị ngay trong màn hình đầu tiên.

`[CHÈN ẢNH HÌNH 4.1: Trang chủ Kết Nối Sinh Viên (Header nổi + Hero bản đồ Quy Nhơn + Thanh tìm kiếm)]`

### 4.1.2. Đăng / Sửa tin có tích hợp Bản đồ Leaflet + Geoapify
- Sinh viên chọn **Điểm xuất phát (ghim xanh)** và **Điểm đến (ghim đỏ)** bằng cách tìm kiếm địa chỉ tiếng Việt, bấm trực tiếp hoặc kéo ghim trên bản đồ.
- Hệ thống tự động reverse geocode điền địa chỉ vào ô nhập, vẽ tuyến đường đi màu xanh và hiển thị **Khoảng cách dự kiến (km)** + **Thời gian di chuyển dự kiến (phút)** ngay bên dưới bản đồ.
- Hỗ trợ upload ảnh xe/tuyến đường (nén tự động sang `.webp`).

`[CHÈN ẢNH HÌNH 4.2: Màn hình Đăng tin đi chung với bản đồ chọn 2 ghim, tuyến đường và khung Khoảng cách / Thời gian dự kiến]`

### 4.1.3. Chi tiết tin, Gửi / Xử lý đề nghị và Lịch đi chung
- Trang chi tiết hiển thị thông tin người đăng, điểm đánh giá sao, bản đồ tuyến đường ở chế độ chỉ xem, khung gửi/rút đề nghị và nút báo cáo vi phạm.
- Trang **Đề nghị** tách 2 tab (nhận được / đã gửi); trang **Lịch của tôi** cho phép nhắn tin, hủy lịch có lý do, xác nhận hoàn tất và đánh giá 1–5 sao.

`[CHÈN ẢNH HÌNH 4.3: Trang Chi tiết tin (có bản đồ tuyến đường) và Trang Đề nghị / Lịch của tôi]`

### 4.1.4. Nhắn tin và Hồ sơ cá nhân
- Hộp thoại 2 cột tự động làm mới mỗi 5 giây, có tin nhắn hệ thống tự gửi khi lịch được xác nhận hoặc bị hủy, và badge đếm số cuộc trò chuyện chưa đọc trên header.
- Hồ sơ cá nhân cho phép cập nhật thông tin sinh viên, đổi ảnh đại diện (Sharp cắt vuông 256×256 `.webp`) và đổi mật khẩu.

`[CHÈN ẢNH HÌNH 4.4: Trang Tin nhắn và Trang Hồ sơ cá nhân]`

### 4.1.5. Phân hệ Quản trị viên (`/admin`)
- **Dashboard thống kê:** hiển thị số sinh viên, tin chờ duyệt, tin đang mở, số chuyến hoàn tất/hủy, báo cáo chờ xử lý và biểu đồ cột hoạt động 7 ngày gần nhất.
- **Kiểm duyệt tin:** duyệt / từ chối (kèm lý do) / gỡ tin.
- **Quản lý tài khoản:** tìm theo tên/email, khóa hoặc mở khóa tài khoản sinh viên.
- **Xử lý báo cáo vi phạm:** bỏ qua / nhắc nhở / gỡ tin vi phạm / khóa tài khoản.

`[CHÈN ẢNH HÌNH 4.5: Dashboard quản trị và các trang Kiểm duyệt tin / Quản lý tài khoản / Xử lý báo cáo]`

## 4.2. Số đo kỹ thuật và kết quả kiểm thử tự động

Các số liệu đo trực tiếp trên hệ thống thực tế của nhóm:

| Hạng mục đo | Kết quả thực tế |
|---|---|
| **Quy mô mã nguồn** | 15 trang React (11 trang sinh viên, 4 trang admin), 9 model Mongoose, 27 endpoint REST API. |
| **Thời gian build Frontend (`npm run build`)** | `2.04 giây` (Vite 6.4.6, 80 modules). |
| **Kích thước gói build (gzip)** | CSS: `12.22 kB` · JS: `154.25 kB` (đã gồm React, Router và Leaflet). |
| **Kiểm thử tích hợp API (`npm test`)** | **6/6 ca kiểm thử đạt (0 lỗi)** (file `backend/tests/api.test.js`). |
| **Các luồng đã được test tự động** | (1) Chặn khách chưa đăng nhập (`401` trên `/api/posts`, `/api/map/config`); (2) Đăng nhập & cấp cookie `HttpOnly`; (3) Upload avatar qua Multer + Sharp xuất `.webp`; (4) Đăng tin, chặn gửi đề nghị khi chưa duyệt, duyệt tin, bật/tắt hiển thị; (5) Gửi đề nghị → chặn tự chấp nhận → chấp nhận tạo lịch → nhắn tin → chặn hủy thiếu lý do → hủy hợp lệ; (6) Phân quyền 403 với sinh viên vào `/api/admin/stats` và 200 với Admin. |

`[CHÈN ẢNH HÌNH 4.6: Kết quả chạy npm test (6/6 pass) và MongoDB Compass hiển thị database ketnoisinhvien]`

## 4.3. Kịch bản dùng thử thực tế (End-to-End)
Nhóm đã thực hiện dùng thử đầy đủ vòng đời một chuyến đi thật trên máy cục bộ (`http://localhost:5000`, kết nối MongoDB 8.2):
1. Tài khoản A đăng ký mới → vào **Đăng tin có xe** → chọn điểm xuất phát tại khu vực Quy Nhơn và điểm đến tại ĐH Quy Nhơn trên bản đồ → hệ thống tính khoảng cách (km) & thời gian (phút) → đăng tin.
2. Đăng nhập tài khoản **Quản trị viên (`admin@knsv.edu.vn`)** → vào `/admin/posts` → duyệt tin của A.
3. Tài khoản B đăng ký mới → tìm tin trên Trang chủ → mở chi tiết xem bản đồ tuyến đường → gửi đề nghị đi chung.
4. Tài khoản A vào **Đề nghị** → bấm **Chấp nhận** → tin chuyển sang "Đã đủ người", lịch đi chung xuất hiện ở cả 2 tài khoản và hộp thoại nhắn tin tự tạo tin thông báo.
5. Hai tài khoản trao đổi điểm hẹn qua **Tin nhắn**; kiểm tra dữ liệu lưu thực tế trên **MongoDB Compass** (database `ketnoisinhvien`).

## 4.4. Đánh giá trung thực: Đã làm được và Chưa làm được

| Đã làm được | Chưa làm được (hạn chế hiện tại) |
|---|---|
| Đầy đủ toàn bộ chức năng theo sơ đồ Use Case cho Sinh viên (2 vai trò có xe / đi nhờ) và Quản trị viên; chặn hoàn toàn người chưa đăng nhập. | Tin nhắn đang dùng cơ chế hỏi định kỳ (polling 5 giây), **chưa dùng WebSocket (Socket.io)** nên chưa đạt độ trễ tức thời (< 1 giây). |
| Xác thực an toàn bằng `scrypt` + cookie `HttpOnly` + token băm SHA-256 trong MongoDB. | **Chưa gửi email OTP xác thực** tên miền email trường (`.edu.vn`) thật khi đăng ký. |
| Tích hợp bản đồ Leaflet + Geoapify qua Backend proxy (tìm địa chỉ, ghim 2 điểm, vẽ tuyến, tính km & phút). | Chưa có tìm kiếm chuyến theo **bán kính địa lý** (ví dụ: tìm tin trong vòng 2 km quanh điểm xuất phát) — hiện đang lọc theo văn bản khu vực và ngày. |
| Upload và chuẩn hóa ảnh sang `.webp` bằng Multer + Sharp; kiểm tra dữ liệu đầy đủ ở Backend. | Chưa có thông báo đẩy (Push Notification / Email) khi có đề nghị mới hoặc khi chuyến bị hủy. |
| Có bộ test tích hợp API tự động (`6/6 pass`) và giao diện responsive trên máy tính & điện thoại. | Chưa triển khai (deploy) lên máy chủ công khai trên Internet; hiện chạy cục bộ trên máy cá nhân. |

---

# CHƯƠNG 5: TỔNG KẾT
*(Kinh nghiệm gì? Đề xuất tương lai?)*

## 5.1. Kinh nghiệm rút ra trong quá trình thực hiện
1. **Phân tích nghiệp vụ trước khi viết code giúp giảm sửa sai rất nhiều:** Việc chốt sớm sơ đồ Use Case, mô hình 9 bảng dữ liệu và hợp đồng REST API (`docs/phan-tich-nghiep-vu.md`, `docs/api.md`) giúp Frontend và Backend khớp nhau ngay từ đầu, hạn chế sửa đi sửa lại cấu trúc.
2. **Không bao giờ chỉ kiểm tra dữ liệu ở Frontend:** Mọi ràng buộc quan trọng (quyền sở hữu tin, số chỗ ngồi, ngày giờ, khóa tài khoản, lý do hủy) đều phải kiểm tra lại ở Backend và tận dụng thao tác nguyên tử của cơ sở dữ liệu.
3. **Luôn đặt khóa API dịch vụ ngoài ở Backend:** Việc proxy Geoapify qua Express vừa bảo vệ `GEOAPIFY_API_KEY`, vừa giúp nhóm chủ động thêm cache tile và rate limit.
4. **Thiết kế giao diện phải gắn với thói quen người dùng:** Sau khi tự đánh giá lại bản giao diện đầu, việc rút ngắn Hero để đưa ô tìm kiếm lên màn hình đầu và tăng độ tương phản chữ đã cải thiện rõ rệt tính tiện dụng của website.

## 5.2. Đề xuất phát triển trong tương lai
1. **Xác thực sinh viên thực tế:** Tích hợp gửi mã OTP qua email trường (`.edu.vn`) hoặc duyệt thẻ sinh viên để nâng cao độ tin cậy của cộng đồng.
2. **Nhắn tin và thông báo thời gian thực:** Nâng cấp mục Tin nhắn và thông báo đề nghị sang **WebSocket (Socket.io)** kết hợp Web Push Notification.
3. **Tìm chuyến thông minh theo tọa độ (Geospatial Query):** Sử dụng `2dsphere index` của MongoDB trên trường `fromPoint` và `toPoint` đã lưu sẵn để gợi ý các chuyến đi ngang qua vị trí của sinh viên trong bán kính 1–3 km.
4. **Hỗ trợ lịch đi định kỳ theo thời khóa biểu:** Cho phép sinh viên đăng một lần cho lịch cố định (ví dụ: sáng Thứ 2 – Thứ 4 – Thứ 6) thay vì đăng lẻ từng ngày.
5. **Triển khai thực tế:** Đưa hệ thống lên môi trường Cloud (MongoDB Atlas + Render/VPS) kèm HTTPS để sinh viên trong trường có thể dùng thử trên điện thoại.

---

### TÀI LIỆU THAM KHẢO & NGUỒN MÃ CỦA DỰ ÁN
- Tài liệu phân tích nghiệp vụ: `docs/phan-tich-nghiep-vu.md`
- Đặc tả REST API: `docs/api.md`
- Hướng dẫn cài đặt và chạy dự án: `README.md`
- Mã nguồn kiểm thử tự động: `backend/tests/api.test.js`
- Tài liệu chính thức của React, Express, Mongoose, Sharp, Leaflet và Geoapify API.
