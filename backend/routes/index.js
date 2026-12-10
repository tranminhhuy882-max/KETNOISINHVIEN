import { Router } from 'express';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import postRoutes from './postRoutes.js';
import requestRoutes from './requestRoutes.js';
import tripRoutes from './tripRoutes.js';
import conversationRoutes from './conversationRoutes.js';
import reportRoutes from './reportRoutes.js';
import adminRoutes from './adminRoutes.js';
import mapRoutes from './mapRoutes.js';
import aiRoutes from './aiRoutes.js';

const router = Router();
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/posts', postRoutes);
router.use('/requests', requestRoutes);
router.use('/trips', tripRoutes);
router.use('/conversations', conversationRoutes);
router.use('/reports', reportRoutes);
router.use('/admin', adminRoutes);
router.use('/map', mapRoutes);
router.use('/ai', aiRoutes);
router.use((req, res) => res.status(404).json({ message: 'Không tìm thấy API' }));

export default router;
