import { Request, Response } from 'express';
import prisma from '../config/db';
import * as channelMonitorService from '../services/channelMonitor.service';

const MAX_CHANNELS_PER_USER = 10;

/**
 * POST /api/channels/follow
 * Follow a new YouTube channel.
 */
export const followChannel = async (req: any, res: Response) => {
  try {
    const userId = req.user.userId;
    const { channelUrl } = req.body;

    if (!channelUrl) {
      return res.status(400).json({ error: 'channelUrl is required' });
    }

    // Check limit
    const count = await prisma.followedChannel.count({
      where: { userId, isActive: true },
    });
    if (count >= MAX_CHANNELS_PER_USER) {
      return res
        .status(400)
        .json({ error: `Maximum ${MAX_CHANNELS_PER_USER} followed channels allowed` });
    }

    // Resolve channel metadata via yt-dlp
    const { channelId, channelName, thumbnailUrl } =
      await channelMonitorService.resolveChannel(channelUrl);

    if (!channelId) {
      return res.status(400).json({ error: 'Could not resolve YouTube channel from URL' });
    }

    // Check for duplicate
    const existing = await prisma.followedChannel.findFirst({
      where: { userId, channelId },
    });
    if (existing) {
      // Reactivate if deactivated
      if (!existing.isActive) {
        const updated = await prisma.followedChannel.update({
          where: { id: existing.id },
          data: { isActive: true, channelUrl },
        });
        return res.json({ data: updated, message: 'Channel re-activated' });
      }
      return res.status(400).json({ error: 'You are already following this channel' });
    }

    // Fetch latest video to set baseline (so we don't process old videos)
    const latestVideos = await channelMonitorService.getLatestVideos(channelUrl, 1);
    const lastVideoId = latestVideos.length > 0 ? latestVideos[0].id : null;

    const channel = await prisma.followedChannel.create({
      data: {
        userId,
        channelUrl,
        channelId,
        channelName,
        thumbnailUrl,
        lastVideoId,
      },
    });

    res.status(201).json({ data: channel });
  } catch (error: any) {
    console.error('[FOLLOW CHANNEL ERROR]:', error);
    res.status(500).json({ error: error.message || 'Failed to follow channel' });
  }
};

/**
 * GET /api/channels
 * List user's followed channels.
 */
export const listChannels = async (req: any, res: Response) => {
  try {
    const userId = req.user.userId;

    const channels = await prisma.followedChannel.findMany({
      where: { userId },
      include: { template: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ data: channels });
  } catch (error: any) {
    console.error('[LIST CHANNELS ERROR]:', error);
    res.status(500).json({ error: 'Failed to list followed channels' });
  }
};

/**
 * PATCH /api/channels/:id
 * Update a followed channel (toggle active, set template, toggle autoUpload).
 */
export const updateChannel = async (req: any, res: Response) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    const { isActive, autoUpload, templateId } = req.body;

    const channel = await prisma.followedChannel.findFirst({
      where: { id, userId },
    });
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const updated = await prisma.followedChannel.update({
      where: { id },
      data: {
        ...(typeof isActive === 'boolean' ? { isActive } : {}),
        ...(typeof autoUpload === 'boolean' ? { autoUpload } : {}),
        ...(templateId !== undefined ? { templateId: templateId || null } : {}),
      },
    });

    res.json({ data: updated });
  } catch (error: any) {
    console.error('[UPDATE CHANNEL ERROR]:', error);
    res.status(500).json({ error: 'Failed to update channel' });
  }
};

/**
 * DELETE /api/channels/:id
 * Unfollow (deactivate) a channel.
 */
export const unfollowChannel = async (req: any, res: Response) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    const channel = await prisma.followedChannel.findFirst({
      where: { id, userId },
    });
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    await prisma.followedChannel.delete({ where: { id } });

    res.json({ message: 'Channel unfollowed' });
  } catch (error: any) {
    console.error('[UNFOLLOW CHANNEL ERROR]:', error);
    res.status(500).json({ error: 'Failed to unfollow channel' });
  }
};

/**
 * POST /api/channels/templates
 * Upload a thumbnail template image.
 */
export const createTemplate = async (req: any, res: Response) => {
  try {
    const userId = req.user.userId;
    const { name } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: 'Image file is required' });
    }

    const template = await prisma.thumbnailTemplate.create({
      data: {
        userId,
        name: name || 'Default',
        imagePath: req.file.path,
      },
    });

    res.status(201).json({ data: template });
  } catch (error: any) {
    console.error('[CREATE TEMPLATE ERROR]:', error);
    res.status(500).json({ error: 'Failed to create template' });
  }
};

/**
 * GET /api/channels/templates
 * List user's thumbnail templates.
 */
export const listTemplates = async (req: any, res: Response) => {
  try {
    const userId = req.user.userId;

    const templates = await prisma.thumbnailTemplate.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ data: templates });
  } catch (error: any) {
    console.error('[LIST TEMPLATES ERROR]:', error);
    res.status(500).json({ error: 'Failed to list templates' });
  }
};

/**
 * DELETE /api/channels/templates/:id
 * Delete a thumbnail template.
 */
export const deleteTemplate = async (req: any, res: Response) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    const template = await prisma.thumbnailTemplate.findFirst({
      where: { id, userId },
    });
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    // Unlink channels using this template
    await prisma.followedChannel.updateMany({
      where: { templateId: id },
      data: { templateId: null },
    });

    await prisma.thumbnailTemplate.delete({ where: { id } });

    res.json({ message: 'Template deleted' });
  } catch (error: any) {
    console.error('[DELETE TEMPLATE ERROR]:', error);
    res.status(500).json({ error: 'Failed to delete template' });
  }
};
