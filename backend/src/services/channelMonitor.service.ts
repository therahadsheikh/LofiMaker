import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import prisma from '../config/db';
import { lofiQueue } from './queue.service';

const execPromise = promisify(exec);

interface ChannelVideo {
  id: string;
  title: string;
  url: string;
  thumbnail: string;
  duration: number;
}

/**
 * Resolve a YouTube channel/handle URL to a channel ID and name.
 * Uses yt-dlp to extract the channel info from the /videos tab.
 */
export const resolveChannel = async (
  channelUrl: string
): Promise<{ channelId: string; channelName: string; thumbnailUrl: string }> => {
  const ytDlpPath = path.join(process.cwd(), 'yt-dlp.exe');

  // Normalize URL: ensure it points to a channel's videos page
  let normalizedUrl = channelUrl.replace(/\/+$/, '');
  if (!normalizedUrl.includes('/videos')) {
    normalizedUrl += '/videos';
  }

  // Fetch just the first entry to get channel metadata
  const { stdout } = await execPromise(
    `"${ytDlpPath}" --flat-playlist --playlist-end 1 --dump-json "${normalizedUrl}"`,
    { maxBuffer: 10 * 1024 * 1024 }
  );

  const entry = JSON.parse(stdout.trim().split('\n')[0]);

  return {
    channelId: entry.channel_id || entry.uploader_id || '',
    channelName: entry.channel || entry.uploader || 'Unknown Channel',
    thumbnailUrl: entry.channel_url
      ? `https://www.youtube.com/channel/${entry.channel_id}`
      : '',
  };
};

/**
 * Fetch the latest N videos from a YouTube channel.
 */
export const getLatestVideos = async (
  channelUrl: string,
  limit = 5
): Promise<ChannelVideo[]> => {
  const ytDlpPath = path.join(process.cwd(), 'yt-dlp.exe');

  let normalizedUrl = channelUrl.replace(/\/+$/, '');
  if (!normalizedUrl.includes('/videos')) {
    normalizedUrl += '/videos';
  }

  const { stdout } = await execPromise(
    `"${ytDlpPath}" --flat-playlist --playlist-end ${limit} --dump-json "${normalizedUrl}"`,
    { maxBuffer: 10 * 1024 * 1024 }
  );

  const videos: ChannelVideo[] = [];
  for (const line of stdout.trim().split('\n')) {
    try {
      const entry = JSON.parse(line);
      videos.push({
        id: entry.id,
        title: entry.title || 'Unknown',
        url: `https://www.youtube.com/watch?v=${entry.id}`,
        thumbnail: entry.thumbnails?.[0]?.url || entry.thumbnail || '',
        duration: entry.duration || 0,
      });
    } catch {
      // skip unparseable lines
    }
  }

  return videos;
};

/**
 * Poll all active followed channels for new uploads.
 * For each new video found, creates a Job and enqueues it.
 */
export const pollAllChannels = async (): Promise<void> => {
  console.log('[CHANNEL MONITOR] Starting poll cycle...');

  const channels = await prisma.followedChannel.findMany({
    where: { isActive: true },
    include: {
      user: { select: { id: true, youtubeToken: true, role: true } },
      template: true,
    },
  });

  console.log(`[CHANNEL MONITOR] Polling ${channels.length} active channel(s)...`);

  for (const channel of channels) {
    try {
      const videos = await getLatestVideos(channel.channelUrl, 3);

      if (videos.length === 0) continue;

      // Find videos newer than lastVideoId
      const newVideos: ChannelVideo[] = [];
      for (const video of videos) {
        if (video.id === channel.lastVideoId) break;
        newVideos.push(video);
      }

      if (newVideos.length === 0) {
        // Update lastCheckedAt even if no new videos
        await prisma.followedChannel.update({
          where: { id: channel.id },
          data: { lastCheckedAt: new Date() },
        });
        continue;
      }

      console.log(
        `[CHANNEL MONITOR] Found ${newVideos.length} new video(s) on "${channel.channelName}" for user ${channel.userId}`
      );

      // Create a job for each new video
      for (const video of newVideos) {
        // Build title with channel name suffix
        const lofiTitle = `${video.title} + Lofi Version by ${channel.channelName}`;

        const job = await prisma.job.create({
          data: {
            userId: channel.userId,
            youtubeUrl: video.url,
            title: lofiTitle,
            description: `Auto-generated from followed channel: ${channel.channelName}`,
            imageUrl: channel.template?.imagePath || null,
            autoUpload: channel.autoUpload,
            status: 'PENDING',
          },
        });

        // Enqueue the job
        await lofiQueue.add('process', {
          jobId: job.id,
          youtubeUrl: video.url,
          imageUrl: channel.template?.imagePath || null,
          userId: channel.userId,
          autoUpload: channel.autoUpload,
        });

        console.log(`[CHANNEL MONITOR] Created job ${job.id} for "${video.title}"`);
      }

      // Update channel with newest video ID and timestamp
      await prisma.followedChannel.update({
        where: { id: channel.id },
        data: {
          lastVideoId: videos[0].id,
          lastCheckedAt: new Date(),
        },
      });
    } catch (error) {
      console.error(
        `[CHANNEL MONITOR] Error polling channel "${channel.channelName}" (${channel.id}):`,
        error
      );
    }
  }

  console.log('[CHANNEL MONITOR] Poll cycle complete.');
};

// Poll interval: every 30 minutes
const POLL_INTERVAL_MS = 30 * 60 * 1000;

/**
 * Starts the channel monitoring scheduler.
 * Runs pollAllChannels on an interval.
 */
export const startChannelMonitor = (): void => {
  console.log('[CHANNEL MONITOR] Scheduler started (every 30 min)');
  // Don't poll immediately on startup to avoid hammering yt-dlp during boot
  setTimeout(() => {
    pollAllChannels();
    setInterval(pollAllChannels, POLL_INTERVAL_MS);
  }, 10000); // First poll 10 seconds after boot
};
