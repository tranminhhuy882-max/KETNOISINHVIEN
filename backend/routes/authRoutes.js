import { Router } from 'express';
import * as ctrl from '../controllers/authController.js';
import { requireAuth } from '../middlewares/auth.js';

const router = Router();
router.post('/register/send-otp', ctrl.sendRegisterOtp);
router.post('/register', ctrl.register);
router.post('/login', ctrl.login);
router.post('/logout', ctrl.logout);
router.get('/me', ctrl.me);
router.get('/demo-accounts', requireAuth, ctrl.listDemoAccounts);
router.post('/demo-switch', requireAuth, ctrl.demoSwitchAccount);
export default router;
