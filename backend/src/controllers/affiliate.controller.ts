import { Request, Response } from 'express';
import prisma from '../config/db';
import crypto from 'crypto';
import { createNotification } from './notification.controller';

/**
 * POST /api/affiliates/apply
 * User applies to become an affiliate.
 */
export const applyAffiliate = async (req: any, res: Response) => {
  try {
    const userId = req.user.userId;

    const existing = await prisma.affiliate.findUnique({ where: { userId } });
    if (existing) {
      return res.status(400).json({ error: 'You have already applied', data: existing });
    }

    // Generate a unique referral code
    const referralCode = crypto.randomBytes(4).toString('hex');

    const affiliate = await prisma.affiliate.create({
      data: { userId, referralCode },
    });

    res.status(201).json({ data: affiliate });
  } catch (error: any) {
    console.error('[AFFILIATE APPLY ERROR]:', error);
    res.status(500).json({ error: 'Failed to apply as affiliate' });
  }
};

/**
 * GET /api/affiliates/me
 * Get current user's affiliate status and stats.
 */
export const getMyAffiliate = async (req: any, res: Response) => {
  try {
    const userId = req.user.userId;

    const affiliate = await prisma.affiliate.findUnique({
      where: { userId },
      include: {
        referrals: {
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
      },
    });

    if (!affiliate) {
      return res.json({ data: null });
    }

    res.json({ data: affiliate });
  } catch (error: any) {
    console.error('[AFFILIATE ME ERROR]:', error);
    res.status(500).json({ error: 'Failed to fetch affiliate data' });
  }
};

/**
 * GET /api/affiliates/track/:code
 * Track a referral click (public endpoint, no auth).
 */
export const trackClick = async (req: Request, res: Response) => {
  try {
    const { code } = req.params;

    const affiliate = await prisma.affiliate.findUnique({
      where: { referralCode: code },
    });

    if (!affiliate || affiliate.status !== 'APPROVED') {
      return res.status(404).json({ error: 'Invalid referral code' });
    }

    await prisma.affiliate.update({
      where: { id: affiliate.id },
      data: { totalClicks: { increment: 1 } },
    });

    res.json({ message: 'Click tracked', referralCode: code });
  } catch (error: any) {
    console.error('[AFFILIATE TRACK ERROR]:', error);
    res.status(500).json({ error: 'Failed to track click' });
  }
};

/**
 * POST /api/affiliates/convert
 * Called internally when a referred user signs up or converts.
 * Body: { referralCode, referredEmail }
 */
export const recordConversion = async (req: any, res: Response) => {
  try {
    const { referralCode, referredEmail } = req.body;

    if (!referralCode || !referredEmail) {
      return res.status(400).json({ error: 'referralCode and referredEmail are required' });
    }

    const affiliate = await prisma.affiliate.findUnique({
      where: { referralCode },
    });

    if (!affiliate || affiliate.status !== 'APPROVED') {
      return res.status(404).json({ error: 'Invalid or unapproved referral code' });
    }

    // Get commission rate from global settings
    const commissionSetting = await prisma.globalSetting.findUnique({
      where: { key: 'affiliate_commission_rate' },
    });
    const commissionRate = commissionSetting ? parseFloat(commissionSetting.value) / 100 : 0.2;

    // Default to $0 commission for signups; actual commission calculated on payment
    const referral = await prisma.referral.create({
      data: {
        affiliateId: affiliate.id,
        referredEmail,
        status: 'SIGNED_UP',
        commission: 0,
      },
    });

    await prisma.affiliate.update({
      where: { id: affiliate.id },
      data: { totalSignups: { increment: 1 } },
    });

    // Update the referred user's referredBy field
    await prisma.user.updateMany({
      where: { email: referredEmail },
      data: { referredBy: referralCode },
    });

    res.json({ data: referral });
  } catch (error: any) {
    console.error('[AFFILIATE CONVERT ERROR]:', error);
    res.status(500).json({ error: 'Failed to record conversion' });
  }
};

// --- Admin endpoints ---

/**
 * GET /api/affiliates/admin/list
 * List all affiliate applications (SUPER_ADMIN only).
 */
export const listAffiliates = async (req: any, res: Response) => {
  try {
    const affiliates = await prisma.affiliate.findMany({
      include: {
        user: { select: { email: true, role: true } },
        _count: { select: { referrals: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ data: affiliates });
  } catch (error: any) {
    console.error('[AFFILIATE LIST ERROR]:', error);
    res.status(500).json({ error: 'Failed to list affiliates' });
  }
};

/**
 * PATCH /api/affiliates/admin/:id/status
 * Approve or reject an affiliate application.
 */
export const updateAffiliateStatus = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ error: 'Status must be APPROVED or REJECTED' });
    }

    const updated = await prisma.affiliate.update({
      where: { id },
      data: { status },
    });

    // Notify the user
    await createNotification(updated.userId, {
      title: status === 'APPROVED' ? 'Affiliate Approved! 🎊' : 'Affiliate Application Update',
      message: status === 'APPROVED' 
        ? `Congratulations! Your affiliate application has been approved. Your referral code is: ${updated.referralCode}`
        : 'Your affiliate application was not approved at this time. Please contact support for more details.',
      type: status === 'APPROVED' ? 'SUCCESS' : 'WARNING',
      link: '/dashboard/affiliate'
    });

    res.json({ data: updated });
  } catch (error: any) {
    console.error('[AFFILIATE STATUS ERROR]:', error);
    res.status(500).json({ error: 'Failed to update affiliate status' });
  }
};
