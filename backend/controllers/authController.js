import mongoose from 'mongoose';
import { User } from '../models/index.js';
import { endSession, startSession } from '../middlewares/auth.js';
import { bad, conflict, forbidden, hashPassword, notFound, unauthorized, verifyPassword } from '../services/common.js';
import { ratingsFor, selfUser } from '../services/userService.js';
import { validateLogin, validateRegister } from '../validators/authValidator.js';

export async function register(req, res) {
  const data = validateRegister(req.body);
  if (await User.exists({ email: data.email })) throw conflict('Email này đã được đăng ký');
  const user = await User.create({
    name: data.name,
    email: data.email,
    passwordHash: await hashPassword(data.password),
    faculty: data.faculty,
    year: data.year,
  });
  await startSession(res, user);
  res.status(201).json({ user: selfUser(user) });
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
  await startSession(res, user);
  const ratings = await ratingsFor([user._id]);
  res.json({ user: selfUser(user, ratings[String(user._id)]) });
}

export async function logout(req, res) {
  await endSession(req, res);
  res.json({ ok: true });
}

export async function me(req, res) {
  if (!req.user) return res.json({ user: null });
  const ratings = await ratingsFor([req.user._id]);
  res.json({ user: selfUser(req.user, ratings[String(req.user._id)]) });
}

function assertDemoEnabled() {
  if (process.env.NODE_ENV === 'production' && process.env.DEMO_SWITCH !== 'true') {
    throw forbidden('Chức năng chuyển nhanh tài khoản chỉ bật ở chế độ demo.');
  }
}

export async function listDemoAccounts(_req, res) {
  assertDemoEnabled();
  const users = await User.find({ status: 'active' })
    .select('name email role faculty year')
    .sort({ role: 1, name: 1 })
    .limit(30)
    .lean();
  res.json({ accounts: users });
}

export async function demoSwitchAccount(req, res) {
  assertDemoEnabled();
  const userId = req.body?.userId;
  if (!mongoose.isValidObjectId(userId)) throw bad('Mã tài khoản không hợp lệ');
  const target = await User.findById(userId);
  if (!target) throw notFound('Không tìm thấy tài khoản');
  if (target.status === 'locked') throw forbidden('Tài khoản này đang bị khóa');

  await endSession(req, res);
  await startSession(res, target);
  const ratings = await ratingsFor([target._id]);
  res.json({ user: selfUser(target, ratings[String(target._id)]) });
}
