# Kết Nối Sinh Viên — Website đi chung xe máy đến trường

Website kết nối sinh viên cùng trường có xe máy với sinh viên cần đi chung, chia sẻ chi phí di chuyển và xây dựng cộng đồng đi học an toàn.

## Công nghệ sử dụng
- **Frontend:** React, Vite, JavaScript, CSS, React Router, React Context, gọi REST API bằng `fetch()`.
- **Backend:** Node.js, Express, Mongoose (MongoDB).
- **Bảo mật & Upload:** Cookie phiên `HttpOnly` (token băm SHA-256 trong MongoDB), mật khẩu băm `scrypt` + salt, upload ảnh bằng `Multer` và chuẩn hóa sang WebP bằng `Sharp`.

## Cấu trúc thư mục
```text
KETNOISINHVIEN/
├── frontend/              # React + Vite
│   └── src/
│       ├── components/    # Thành phần dùng lại (PostCard, Modal, ReportModal, Avatar...)
│       ├── pages/
│       │   ├── customer/  # Trang khách & sinh viên
│       │   └── admin/     # Trang quản trị (Dashboard, Kiểm duyệt, Tài khoản, Báo cáo)
│       ├── layouts/       # CustomerLayout, AdminLayout
│       ├── routes/        # Điều hướng & bảo vệ route
│       ├── context/       # AuthContext, ToastContext
│       ├── hooks/         # useAsync, usePosts, useMessages
│       ├── services/      # Gọi REST API bằng fetch()
│       ├── constants/     # Hằng số giao diện & dùng chung
│       ├── utils/         # Định dạng tiền, ngày giờ
│       └── styles/        # CSS responsive
├── backend/               # Node.js + Express + Mongoose
│   ├── server.js          # Khởi động server & MongoDB
│   ├── app.js             # Cấu hình Express app
│   ├── routes/            # Định tuyến API
│   ├── middlewares/       # Xác thực cookie, Multer, xử lý lỗi
│   ├── controllers/       # Tiếp nhận request/response
│   ├── services/          # Nghiệp vụ, Sharp xử lý ảnh, bảo mật
│   ├── models/            # Schema Mongoose
│   ├── validators/        # Kiểm tra dữ liệu đầu vào
│   ├── config/            # Biến môi trường, kết nối DB, seed dữ liệu mẫu
│   ├── uploads/           # Ảnh đã xử lý (WebP)
│   ├── tests/             # Kiểm thử tích hợp API
│   └── .env.example       # Mẫu cấu hình (không đưa .env lên GitHub)
├── shared/                # Hằng số dùng chung frontend & backend
├── docs/                  # Phân tích nghiệp vụ & đặc tả REST API
└── README.md
```

## Tài liệu thiết kế
- Phân tích nghiệp vụ, luồng hoạt động & mô hình dữ liệu: [docs/phan-tich-nghiep-vu.md](docs/phan-tich-nghiep-vu.md)
- Đặc tả REST API: [docs/api.md](docs/api.md)

## Cài đặt & chạy chương trình

Yêu cầu: **Node.js ≥ 20**.

1. **Cài thư viện:**
   ```bash
   npm run install:all
   ```
2. **Cấu hình môi trường (tùy chọn):**
   - Sao chép `backend/.env.example` thành `backend/.env`.
   - Nếu đã cài MongoDB trên máy hoặc dùng MongoDB Atlas, điền `MONGODB_URI=...`.
   - Nếu **để trống `MONGODB_URI`**, backend tự khởi chạy MongoDB cục bộ (`mongodb-memory-server`) và lưu dữ liệu tại `backend/data/db`.
3. **Chạy chế độ phát triển (Frontend + Backend):**
   ```bash
   npm run dev
   ```
   - Giao diện: `http://localhost:5173`
   - API Backend: `http://localhost:5000`
4. **Hoặc build & chạy chung một cổng:**
   ```bash
   npm run build
   npm start
   ```
   Mở `http://localhost:5000`.
5. **Chạy test tự động:**
   ```bash
   npm test
   ```

## Tài khoản mẫu (tạo tự động khi DB trống)
| Vai trò | Email | Mật khẩu |
|---|---|---|
| Quản trị viên | `admin@knsv.edu.vn` | `admin123` |
| Sinh viên (có xe) | `nam@sv.edu.vn` | `123456` |
| Sinh viên (có xe) | `ha@sv.edu.vn` | `123456` |
| Sinh viên (đi chung) | `anh@sv.edu.vn` | `123456` |
| Sinh viên (đi chung) | `linh@sv.edu.vn` | `123456` |
