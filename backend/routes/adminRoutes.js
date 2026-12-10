import { Router } from 'express';
import { requireAdmin } from '../middlewares/auth.js';
import * as ctrl from '../controllers/adminController.js';

const router = Router();
router.use(requireAdmin);
router.get('/stats', ctrl.getStats);
router.get('/posts', ctrl.listPosts);
router.post('/posts/:id/moderate', ctrl.moderatePost);
router.post('/posts/:id/remove', ctrl.removePost);
router.get('/users', ctrl.listUsers);
router.patch('/users/:id/status', ctrl.updateUserStatus);
router.get('/reports', ctrl.listReports);
router.post('/reports/:id/resolve', ctrl.resolveReport);
export default router;
