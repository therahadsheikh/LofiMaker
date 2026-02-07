import { Request, Response } from 'express';
import prisma from '../config/db';
import { sendVerificationEmail } from '../services/email.service'; // Reusing transporter for marketing

export const createPopup = async (req: any, res: Response) => {
  try {
    const { title, message, type, targetAll, userId } = req.body;
    
    const popup = await prisma.marketingPopup.create({
      data: {
        title,
        message,
        type: type || 'BANNER',
        targetAll: !!targetAll,
        userId: targetAll ? null : userId,
      }
    });
    
    res.status(201).json(popup);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getMyPopups = async (req: any, res: Response) => {
  try {
    const popups = await prisma.marketingPopup.findMany({
      where: {
        isActive: true,
        OR: [
          { targetAll: true },
          { userId: req.user.userId }
        ]
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(popups);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const listAllPopups = async (req: any, res: Response) => {
  try {
    const popups = await prisma.marketingPopup.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { email: true } } }
    });
    res.json(popups);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deletePopup = async (req: any, res: Response) => {
  try {
    await prisma.marketingPopup.delete({ where: { id: req.params.id } });
    res.json({ message: 'Popup deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const sendMarketingEmail = async (req: any, res: Response) => {
  try {
    const { subject, message, targetRole } = req.body;
    
    const users = await prisma.user.findMany({
      where: targetRole ? { role: targetRole } : {},
      select: { email: true }
    });

    // In a real app, use a bulk mail service. For now, we'll simulate.
    console.log(`[MARKETING EMAIL] Sending to ${users.length} users: ${subject}`);
    
    // For prototype, we don't actually loop and send to avoid spamming/hitting limits
    // but the logic would go here.

    res.json({ message: `Marketing email queued for ${users.length} users` });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
