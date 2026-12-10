import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import * as ctrl from '../controllers/conversationController.js';

const router = Router();
router.use(requireAuth);
router.get('/', ctrl.listConversations);
router.get('/unread-count', ctrl.unreadCount);
router.post('/', ctrl.openConversation);
router.get('/:id/messages', ctrl.listMessages);
router.post('/:id/messages', ctrl.sendMessage);
export default router;
