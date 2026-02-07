import { Request, Response } from 'express';
import prisma from '../config/db';
import { updateRoleSchema, UserRole } from '../types/auth.types';
import { createNotification } from './notification.controller';

export const listUsers = async (req: any, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 10));
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { jobs: true } },
        },
      }),
      prisma.user.count(),
    ]);

    res.json({
      users: users.map(u => ({
        id: u.id,
        email: u.email,
        role: u.role,
        emailVerified: u.emailVerified,
        isVerified: u.isVerified,
        isLifetime: u.isLifetime,
        subscriptionExpiresAt: u.subscriptionExpiresAt,
        discountCode: u.discountCode,
        createdAt: u.createdAt,
        jobCount: u._count.jobs,
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateUserRole = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { role } = updateRoleSchema.parse(req.body);

    // Prevent self-demotion
    if (id === req.user.userId) {
      return res.status(400).json({ error: 'Cannot change your own role' });
    }

    // Only SUPER_ADMIN can assign admin roles
    const adminRoles: string[] = ['SUPER_ADMIN', 'ADMIN'];
    if (adminRoles.includes(role) && req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Only Super Admins can assign admin roles' });
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Prevent non-SUPER_ADMIN from modifying another admin
    if (adminRoles.includes(user.role) && req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Only Super Admins can modify admin users' });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role },
      select: { id: true, email: true, role: true },
    });

    // Notify user
    await createNotification(updated.id, {
      title: 'Account Role Updated 🎖️',
      message: `Your account role has been updated to: ${role}`,
      type: 'INFO',
      link: '/dashboard'
    });

    res.json(updated);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const getSystemStats = async (req: Request, res: Response) => {
  try {
    const [totalUsers, totalJobs, completedJobs, failedJobs, usersByRole] = await Promise.all([
      prisma.user.count(),
      prisma.job.count(),
      prisma.job.count({ where: { status: 'COMPLETED' } }),
      prisma.job.count({ where: { status: 'FAILED' } }),
      prisma.user.groupBy({ by: ['role'], _count: { role: true } }),
    ]);

    res.json({
      totalUsers,
      totalJobs,
      completedJobs,
      failedJobs,
      usersByRole: usersByRole.reduce((acc, item) => {
        acc[item.role] = item._count.role;
        return acc;
      }, {} as Record<string, number>),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const listAllJobs = async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 10));
    const skip = (page - 1) * limit;

    const [jobs, total] = await Promise.all([
      prisma.job.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, role: true } },
        },
      }),
      prisma.job.count(),
    ]);

    res.json({
      jobs,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// --- Pricing Tier Management ---

export const listPricingTiers = async (req: Request, res: Response) => {
  try {
    const tiers = await prisma.pricingTier.findMany({
      orderBy: { sortOrder: 'asc' },
    });
    res.json({ data: tiers });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const createPricingTier = async (req: any, res: Response) => {
  try {
    const { name, price, interval, features, jobLimit, sortOrder } = req.body;
    if (!name || price == null) {
      return res.status(400).json({ error: 'name and price are required' });
    }
    const tier = await prisma.pricingTier.create({
      data: {
        name,
        price: parseFloat(price),
        interval: interval || 'MONTHLY',
        features: typeof features === 'string' ? features : JSON.stringify(features || []),
        jobLimit: jobLimit != null ? parseInt(jobLimit) : -1,
        sortOrder: sortOrder != null ? parseInt(sortOrder) : 0,
      },
    });
    res.status(201).json({ data: tier });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updatePricingTier = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { name, price, interval, features, jobLimit, isActive, sortOrder } = req.body;

    const tier = await prisma.pricingTier.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(price !== undefined ? { price: parseFloat(price) } : {}),
        ...(interval !== undefined ? { interval } : {}),
        ...(features !== undefined
          ? { features: typeof features === 'string' ? features : JSON.stringify(features) }
          : {}),
        ...(jobLimit !== undefined ? { jobLimit: parseInt(jobLimit) } : {}),
        ...(typeof isActive === 'boolean' ? { isActive } : {}),
        ...(sortOrder !== undefined ? { sortOrder: parseInt(sortOrder) } : {}),
      },
    });
    res.json({ data: tier });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deletePricingTier = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.pricingTier.delete({ where: { id } });
    res.json({ message: 'Pricing tier deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// --- Force-Assign Premium ---

export const forceAssignPremium = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const updated = await prisma.user.update({
      where: { id },
      data: {
        role: 'SUBSCRIBED_USER',
        isLifetime: true,
        subscriptionExpiresAt: null,
      },
      select: { id: true, email: true, role: true, isLifetime: true },
    });

    // Notify user
    await createNotification(updated.id, {
      title: 'Premium Access Granted! ✨',
      message: 'You have been granted Lifetime Premium access. Enjoy unlimited lofi conversions!',
      type: 'SUCCESS',
      link: '/dashboard'
    });

    res.json({ data: updated, message: `Premium assigned to ${updated.email}` });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// --- Global Settings ---

export const getGlobalSettings = async (req: Request, res: Response) => {
  try {
    const settings = await prisma.globalSetting.findMany();
    const mapped: Record<string, string> = {};
    for (const s of settings) {
      mapped[s.key] = s.value;
    }
    res.json({ data: mapped });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateGlobalSetting = async (req: any, res: Response) => {
  try {
    const { key, value } = req.body;
    if (!key) return res.status(400).json({ error: 'key is required' });

    const setting = await prisma.globalSetting.upsert({
      where: { key },
      update: { value: String(value) },
      create: { key, value: String(value) },
    });

    res.json({ data: setting });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// --- Subscription Management ---

export const updateSubscription = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { role, isLifetime, subscriptionExpiresAt, discountCode } = req.body;

    const updated = await prisma.user.update({
      where: { id },
      data: {
        role,
        isLifetime: !!isLifetime,
        subscriptionExpiresAt: subscriptionExpiresAt ? new Date(subscriptionExpiresAt) : null,
        discountCode,
      },
    });

    // Notify user
    await createNotification(updated.id, {
      title: 'Subscription Updated 💳',
      message: `Your subscription has been updated. Current status: ${isLifetime ? 'Lifetime' : role}.`,
      type: 'INFO',
      link: '/dashboard'
    });

    res.json(updated);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

