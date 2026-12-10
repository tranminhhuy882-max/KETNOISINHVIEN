// Hằng số dùng chung cho frontend và backend (ES module, không phụ thuộc thư viện).

export const POST_TYPES = { ride: 'Tin có xe', request: 'Nhu cầu đi chung' };

// open: đang hiển thị · hidden: chủ tin tạm tắt · full: đã có người đi cùng
// closed: chuyến đã kết thúc · removed: đã gỡ
export const POST_STATUS = {
  open: 'Đang hiển thị',
  hidden: 'Đã tạm ẩn',
  full: 'Đã đủ người',
  closed: 'Đã kết thúc',
  removed: 'Đã gỡ',
};

export const MODERATION_STATUS = { pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Bị từ chối' };

export const REQUEST_STATUS = {
  pending: 'Chờ phản hồi',
  accepted: 'Đã chấp nhận',
  rejected: 'Đã từ chối',
  withdrawn: 'Đã rút',
};

export const TRIP_STATUS = { confirmed: 'Đã xác nhận', completed: 'Đã hoàn tất', cancelled: 'Đã hủy' };

export const REPORT_REASONS = {
  spam: 'Spam / quảng cáo',
  fake: 'Thông tin giả mạo',
  harass: 'Quấy rối, xúc phạm',
  no_show: 'Hẹn nhưng không đến',
  unsafe: 'Lái xe không an toàn',
  other: 'Lý do khác',
};

export const REPORT_STATUS = { pending: 'Chờ xử lý', resolved: 'Đã xử lý', dismissed: 'Đã bỏ qua' };

export const REPORT_ACTIONS = {
  dismiss: 'Bỏ qua',
  warn: 'Nhắc nhở',
  lock_user: 'Khóa tài khoản',
  remove_post: 'Gỡ tin',
};

export const USER_STATUS = { active: 'Đang hoạt động', locked: 'Đã khóa' };
export const ROLES = { student: 'Sinh viên', admin: 'Quản trị viên' };

export const LIMITS = {
  nameMin: 2,
  nameMax: 80,
  passwordMin: 6,
  placeMax: 120,
  noteMax: 500,
  requestMessageMax: 300,
  messageMax: 1000,
  reasonMin: 5,
  costMax: 1000000,
  imageMaxMB: 5,
};

export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
