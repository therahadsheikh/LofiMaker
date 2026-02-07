import { Router } from 'express';
import * as marketingController from '../controllers/marketing.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';

const router = Router();

// Public-ish (for logged in users to see their banners)
router.get('/my-popups', authMiddleware, marketingController.getMyPopups);

// Admin only
router.post('/popups', authMiddleware, requireRole('SUPER_ADMIN', 'ADMIN'), marketingController.createPopup);
router.get('/popups', authMiddleware, requireRole('SUPER_ADMIN', 'ADMIN'), marketingController.listAllPopups);
router.delete('/popups/:id', authMiddleware, requireRole('SUPER_ADMIN', 'ADMIN'), marketingController.deletePopup);
router.post('/send-email', authMiddleware, requireRole('SUPER_ADMIN', 'ADMIN'), marketingController.sendMarketingEmail);

export default router;
