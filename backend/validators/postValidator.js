import { LIMITS } from '../../shared/constants.js';
import { bad, text, toDepartAt } from '../services/common.js';
import { urbanMotorbikeSeconds, validatePoint } from '../services/mapService.js';

const MIN_LEAD_MINUTES = 15;

function parseOptionalPoint(raw) {
  if (raw === undefined || raw === null || raw === '' || raw === 'null') return null;
  return validatePoint(raw);
}

export function validatePostInput(body, fixedType = null) {
  const b = body ?? {};
  const type = fixedType || b.type;
  if (!['ride', 'request'].includes(type)) throw bad('Loại tin không hợp lệ');
  const from = text(b.from, LIMITS.placeMax);
  const to = text(b.to, LIMITS.placeMax);
  if (!from || !to) throw bad('Vui lòng nhập điểm xuất phát và điểm đến');
  const date = String(b.date ?? '');
  const time = String(b.time ?? '');
  const departAt = toDepartAt(date, time);
  if (!departAt) throw bad('Ngày giờ không hợp lệ');
  const now = new Date();
  if (departAt <= now) throw bad('Thời gian đi phải sau thời điểm hiện tại');
  if (departAt.getTime() - now.getTime() < MIN_LEAD_MINUTES * 60 * 1000) {
    throw bad(`Vui lòng đăng tin trước giờ khởi hành ít nhất ${MIN_LEAD_MINUTES} phút để kịp kiểm duyệt và tìm người đi cùng.`);
  }

  const dist = b.distanceMeters !== undefined && b.distanceMeters !== '' && b.distanceMeters !== 'null'
    ? Number(b.distanceMeters)
    : null;
  const dur = b.durationSeconds !== undefined && b.durationSeconds !== '' && b.durationSeconds !== 'null'
    ? Number(b.durationSeconds)
    : null;
  const distanceMeters = Number.isFinite(dist) && dist >= 0 ? Math.round(dist) : null;
  const durationSeconds = Number.isFinite(dur) && dur >= 0 ? Math.round(dur) : null;

  const rawArrival = String(b.targetArrivalTime ?? '').trim();
  let targetArrivalTime = '';
  if (rawArrival) {
    if (!/^\d{2}:\d{2}$/.test(rawArrival)) throw bad('Giờ cần có mặt không hợp lệ');
    const arrDate = toDepartAt(date, rawArrival);
    if (!arrDate || arrDate <= departAt) {
      throw bad('Giờ cần có mặt tại trường phải sau giờ khởi hành');
    }
    const minTravelSec =
      durationSeconds ?? (distanceMeters ? urbanMotorbikeSeconds(distanceMeters) : 0);
    const availableSec = Math.floor((arrDate.getTime() - departAt.getTime()) / 1000);
    if (minTravelSec > 0 && availableSec < minTravelSec) {
      throw bad(
        `Khoảng thời gian từ giờ khởi hành đến giờ cần có mặt (${Math.floor(availableSec / 60)} phút) không đủ để di chuyển tuyến này (cần ít nhất ${Math.ceil(minTravelSec / 60)} phút với tốc độ tối đa 40 km/h nội đô).`,
      );
    }
    targetArrivalTime = rawArrival;
  }

  const cost = Number(b.cost ?? 0);
  if (!Number.isFinite(cost) || cost < 0 || cost > LIMITS.costMax) {
    throw bad(`Chi phí không hợp lệ (0 – ${LIMITS.costMax.toLocaleString('vi-VN')}đ)`);
  }
  const vehicle = text(b.vehicle, 80);
  if (type === 'ride' && !vehicle) throw bad('Vui lòng nhập dòng xe');
  const helmet = type === 'ride' ? b.helmet === true || b.helmet === 'true' || b.helmet === 'on' : false;
  const fromPoint = parseOptionalPoint(b.fromPoint);
  const toPoint = parseOptionalPoint(b.toPoint);

  return {
    type,
    from,
    to,
    fromPoint,
    toPoint,
    distanceMeters,
    durationSeconds,
    date,
    time,
    targetArrivalTime,
    departAt,
    cost: Math.round(cost),
    vehicle: type === 'ride' ? vehicle : '',
    helmet,
    note: text(b.note, LIMITS.noteMax),
  };
}
