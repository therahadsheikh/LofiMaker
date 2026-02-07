import { Router } from 'express';
import { google } from 'googleapis';
import { authMiddleware } from '../middleware/auth.middleware';
import prisma from '../config/db';

const router = Router();

const REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/oauth/callback';

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  REDIRECT_URI
);

const SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube',
];

// GET /api/youtube/connect - Returns Google OAuth URL for YouTube channel linking
router.get('/connect', authMiddleware, (req: any, res) => {
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
    state: req.user.userId,
  });
  res.json({ url: authUrl });
});

// POST /api/youtube/exchange - Exchange auth code for tokens (called by frontend callback page)
router.post('/exchange', authMiddleware, async (req: any, res) => {
  const { code } = req.body;

  if (!code) {
    return res.status(400).json({ error: 'Missing authorization code' });
  }

  try {
    const { tokens } = await oauth2Client.getToken(code);

    if (!tokens.refresh_token) {
      return res.status(400).json({
        error: 'No refresh token received. Please revoke access at https://myaccount.google.com/permissions and try again.',
      });
    }

    await prisma.user.update({
      where: { id: req.user.userId },
      data: { youtubeToken: tokens.refresh_token },
    });

    res.json({ success: true, message: 'YouTube channel connected successfully' });
  } catch (error: any) {
    console.error('YouTube OAuth exchange error:', error);
    res.status(500).json({ error: 'Failed to connect YouTube channel' });
  }
});

// GET /api/youtube/status - Check if user has connected YouTube
router.get('/status', authMiddleware, async (req: any, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { youtubeToken: true },
    });
    res.json({ connected: !!user?.youtubeToken });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/youtube/disconnect - Remove YouTube connection
router.delete('/disconnect', authMiddleware, async (req: any, res) => {
  try {
    await prisma.user.update({
      where: { id: req.user.userId },
      data: { youtubeToken: null },
    });
    res.json({ message: 'YouTube channel disconnected' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
