import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middlewares/auth.js';
import { analyzePostModeration } from '../services/aiService.js';

const router = Router();
const buckets = new Map();

function limitAiChecks(req, res, next) {
  const now = Date.now();
  for (const [k, v] of buckets) {
    if (v.until <= now) buckets.delete(k);
  }
  const key = String(req.user?._id || req.ip || 'admin');
  const entry = buckets.get(key) || { count: 0, until: now + 60_000 };
  entry.count += 1;
  buckets.set(key, entry);
  if (entry.count > 20) {
    return res.status(429).json({ message: 'Bạn gọi AI kiểm tra quá nhanh. Vui lòng chờ một phút.' });
  }
  return next();
}

router.use(requireAuth, requireAdmin);

router.post('/check-post', limitAiChecks, async (req, res, next) => {
  try {
    const analysis = await analyzePostModeration(req.body?.postId);
    res.json({ analysis });
  } catch (err) {
    next(err);
  }
});

router.use((err, _req, res, _next) => {
  const status = Number.isInteger(err.status) ? err.status : 500;
  res.status(status).json({
    message: status === 500 ? 'Lỗi máy chủ AI.' : err.message,
  });
});

export default router;
