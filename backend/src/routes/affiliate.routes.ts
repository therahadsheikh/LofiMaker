import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';
import * as affiliateController from '../controllers/affiliate.controller';

const router = Router();

// Public: track referral click
router.get('/track/:code', affiliateController.trackClick);

// Authenticated: user endpoints
router.post('/apply', authMiddleware, affiliateController.applyAffiliate);
router.get('/me', authMiddleware, affiliateController.getMyAffiliate);
router.post('/convert', authMiddleware, affiliateController.recordConversion);

// Admin: manage affiliates
router.get('/admin/list', authMiddleware, requireRole('SUPER_ADMIN'), affiliateController.listAffiliates);
router.patch('/admin/:id/status', authMiddleware, requireRole('SUPER_ADMIN'), affiliateController.updateAffiliateStatus);

export default router;
