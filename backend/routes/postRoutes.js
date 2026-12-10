import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { uploadImage } from '../middlewares/upload.js';
import * as ctrl from '../controllers/postController.js';

const router = Router();
router.use(requireAuth);
router.get('/', ctrl.listPosts);
router.get('/mine', ctrl.listMyPosts);
router.get('/:id', ctrl.getPost);
router.post('/', uploadImage.single('image'), ctrl.createPost);
router.put('/:id', uploadImage.single('image'), ctrl.updatePost);
router.patch('/:id/visibility', ctrl.toggleVisibility);
router.delete('/:id', ctrl.deletePost);
export default router;
