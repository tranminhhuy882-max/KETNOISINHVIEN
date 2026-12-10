import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import * as ctrl from '../controllers/requestController.js';

const router = Router();
router.use(requireAuth);
router.get('/sent', ctrl.listSent);
router.get('/received', ctrl.listReceived);
router.post('/', ctrl.createRequest);
router.post('/:id/withdraw', ctrl.withdrawRequest);
router.post('/:id/reject', ctrl.rejectRequest);
router.post('/:id/accept', ctrl.acceptRequest);
export default router;
