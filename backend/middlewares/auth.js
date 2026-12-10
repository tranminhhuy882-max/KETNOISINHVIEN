import { Session, User } from '../models/index.js';
import { env } from '../config/env.js';
import { forbidden, hashToken, newToken, unauthorized } from '../services/common.js';

export const COOKIE_NAME = 'knsv_sid';
const MAX_AGE = 7 * 24 * 3600 * 1000;

export async function startSession(res, user, { canDemoSwitch = false } = {}) {
  const token = newToken();
  const allowSwitch = Boolean(canDemoSwitch || user.role === 'admin');
  await Session.create({
    tokenHash: hashToken(token),
    user: user._id,
    canDemoSwitch: allowSwitch,
    expiresAt: new Date(Date.now() + MAX_AGE),
  });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProd,
    maxAge: MAX_AGE,
    path: '/',
  });
  return allowSwitch;
}

export async function endSession(req, res) {
  const token = req.cookies?.[COOKIE_NAME];
  if (token) await Session.deleteOne({ tokenHash: hashToken(token) });
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

export async function loadUser(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  req.canDemoSwitch = false;
  if (token) {
    const session = await Session.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } });
    if (session) {
      const user = await User.findById(session.user);
      if (user && user.status === 'active') {
        req.user = user;
        req.canDemoSwitch = Boolean(session.canDemoSwitch || user.role === 'admin');
      }
    }
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return next(unauthorized());
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) return next(unauthorized());
  if (req.user.role !== 'admin') return next(forbidden('Chỉ quản trị viên được truy cập'));
  next();
}
