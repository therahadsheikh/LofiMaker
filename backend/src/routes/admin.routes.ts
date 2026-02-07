import { Router } from 'express';
import * as adminController from '../controllers/admin.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';

const router = Router();

// All admin routes require authentication
router.use(authMiddleware);

router.get('/users', requireRole('SUPER_ADMIN', 'ADMIN'), adminController.listUsers);
router.patch('/users/:id/role', requireRole('SUPER_ADMIN', 'ADMIN'), adminController.updateUserRole);
router.patch('/users/:id/subscription', requireRole('SUPER_ADMIN'), adminController.updateSubscription);
router.get('/stats', requireRole('SUPER_ADMIN'), adminController.getSystemStats);
router.get('/jobs', requireRole('SUPER_ADMIN', 'ADMIN'), adminController.listAllJobs);

// Pricing Tiers
router.get('/pricing', requireRole('SUPER_ADMIN'), adminController.listPricingTiers);
router.post('/pricing', requireRole('SUPER_ADMIN'), adminController.createPricingTier);
router.patch('/pricing/:id', requireRole('SUPER_ADMIN'), adminController.updatePricingTier);
router.delete('/pricing/:id', requireRole('SUPER_ADMIN'), adminController.deletePricingTier);

// Force-Assign Premium
router.post('/users/:id/force-premium', requireRole('SUPER_ADMIN'), adminController.forceAssignPremium);

// Global Settings
router.get('/settings', requireRole('SUPER_ADMIN'), adminController.getGlobalSettings);
router.put('/settings', requireRole('SUPER_ADMIN'), adminController.updateGlobalSetting);

export default router;
