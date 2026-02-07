import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.routes';
import jobRoutes from './routes/job.routes';
import adminRoutes from './routes/admin.routes';
import youtubeAuthRoutes from './routes/youtubeAuth.routes';
import batchRoutes from './routes/batch.routes';
import marketingRoutes from './routes/marketing.routes';
import channelRoutes from './routes/channel.routes';
import affiliateRoutes from './routes/affiliate.routes';
import notificationRoutes from './routes/notification.routes';
import { startWorker } from './services/queue.service';
import { startCleanupScheduler } from './services/cleanup.service';
import { startChannelMonitor } from './services/channelMonitor.service';
import path from 'path';
import fs from 'fs';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Binary Check for Beginner Setup
const checkBinaries = () => {
  const ytDlp = path.join(process.cwd(), 'yt-dlp.exe');
  const ffmpeg = path.join(process.cwd(), 'ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe');
  
  console.log('--- System Check ---');
  console.log('yt-dlp.exe:', fs.existsSync(ytDlp) ? '✅ FOUND' : '❌ MISSING at ' + ytDlp);
  console.log('ffmpeg.exe:', fs.existsSync(ffmpeg) ? '✅ FOUND' : '❌ MISSING at ' + ffmpeg);
  console.log('--------------------');
};

checkBinaries();

// Start background worker
startWorker();

// Start cleanup scheduler (48h auto-delete)
startCleanupScheduler();

// Start channel monitoring (Follow & Fetch auto-pilot)
startChannelMonitor();

app.use(helmet({
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
}));
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/youtube', youtubeAuthRoutes);
app.use('/api/batches', batchRoutes);
app.use('/api/marketing', marketingRoutes);
app.use('/api/channels', channelRoutes);
app.use('/api/affiliates', affiliateRoutes);
app.use('/api/notifications', notificationRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Global Error Handler
app.use((err: any, req: any, res: any, next: any) => {
  console.error('SERVER ERROR:', err);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});