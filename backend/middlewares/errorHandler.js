import { LIMITS } from '../../shared/constants.js';

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message;
  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors)[0]?.message || 'Dữ liệu không hợp lệ';
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Mã định danh không hợp lệ';
  } else if (err.code === 11000) {
    status = 409;
    message = 'Dữ liệu đã tồn tại';
  } else if (err.name === 'MulterError') {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? `Ảnh tối đa ${LIMITS.imageMaxMB} MB` : 'Tải ảnh thất bại';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Dữ liệu gửi lên không hợp lệ';
  }
  if (status >= 500) {
    console.error(err);
    message = 'Lỗi máy chủ, vui lòng thử lại';
  }
  res.status(status).json({ message });
}
