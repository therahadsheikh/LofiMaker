import { Router } from 'express';
import * as batchController from '../controllers/batch.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { upload } from '../middleware/upload.middleware';

const router = Router();

router.get('/resolve-url', authMiddleware, batchController.resolveUrl);
router.post('/', authMiddleware, upload.single('image'), batchController.createBatch);
router.get('/', authMiddleware, batchController.listBatches);
router.get('/:id', authMiddleware, batchController.getBatchStatus);

export default router;
