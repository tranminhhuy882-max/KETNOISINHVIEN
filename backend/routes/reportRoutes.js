import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { createReport } from '../controllers/reportController.js';

const router = Router();
router.use(requireAuth);
router.post('/', createReport);
export default router;
