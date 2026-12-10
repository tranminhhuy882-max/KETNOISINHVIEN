import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(crypto.scrypt);

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const bad = (m) => new HttpError(400, m);
export const unauthorized = (m = 'Vui lòng đăng nhập để tiếp tục') => new HttpError(401, m);
export const forbidden = (m = 'Bạn không có quyền thực hiện thao tác này') => new HttpError(403, m);
export const notFound = (m = 'Không tìm thấy dữ liệu') => new HttpError(404, m);
export const conflict = (m) => new HttpError(409, m);

export const text = (v, max = 200) => (v == null ? '' : String(v).trim().slice(0, max));
export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const sameId = (a, b) => a != null && b != null && String(a._id ?? a) === String(b._id ?? b);
export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const key = await scrypt(String(pw), salt, 64);
  return `${salt}:${key.toString('hex')}`;
}

export async function verifyPassword(pw, stored) {
  const [salt, hex] = String(stored || '').split(':');
  if (!salt || !hex) return false;
  const key = await scrypt(String(pw), salt, 64);
  const buf = Buffer.from(hex, 'hex');
  return buf.length === key.length && crypto.timingSafeEqual(buf, key);
}

export const newToken = () => crypto.randomBytes(32).toString('hex');
export const hashToken = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');

export function toDepartAt(date, time) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const d = new Date(`${date}T${time}:00+07:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function vnDate(offsetDays = 0) {
  return new Date(Date.now() + 7 * 3600e3 + offsetDays * 86400e3).toISOString().slice(0, 10);
}

export function fmtVN(d) {
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(d));
}
