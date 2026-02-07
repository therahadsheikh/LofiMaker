import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import prisma from '../config/db';
import { RegisterData, LoginData, VerifyEmailData, ResendCodeData } from '../types/auth.types';
import { generateVerificationCode, sendVerificationEmail } from './email.service';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecret';

export const register = async (data: RegisterData) => {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    const error: any = new Error('Email already registered');
    error.code = 'EMAIL_EXISTS';
    throw error;
  }

  const hashedPassword = await bcrypt.hash(data.password, 10);
  const code = generateVerificationCode();
  const expiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  const user = await prisma.user.create({
    data: {
      email: data.email,
      password: hashedPassword,
      isVerified: data.isVerified, // 18+ check
      emailVerified: false,
      role: 'FREE_USER',
      verificationCode: code,
      verificationCodeExpiry: expiry,
    },
  });

  try {
    await sendVerificationEmail(user.email, code);
  } catch (err) {
    console.error('Failed to send verification email:', err);
  }

  return {
    id: user.id,
    email: user.email,
    message: 'Registration successful. Please check your email for the verification code.',
  };
};

export const login = async (data: LoginData) => {
  const user = await prisma.user.findUnique({ where: { email: data.email } });

  if (!user) {
    throw new Error('Invalid email or password');
  }

  const isPasswordValid = await bcrypt.compare(data.password, user.password);
  if (!isPasswordValid) {
    throw new Error('Invalid email or password');
  }

  if (!user.emailVerified) {
    // Auto-resend verification code
    const code = generateVerificationCode();
    const expiry = new Date(Date.now() + 10 * 60 * 1000);
    await prisma.user.update({
      where: { id: user.id },
      data: { verificationCode: code, verificationCodeExpiry: expiry },
    });

    try {
      await sendVerificationEmail(user.email, code);
    } catch (err) {
      console.error('Failed to send verification email:', err);
    }

    const error: any = new Error('Please verify your email before logging in');
    error.code = 'EMAIL_NOT_VERIFIED';
    error.email = user.email;
    throw error;
  }

  const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      isVerified: user.isVerified,
      emailVerified: user.emailVerified,
      role: user.role,
    },
  };
};

export const verifyEmail = async (data: VerifyEmailData) => {
  const user = await prisma.user.findUnique({ where: { email: data.email } });

  if (!user) {
    throw new Error('User not found');
  }

  if (user.emailVerified) {
    throw new Error('Email already verified');
  }

  if (!user.verificationCode || !user.verificationCodeExpiry) {
    throw new Error('No verification code found. Please request a new one.');
  }

  if (new Date() > user.verificationCodeExpiry) {
    throw new Error('Verification code has expired. Please request a new one.');
  }

  if (user.verificationCode !== data.code) {
    throw new Error('Invalid verification code');
  }

  const updatedUser = await prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerified: true,
      verificationCode: null,
      verificationCodeExpiry: null,
    },
  });

  const token = jwt.sign({ userId: updatedUser.id, role: updatedUser.role }, JWT_SECRET, { expiresIn: '7d' });

  return {
    token,
    user: {
      id: updatedUser.id,
      email: updatedUser.email,
      isVerified: updatedUser.isVerified,
      emailVerified: updatedUser.emailVerified,
      role: updatedUser.role,
    },
  };
};

export const resendCode = async (data: ResendCodeData) => {
  const user = await prisma.user.findUnique({ where: { email: data.email } });

  if (!user) {
    throw new Error('User not found');
  }

  if (user.emailVerified) {
    throw new Error('Email already verified');
  }

  const code = generateVerificationCode();
  const expiry = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.user.update({
    where: { id: user.id },
    data: { verificationCode: code, verificationCodeExpiry: expiry },
  });

  await sendVerificationEmail(user.email, code);

  return { message: 'Verification code sent successfully' };
};

export const getMe = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      isVerified: true,
      emailVerified: true,
      role: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new Error('User not found');
  }

  return user;
};

// --- Social Login ---

export const googleLogin = async (accessToken: string) => {
  // Verify the access token and get user info from Google
  const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    throw new Error('Invalid Google access token');
  }

  const payload = await response.json();
  if (!payload.email) {
    throw new Error('Failed to get email from Google');
  }

  let user = await prisma.user.findUnique({ where: { email: payload.email } });

  if (!user) {
    // Create new user - social logins are auto-verified
    const randomPassword = crypto.randomBytes(32).toString('hex');
    const hashedPassword = await bcrypt.hash(randomPassword, 10);

    user = await prisma.user.create({
      data: {
        email: payload.email,
        password: hashedPassword,
        isVerified: true,
        emailVerified: true,
        role: 'FREE_USER',
        googleId: payload.sub,
      },
    });
  } else if (!user.googleId) {
    // Link Google account to existing user + auto-verify
    user = await prisma.user.update({
      where: { id: user.id },
      data: { googleId: payload.sub, emailVerified: true },
    });
  }

  const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      isVerified: user.isVerified,
      emailVerified: user.emailVerified,
      role: user.role,
    },
  };
};

export const deleteAccount = async (userId: string) => {
  // 1. Delete all user jobs from DB
  await prisma.job.deleteMany({
    where: { userId },
  });

  // 2. Delete the user
  await prisma.user.delete({
    where: { id: userId },
  });

  return { message: 'Account and all associated data deleted successfully' };
};

