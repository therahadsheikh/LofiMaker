import { Request, Response } from 'express';
import prisma from '../config/db';
import { lofiQueue } from '../services/queue.service';
import * as youtubeService from '../services/youtube.service';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

const SUBSCRIPTION_LIMITS: Record<string, { jobs: number; channels: number; type: 'LIFETIME' | 'MONTHLY' }> = {
  'FREE_USER': { jobs: 3, channels: 1, type: 'LIFETIME' },
  'SUBSCRIBED_USER': { jobs: 30, channels: 1, type: 'MONTHLY' }, // Pro
  'AGENCY_USER': { jobs: 70, channels: 3, type: 'MONTHLY' },
  'PRO_PLUS_USER': { jobs: 99, channels: 5, type: 'MONTHLY' },
  'ADMIN': { jobs: 9999, channels: 99, type: 'MONTHLY' },
  'SUPER_ADMIN': { jobs: 99999, channels: 999, type: 'MONTHLY' },
};

export const createJob = async (req: any, res: Response) => {
  try {
    const { youtubeUrl, title, description, autoUpload } = req.body;
    const imageUrl = req.file?.path;

    if (!youtubeUrl || !imageUrl) {
      return res.status(400).json({ error: 'YouTube URL and Image are required' });
    }

    if (!req.user?.userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userId = req.user.userId;
    const userRole = req.user.role;
    const limits = SUBSCRIPTION_LIMITS[userRole] || SUBSCRIPTION_LIMITS['FREE_USER'];

    // Check usage limits
    const filter: any = { userId };
    if (limits.type === 'MONTHLY') {
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);
      filter.createdAt = { gte: startOfMonth };
    }

    const [batchCount, singleJobCount] = await Promise.all([
      prisma.batch.count({
        where: filter,
      }),
      prisma.job.count({
        where: { ...filter, batchId: null },
      }),
    ]);

    const totalUsed = batchCount + singleJobCount;

    if (totalUsed >= limits.jobs) {
      return res.status(403).json({
        error: `Job limit reached (${totalUsed}/${limits.jobs}). Please upgrade your plan.`,
        code: 'LIMIT_REACHED',
        used: totalUsed,
        limit: limits.jobs,
        planType: limits.type
      });
    }

    // Create Job in DB
    const job = await prisma.job.create({
      data: {
        userId,
        youtubeUrl,
        title: title || 'Lofi Video',
        description,
        imageUrl,
        autoUpload: autoUpload === 'true' || autoUpload === true,
        status: 'PENDING',
      },
    });

    // Add to Queue
    await lofiQueue.add('lofi-job', {
      jobId: job.id,
      youtubeUrl,
      imageUrl,
      userId,
      autoUpload: job.autoUpload,
    });

    res.status(201).json(job);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const listJobs = async (req: any, res: Response) => {
  try {
    const jobs = await prisma.job.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: 'desc' },
    });
    res.json(jobs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getJobStatus = async (req: Request, res: Response) => {
  try {
    const job = await prisma.job.findUnique({
      where: { id: req.params.id },
    });
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json(job);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getMetadata = async (req: Request, res: Response) => {
  try {
    const { url } = req.query;
    if (!url) return res.status(400).json({ error: 'URL is required' });
    const metadata = await youtubeService.getMetadata(url as string);
    res.json(metadata);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getAudioPreview = async (req: Request, res: Response) => {
  try {
    const { url } = req.query;
    if (!url) return res.status(400).json({ error: 'URL is required' });

    const previewId = uuidv4();
    const previewDir = path.join(__dirname, '../../temp/previews');
    if (!fs.existsSync(previewDir)) fs.mkdirSync(previewDir, { recursive: true });
    
    const outputPath = path.join(previewDir, `${previewId}.mp3`);
    await youtubeService.generatePreview(url as string, outputPath);
    
    if (fs.existsSync(outputPath)) {
      res.sendFile(outputPath);
    } else {
      res.status(500).json({ error: 'Failed to generate preview file' });
    }
  } catch (error: any) {
    console.error('[PREVIEW CONTROLLER ERROR]:', error);
    res.status(500).json({ error: error.message });
  }
};

export { SUBSCRIPTION_LIMITS };


