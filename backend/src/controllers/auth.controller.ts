import { Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { registerSchema, loginSchema, verifyEmailSchema, resendCodeSchema } from '../types/auth.types';

export const register = async (req: Request, res: Response) => {
  try {
    const validatedData = registerSchema.parse(req.body);
    const user = await authService.register(validatedData);
    res.status(201).json(user);
  } catch (error: any) {
    if (error.code === 'EMAIL_EXISTS') {
      return res.status(409).json({ error: error.message });
    }
    res.status(400).json({ error: error.message || 'Registration failed' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const validatedData = loginSchema.parse(req.body);
    const result = await authService.login(validatedData);
    res.json(result);
  } catch (error: any) {
    if (error.code === 'EMAIL_NOT_VERIFIED') {
      return res.status(403).json({
        error: error.message,
        code: 'EMAIL_NOT_VERIFIED',
        email: error.email,
      });
    }
    res.status(401).json({ error: error.message || 'Login failed' });
  }
};

export const verifyEmail = async (req: Request, res: Response) => {
  try {
    const validatedData = verifyEmailSchema.parse(req.body);
    const result = await authService.verifyEmail(validatedData);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Verification failed' });
  }
};

export const resendCode = async (req: Request, res: Response) => {
  try {
    const validatedData = resendCodeSchema.parse(req.body);
    const result = await authService.resendCode(validatedData);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to resend code' });
  }
};

export const me = async (req: any, res: Response) => {
  try {
    const user = await authService.getMe(req.user.userId);
    res.json(user);
  } catch (error: any) {
    res.status(404).json({ error: 'User not found' });
  }
};

export const googleLogin = async (req: Request, res: Response) => {
  try {
    const { accessToken } = req.body;
    if (!accessToken) {
      return res.status(400).json({ error: 'Google access token is required' });
    }
    const result = await authService.googleLogin(accessToken);
    res.json(result);
  } catch (error: any) {
    res.status(401).json({ error: error.message || 'Google login failed' });
  }
};

export const deleteAccount = async (req: any, res: Response) => {
  try {
    const result = await authService.deleteAccount(req.user.userId);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete account' });
  }
};

