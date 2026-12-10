import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import {
  MAP_ORIGIN_LABEL,
  MAP_ORIGIN_POINT,
  fail,
  searchLocations,
  reverseLocation,
  drivingRoute,
  calculatePickupDetour,
  mapTile,
} from '../services/mapService.js';

const router = Router();
router.use(requireAuth);
const send = (res, data) => res.status(200).json({ success: true, data });

function createRateLimiter(maxPerMinute, message) {
  const buckets = new Map();
  return (req, _res, next) => {
    const now = Date.now();
    for (const [k, v] of buckets) if (v.until <= now) buckets.delete(k);
    const key = req.user?._id ? String(req.user._id) : req.ip || 'anonymous';
    if (buckets.size >= 10000 && !buckets.has(key)) fail(429, 'Hệ thống bản đồ đang bận.');
    const entry = buckets.get(key) || { count: 0, until: now + 60_000 };
    entry.count++;
    buckets.set(key, entry);
    if (entry.count > maxPerMinute) fail(429, message);
    next();
  };
}

const limitQueries = createRateLimiter(60, 'Bạn tra bản đồ quá nhanh. Vui lòng chờ một phút.');
const limitTiles = createRateLimiter(300, 'Bạn di chuyển bản đồ quá nhanh. Vui lòng thử lại sau một phút.');

router.get('/config', (_req, res) => {
  send(res, {
    origin: MAP_ORIGIN_LABEL,
    originPoint: MAP_ORIGIN_POINT,
    freeZone: null,
  });
});

router.get('/search', limitQueries, async (req, res, next) => {
  try {
    send(res, await searchLocations(req.query.text));
  } catch (err) {
    next(err);
  }
});

router.post('/reverse', limitQueries, async (req, res, next) => {
  try {
    send(res, await reverseLocation(req.body?.point));
  } catch (err) {
    next(err);
  }
});

// Hỗ trợ cả { fromPoint, toPoint } (2 điểm tùy chọn) và { point } (từ ĐH Quy Nhơn tới point)
router.post('/route', limitQueries, async (req, res, next) => {
  try {
    const { fromPoint, toPoint, point } = req.body ?? {};
    const data =
      fromPoint && toPoint
        ? await drivingRoute(toPoint, fromPoint)
        : await drivingRoute(toPoint || point, fromPoint || MAP_ORIGIN_POINT);
    send(res, data);
  } catch (err) {
    next(err);
  }
});

router.post('/detour', limitQueries, async (req, res, next) => {
  try {
    send(res, await calculatePickupDetour(req.body ?? {}));
  } catch (err) {
    next(err);
  }
});

router.get('/tiles/:z/:x/:y.png', limitTiles, async (req, res, next) => {
  try {
    const tile = await mapTile(req.params);
    res
      .set({
        'Content-Type': 'image/png',
        'Cache-Control': 'private, max-age=600',
        'X-Content-Type-Options': 'nosniff',
      })
      .send(tile);
  } catch (err) {
    next(err);
  }
});

router.use((err, _req, res, _next) => {
  const status = Number.isInteger(err.status) ? err.status : 500;
  res.status(status).json({
    success: false,
    message: status === 500 ? 'Lỗi máy chủ bản đồ.' : err.message,
  });
});

export default router;
