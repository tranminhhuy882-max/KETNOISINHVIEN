import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { EmailOtp, Session, User } from '../models/index.js';
import { endSession, startSession } from '../middlewares/auth.js';
import { bad, conflict, forbidden, hashPassword, hashToken, notFound, unauthorized, verifyPassword } from '../services/common.js';
import { sendOtpEmail } from '../services/emailService.js';
import { ratingsFor, selfUser } from '../services/userService.js';
import {
  validateForgotPasswordRequest,
  validateLogin,
  validateRegister,
  validateRegisterOtpRequest,
  validateResetPassword,
} from '../validators/authValidator.js';

const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

async function issueEmailOtp({ email, name, purpose }) {
  const now = new Date();
  const existing = await EmailOtp.findOne({ email, purpose });
  if (existing && now.getTime() - existing.lastSentAt.getTime() < OTP_COOLDOWN_MS) {
    const waitSec = Math.ceil((OTP_COOLDOWN_MS - (now.getTime() - existing.lastSentAt.getTime())) / 1000);
    const err = new Error(`Vui lòng chờ ${waitSec} giây trước khi gửi lại mã OTP`);
    err.status = 429;
    throw err;
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const otpHash = hashToken(`${purpose}:${email}:${code}`);
  await EmailOtp.findOneAndUpdate(
    { email, purpose },
    {
      email,
      purpose,
      otpHash,
      attempts: 0,
      lastSentAt: now,
      expiresAt: new Date(now.getTime() + OTP_TTL_MS),
    },
    { upsert: true, new: true },
  );

  try {
    const mailResult = await sendOtpEmail({ to: email, name, code, purpose });
    return {
      ok: true,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      cooldownSeconds: Math.floor(OTP_COOLDOWN_MS / 1000),
      ...(mailResult.devOtp ? { devOtp: mailResult.devOtp } : {}),
    };
  } catch (err) {
    await EmailOtp.deleteOne({ email, purpose }).catch(() => {});
    throw err;
  }
}

async function verifyAndConsumeOtp({ email, otp, purpose }) {
  const record = await EmailOtp.findOne({ email, purpose });
  if (!record || record.expiresAt.getTime() <= Date.now()) {
    if (record) await EmailOtp.deleteOne({ _id: record._id }).catch(() => {});
    throw bad('Mã OTP đã hết hạn hoặc chưa được gửi, vui lòng yêu cầu mã mới');
  }
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    await EmailOtp.deleteOne({ _id: record._id }).catch(() => {});
    throw bad('Bạn đã nhập sai OTP quá 5 lần, vui lòng gửi lại mã mới');
  }
  const expectedHash = hashToken(`${purpose}:${email}:${otp}`);
  if (expectedHash !== record.otpHash) {
    record.attempts += 1;
    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      await EmailOtp.deleteOne({ _id: record._id }).catch(() => {});
      throw bad('Bạn đã nhập sai OTP quá 5 lần, vui lòng gửi lại mã mới');
    }
    await record.save();
    throw bad(`Mã OTP không chính xác (còn ${OTP_MAX_ATTEMPTS - record.attempts} lần thử)`);
  }
  await EmailOtp.deleteOne({ _id: record._id });
}

export async function sendRegisterOtp(req, res) {
  const data = validateRegisterOtpRequest(req.body);
  if (await User.exists({ email: data.email })) throw conflict('Email này đã được đăng ký');
  const payload = await issueEmailOtp({ email: data.email, name: data.name, purpose: 'register' });
  res.json(payload);
}

export async function register(req, res) {
  const data = validateRegister(req.body);
  if (await User.exists({ email: data.email })) throw conflict('Email này đã được đăng ký');

  await verifyAndConsumeOtp({ email: data.email, otp: data.otp, purpose: 'register' });

  const user = await User.create({
    name: data.name,
    email: data.email,
    passwordHash: await hashPassword(data.password),
    faculty: data.faculty,
    year: data.year,
  });
  const canDemoSwitch = await startSession(res, user);
  res.status(201).json({ user: { ...selfUser(user), canDemoSwitch } });
}

export async function sendResetPasswordOtp(req, res) {
  const { email } = validateForgotPasswordRequest(req.body);
  const user = await User.findOne({ email });
  if (!user) throw notFound('Không tìm thấy tài khoản với email này');
  if (user.status === 'locked') {
    throw forbidden(`Tài khoản đã bị khóa${user.lockReason ? `: ${user.lockReason}` : ''}`);
  }
  const payload = await issueEmailOtp({ email: user.email, name: user.name, purpose: 'reset' });
  res.json(payload);
}

export async function resetPassword(req, res) {
  const { email, otp, newPassword } = validateResetPassword(req.body);
  const user = await User.findOne({ email });
  if (!user) throw notFound('Không tìm thấy tài khoản với email này');
  if (user.status === 'locked') {
    throw forbidden(`Tài khoản đã bị khóa${user.lockReason ? `: ${user.lockReason}` : ''}`);
  }

  await verifyAndConsumeOtp({ email: user.email, otp, purpose: 'reset' });

  user.passwordHash = await hashPassword(newPassword);
  await user.save();
  // Hủy toàn bộ phiên cũ sau khi đặt lại mật khẩu rồi đăng nhập phiên mới
  await Session.deleteMany({ user: user._id });
  const canDemoSwitch = await startSession(res, user);
  const ratings = await ratingsFor([user._id]);
  res.json({ user: { ...selfUser(user, ratings[String(user._id)]), canDemoSwitch } });
}

export async function login(req, res) {
  const { email, password } = validateLogin(req.body);
  const user = await User.findOne({ email });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw unauthorized('Email hoặc mật khẩu không đúng');
  }
  if (user.status === 'locked') {
    throw forbidden(`Tài khoản đã bị khóa${user.lockReason ? `: ${user.lockReason}` : ''}`);
  }
  const canDemoSwitch = await startSession(res, user);
  const ratings = await ratingsFor([user._id]);
  res.json({ user: { ...selfUser(user, ratings[String(user._id)]), canDemoSwitch } });
}

export async function logout(req, res) {
  await endSession(req, res);
  res.json({ ok: true });
}

export async function me(req, res) {
  if (!req.user) return res.json({ user: null });
  const ratings = await ratingsFor([req.user._id]);
  res.json({ user: { ...selfUser(req.user, ratings[String(req.user._id)]), canDemoSwitch: Boolean(req.canDemoSwitch) } });
}

function assertDemoAllowed(req) {
  if (process.env.NODE_ENV === 'production' && process.env.DEMO_SWITCH !== 'true') {
    throw forbidden('Chức năng chuyển nhanh tài khoản chỉ bật ở chế độ demo.');
  }
  if (!req.canDemoSwitch) {
    throw forbidden('Chỉ quản trị viên mới có quyền mở chức năng chuyển nhanh tài khoản.');
  }
}

export async function listDemoAccounts(req, res) {
  assertDemoAllowed(req);
  const users = await User.find({ status: 'active' })
    .select('name email role faculty year')
    .sort({ role: 1, name: 1 })
    .limit(30)
    .lean();
  res.json({ accounts: users });
}

export async function demoSwitchAccount(req, res) {
  assertDemoAllowed(req);
  const userId = req.body?.userId;
  if (!mongoose.isValidObjectId(userId)) throw bad('Mã tài khoản không hợp lệ');
  const target = await User.findById(userId);
  if (!target) throw notFound('Không tìm thấy tài khoản');
  if (target.status === 'locked') throw forbidden('Tài khoản này đang bị khóa');

  const oldToken = req.cookies?.knsv_sid;
  if (oldToken) await Session.deleteOne({ tokenHash: hashToken(oldToken) });
  const canDemoSwitch = await startSession(res, target, { canDemoSwitch: true });
  const ratings = await ratingsFor([target._id]);
  res.json({ user: { ...selfUser(target, ratings[String(target._id)]), canDemoSwitch } });
}
