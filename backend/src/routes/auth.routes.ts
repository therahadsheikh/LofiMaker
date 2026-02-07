import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as authController from '../controllers/auth.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: { error: 'Too many attempts. Please try again later.' },
});

const resendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: 'Too many resend requests. Please try again later.' },
});

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/google', authController.googleLogin);
router.post('/verify-email', verifyLimiter, authController.verifyEmail);
router.post('/resend-code', resendLimiter, authController.resendCode);
router.get('/me', authMiddleware, authController.me);
router.delete('/delete-account', authMiddleware, authController.deleteAccount);

export default router;
