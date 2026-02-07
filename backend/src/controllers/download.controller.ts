import { Request, Response } from 'express';
import prisma from '../config/db';
import path from 'path';
import fs from 'fs';

// Helper to find the output file for a job
const getOutputFilePath = (jobId: string) => {
  const jobDir = path.join(__dirname, '../../temp', jobId);
  const filePath = path.join(jobDir, 'output.mp4');
  return filePath;
};

export const downloadVideo = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const job = await prisma.job.findUnique({ where: { id } });

    if (!job || job.status !== 'COMPLETED') {
      return res.status(404).json({ error: 'Video not ready or not found' });
    }

    const filePath = getOutputFilePath(id);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Video file missing on server' });
    }

    res.download(filePath, `${job.title || 'lofi-video'}.mp4`);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
