import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { upload } from '../middleware/upload.middleware';
import * as channelController from '../controllers/channel.controller';

const router = Router();

// Followed Channels
router.post('/follow', authMiddleware, channelController.followChannel);
router.get('/', authMiddleware, channelController.listChannels);
router.patch('/:id', authMiddleware, channelController.updateChannel);
router.delete('/:id', authMiddleware, channelController.unfollowChannel);

// Thumbnail Templates
router.post('/templates', authMiddleware, upload.single('image'), channelController.createTemplate);
router.get('/templates', authMiddleware, channelController.listTemplates);
router.delete('/templates/:id', authMiddleware, channelController.deleteTemplate);

export default router;
