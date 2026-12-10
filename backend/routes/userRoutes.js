import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { uploadImage } from '../middlewares/upload.js';
import * as ctrl from '../controllers/userController.js';

const router = Router();
router.use(requireAuth);
router.get('/me', ctrl.getMe);
router.get('/me/warnings', ctrl.listMyWarnings);
router.put('/me', ctrl.updateMe);
router.post('/me/avatar', uploadImage.single('avatar'), ctrl.uploadAvatar);
router.put('/me/password', ctrl.changePassword);
router.get('/:id', ctrl.getPublicProfile);
export default router;
