import { Request, Response } from 'express';
import prisma from '../config/db';
import { lofiQueue } from '../services/queue.service';
import * as youtubeService from '../services/youtube.service';
import * as spotifyService from '../services/spotify.service';

const FREE_MONTHLY_LIMIT = 3;

export const resolveUrl = async (req: any, res: Response) => {
  try {
    const { url } = req.query;
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'URL is required' });
    }

    // Check if it's a Spotify URL
    const spotifyParsed = spotifyService.parseSpotifyUrl(url);
    if (spotifyParsed) {
      if (spotifyParsed.type === 'track') {
        const track = await spotifyService.getTrackMetadata(spotifyParsed.id);
        return res.json({
          type: 'SPOTIFY_TRACK',
          tracks: [{
            title: track.title,
            artist: track.artist,
            duration: Math.floor(track.durationMs / 1000),
            thumbnail: track.thumbnailUrl,
            searchQuery: spotifyService.buildYouTubeSearchQuery(track),
          }],
        });
      }

      if (spotifyParsed.type === 'playlist') {
        const playlist = await spotifyService.getPlaylistTracks(spotifyParsed.id);
        return res.json({
          type: 'SPOTIFY_PLAYLIST',
          playlistTitle: playlist.name,
          playlistThumbnail: playlist.thumbnailUrl,
          tracks: playlist.tracks.map((t) => ({
            title: t.title,
            artist: t.artist,
            duration: Math.floor(t.durationMs / 1000),
            thumbnail: t.thumbnailUrl,
            searchQuery: spotifyService.buildYouTubeSearchQuery(t),
          })),
        });
      }
    }

    // Check if it's a YouTube playlist
    if (youtubeService.isPlaylistUrl(url)) {
      const playlist = await youtubeService.getPlaylistMetadata(url);
      return res.json({
        type: 'YOUTUBE_PLAYLIST',
        playlistTitle: playlist.playlistTitle,
        tracks: playlist.tracks.map((t) => ({
          title: t.title,
          duration: t.duration,
          thumbnail: t.thumbnail,
          url: t.url,
        })),
      });
    }

    // Single YouTube video - use existing metadata
    const metadata = await youtubeService.getMetadata(url);
    return res.json({
      type: 'YOUTUBE_SINGLE',
      tracks: [{
        title: metadata.title,
        duration: metadata.duration,
        thumbnail: metadata.thumbnail,
        url,
      }],
    });
  } catch (error: any) {
    console.error('[RESOLVE URL ERROR]:', error.message);
    res.status(500).json({ error: error.message || 'Could not resolve URL' });
  }
};

export const createBatch = async (req: any, res: Response) => {
  try {
    const { sourceUrl, sourceType, tracks, autoUpload } = req.body;
    const imageUrl = req.file?.path;

    if (!sourceUrl || !sourceType || !tracks) {
      return res.status(400).json({ error: 'sourceUrl, sourceType, and tracks are required' });
    }

    if (!imageUrl) {
      return res.status(400).json({ error: 'Background image is required' });
    }

    if (!req.user?.userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userId = req.user.userId;
    let parsedTracks: any[];
    try {
      parsedTracks = typeof tracks === 'string' ? JSON.parse(tracks) : tracks;
    } catch {
      return res.status(400).json({ error: 'Invalid tracks JSON' });
    }

    if (!Array.isArray(parsedTracks) || parsedTracks.length === 0) {
      return res.status(400).json({ error: 'At least one track is required' });
    }

    // Free tier check: count batches + single jobs this month
    if (req.user.role === 'FREE_USER') {
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const [batchCount, singleJobCount] = await Promise.all([
        prisma.batch.count({
          where: { userId, createdAt: { gte: startOfMonth } },
        }),
        prisma.job.count({
          where: { userId, batchId: null, createdAt: { gte: startOfMonth } },
        }),
      ]);

      const used = batchCount + singleJobCount;
      if (used >= FREE_MONTHLY_LIMIT) {
        return res.status(403).json({
          error: `Free tier limit reached (${FREE_MONTHLY_LIMIT}/month). Upgrade to create more.`,
          code: 'FREE_LIMIT_REACHED',
          used,
          limit: FREE_MONTHLY_LIMIT,
        });
      }
    }

    // Create batch
    const batch = await prisma.batch.create({
      data: {
        userId,
        sourceUrl,
        sourceType,
        title: parsedTracks.length === 1 ? parsedTracks[0].title || '' : `${sourceType} Batch`,
        imageUrl,
        autoUpload: autoUpload === 'true' || autoUpload === true,
        totalTracks: parsedTracks.length,
        status: 'PROCESSING',
      },
    });

    // Create a job for each track
    const jobs = [];
    for (let i = 0; i < parsedTracks.length; i++) {
      const track = parsedTracks[i];
      const youtubeUrl = track.url || track.searchQuery;

      const job = await prisma.job.create({
        data: {
          userId,
          youtubeUrl,
          title: track.title || `Track ${i + 1}`,
          description: track.artist ? `${track.artist} - ${track.title}` : '',
          imageUrl,
          autoUpload: autoUpload === 'true' || autoUpload === true,
          batchId: batch.id,
          batchIndex: i,
          status: 'PENDING',
        },
      });

      await lofiQueue.add('lofi-job', {
        jobId: job.id,
        youtubeUrl,
        imageUrl,
        userId,
        autoUpload: job.autoUpload,
      });

      jobs.push(job);
    }

    res.status(201).json({ batch, jobs });
  } catch (error: any) {
    console.error('[CREATE BATCH ERROR]:', error.message);
    res.status(500).json({ error: error.message });
  }
};

export const listBatches = async (req: any, res: Response) => {
  try {
    const batches = await prisma.batch.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: 'desc' },
      include: {
        jobs: {
          select: { id: true, status: true, progress: true, title: true },
        },
      },
    });

    res.json(batches);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getBatchStatus = async (req: any, res: Response) => {
  try {
    const batch = await prisma.batch.findUnique({
      where: { id: req.params.id },
      include: {
        jobs: {
          orderBy: { batchIndex: 'asc' },
        },
      },
    });

    if (!batch) return res.status(404).json({ error: 'Batch not found' });

    res.json(batch);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
