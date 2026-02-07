import { Router } from 'express';
import * as jobController from '../controllers/job.controller';
import { downloadVideo } from '../controllers/download.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { upload } from '../middleware/upload.middleware';

const router = Router();

router.post('/', authMiddleware, upload.single('image'), jobController.createJob);
router.get('/', authMiddleware, jobController.listJobs);
router.get('/metadata', jobController.getMetadata);
router.get('/preview', jobController.getAudioPreview);
router.get('/download/:id', downloadVideo);
router.get('/:id', jobController.getJobStatus);

export default router;
