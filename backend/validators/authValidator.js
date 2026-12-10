import { LIMITS } from '../../shared/constants.js';
import { bad, isEmail, text } from '../services/common.js';

export function validateRegisterOtpRequest(body) {
  const b = body ?? {};
  const name = text(b.name, LIMITS.nameMax);
  const email = text(b.email, 120).toLowerCase();
  const password = String(b.password ?? '');
  if (name.length < LIMITS.nameMin) throw bad('Vui lòng nhập họ tên');
  if (!isEmail(email)) throw bad('Email không hợp lệ');
  if (password.length < LIMITS.passwordMin) throw bad(`Mật khẩu tối thiểu ${LIMITS.passwordMin} ký tự`);
  return {
    name,
    email,
    password,
    faculty: text(b.faculty, 100),
    year: text(b.year, 20),
  };
}

export function validateRegister(body) {
  const base = validateRegisterOtpRequest(body);
  const otp = text(body?.otp, 10).replace(/\s+/g, '');
  if (!/^\d{6}$/.test(otp)) throw bad('Vui lòng nhập đủ 6 chữ số mã xác thực OTP');
  return { ...base, otp };
}

export function validateLogin(body) {
  const b = body ?? {};
  const email = text(b.email, 120).toLowerCase();
  const password = String(b.password ?? '');
  if (!email || !password) throw bad('Vui lòng nhập email và mật khẩu');
  return { email, password };
}

export function validateForgotPasswordRequest(body) {
  const email = text(body?.email, 120).toLowerCase();
  if (!isEmail(email)) throw bad('Vui lòng nhập địa chỉ email hợp lệ');
  return { email };
}

export function validateResetPassword(body) {
  const { email } = validateForgotPasswordRequest(body);
  const otp = text(body?.otp, 10).replace(/\s+/g, '');
  const newPassword = String(body?.newPassword ?? '');
  if (!/^\d{6}$/.test(otp)) throw bad('Vui lòng nhập đủ 6 chữ số mã xác thực OTP');
  if (newPassword.length < LIMITS.passwordMin) throw bad(`Mật khẩu mới tối thiểu ${LIMITS.passwordMin} ký tự`);
  return { email, otp, newPassword };
}

export function validateProfile(body) {
  const b = body ?? {};
  const name = text(b.name, LIMITS.nameMax);
  if (name.length < LIMITS.nameMin) throw bad('Vui lòng nhập họ tên');
  const phone = text(b.phone, 20);
  if (phone && !/^[0-9+\s.-]{8,20}$/.test(phone)) throw bad('Số điện thoại không hợp lệ');
  return {
    name,
    phone,
    faculty: text(b.faculty, 100),
    year: text(b.year, 20),
    bio: text(b.bio, LIMITS.noteMax),
  };
}

export function validatePasswordChange(body) {
  const b = body ?? {};
  const currentPassword = String(b.currentPassword ?? '');
  const newPassword = String(b.newPassword ?? '');
  if (!currentPassword) throw bad('Vui lòng nhập mật khẩu hiện tại');
  if (newPassword.length < LIMITS.passwordMin) throw bad(`Mật khẩu mới tối thiểu ${LIMITS.passwordMin} ký tự`);
  return { currentPassword, newPassword };
}
