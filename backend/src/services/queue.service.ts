import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import * as youtubeService from './youtube.service';
import * as ffmpegService from './ffmpeg.service';
import * as thumbnailService from './thumbnail.service';
import prisma from '../config/db';
import path from 'path';
import fs from 'fs';

// Redis connection options
const redisOptions = {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
};

const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', redisOptions);

export const lofiQueue = new Queue('lofi-processing', { 
  connection,
  defaultJobOptions: {
    removeOnComplete: true,
    removeOnFail: false,
  }
});

export const startWorker = () => {
  console.log('--- Background Worker Started ---');
  const worker = new Worker('lofi-processing', async (job: Job) => {
    const { jobId, youtubeUrl, imageUrl, userId, autoUpload } = job.data;
    console.log(`[JOB ${jobId}] Starting...`);
    
    try {
      await prisma.job.update({
        where: { id: jobId },
        data: { status: 'DOWNLOADING', progress: 10 },
      });

      const tempDir = path.join(__dirname, '../../temp', jobId);
      if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

      console.log(`[JOB ${jobId}] Downloading audio from: ${youtubeUrl}`);
      const audioPath = path.join(tempDir, 'audio');
      const finalAudioPath = await youtubeService.downloadAudio(youtubeUrl, audioPath);
      console.log(`[JOB ${jobId}] Audio downloaded to: ${finalAudioPath}`);

      await prisma.job.update({
        where: { id: jobId },
        data: { status: 'PROCESSING', progress: 40 },
      });

      // Generate thumbnail with text overlay if template image is provided
      let finalImageUrl = imageUrl;
      if (imageUrl) {
        try {
          const dbJobForThumb = await prisma.job.findUnique({ where: { id: jobId }, select: { title: true } });
          const thumbPath = path.join(tempDir, 'thumbnail.jpg');
          finalImageUrl = await thumbnailService.generateThumbnail(imageUrl, dbJobForThumb?.title || 'Lofi Video', thumbPath);
          console.log(`[JOB ${jobId}] Thumbnail generated: ${thumbPath}`);
        } catch (thumbErr) {
          console.warn(`[JOB ${jobId}] Thumbnail generation failed, using original image:`, thumbErr);
          // Fall back to original image
        }
      }

      console.log(`[JOB ${jobId}] Starting FFmpeg processing with image: ${finalImageUrl}`);
      const outputVideoPath = path.join(tempDir, 'output.mp4');
      await ffmpegService.processLofi(finalAudioPath, finalImageUrl, outputVideoPath, async (progress) => {
        if (progress % 10 === 0) {
          console.log(`[JOB ${jobId}] Processing: ${progress}%`);
          await prisma.job.update({
            where: { id: jobId },
            data: { progress: 40 + (progress * 0.4) },
          });
        }
      });

      console.log(`[JOB ${jobId}] Rendering complete! Output: ${outputVideoPath}`);

      if (autoUpload) {
        console.log(`[JOB ${jobId}] Auto-upload enabled. Uploading to YouTube...`);
        await prisma.job.update({
          where: { id: jobId },
          data: { status: 'UPLOADING', progress: 90 },
        });

        const dbJob = await prisma.job.findUnique({ where: { id: jobId } });
        const user = await prisma.user.findUnique({ where: { id: userId } });
        
        if (user?.youtubeToken) {
          const uploadResult = await youtubeService.uploadToYouTube(
            outputVideoPath,
            {
              title: dbJob?.title || 'Lofi Video',
              description: dbJob?.description || 'Created with LofiMaker',
            },
            user.youtubeToken
          );
          console.log(`[JOB ${jobId}] Uploaded to YouTube: ${uploadResult.videoUrl}`);
        } else {
          console.warn(`[JOB ${jobId}] Auto-upload skipped: User has no YouTube token connected.`);
        }
      }

      await prisma.job.update({
        where: { id: jobId },
        data: { status: 'COMPLETED', progress: 100, outputUrl: outputVideoPath },
      });

      // Update batch status if this job belongs to a batch
      await updateBatchStatus(jobId);

    } catch (error: any) {
      console.error(`[JOB ${jobId}] CRITICAL ERROR:`, error);
      console.error(error.stack);
      await prisma.job.update({
        where: { id: jobId },
        data: { status: 'FAILED', errorMessage: error.message },
      });

      // Update batch status if this job belongs to a batch
      await updateBatchStatus(jobId);
    }
  }, {
    connection,
    concurrency: 1
  });

  worker.on('completed', (job) => {
    console.log(`Job ${job.id} completed successfully`);
  });

  worker.on('failed', (job, err) => {
    console.error(`Job ${job?.id} failed:`, err);
  });
};

async function updateBatchStatus(jobId: string) {
  try {
    const job = await prisma.job.findUnique({ where: { id: jobId }, select: { batchId: true } });
    if (!job?.batchId) return;

    const siblingJobs = await prisma.job.findMany({
      where: { batchId: job.batchId },
      select: { status: true },
    });

    const allCompleted = siblingJobs.every((j) => j.status === 'COMPLETED');
    const allFailed = siblingJobs.every((j) => j.status === 'FAILED');
    const allDone = siblingJobs.every((j) => j.status === 'COMPLETED' || j.status === 'FAILED');

    let batchStatus = 'PROCESSING';
    if (allCompleted) batchStatus = 'COMPLETED';
    else if (allFailed) batchStatus = 'FAILED';
    else if (allDone) batchStatus = 'PARTIALLY_FAILED';

    await prisma.batch.update({
      where: { id: job.batchId },
      data: { status: batchStatus },
    });

    console.log(`[BATCH ${job.batchId}] Status updated to: ${batchStatus}`);
  } catch (error) {
    console.error('[BATCH STATUS UPDATE ERROR]:', error);
  }
}
