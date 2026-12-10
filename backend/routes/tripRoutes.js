import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { uploadImage } from '../middlewares/upload.js';
import * as ctrl from '../controllers/tripController.js';

const router = Router();
router.use(requireAuth);
router.get('/', ctrl.listTrips);
router.post('/:id/late', ctrl.reportLate);
router.post('/:id/late/respond', ctrl.respondLate);
router.post('/:id/cancel', uploadImage.single('proof'), ctrl.cancelTrip);
router.post('/:id/complete', ctrl.completeTrip);
router.post('/:id/review', ctrl.reviewTrip);
export default router;
