import * as authService from '../services/auth.service';
import prisma from '../config/db';
import bcrypt from 'bcryptjs';

jest.mock('../config/db', () => ({
  user: {
    create: jest.fn(),
    findUnique: jest.fn(),
  },
}));

jest.mock('bcryptjs', () => ({
  hash: jest.fn().mockResolvedValue('hashed_password'),
  compare: jest.fn(),
}));

describe('Auth Service', () => {
  it('should register a user', async () => {
    const userData = { email: 'test@example.com', password: 'password123', isVerified: true };
    (prisma.user.create as jest.Mock).mockResolvedValue({ id: '1', email: userData.email });

    const result = await authService.register(userData);
    
    expect(result.email).toBe(userData.email);
    expect(prisma.user.create).toHaveBeenCalled();
  });

  it('should login a user and return a token', async () => {
    const loginData = { email: 'test@example.com', password: 'password123' };
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: '1',
      email: loginData.email,
      password: 'hashed_password',
      isVerified: true
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    const result = await authService.login(loginData);

    expect(result.token).toBeDefined();
    expect(result.user.email).toBe(loginData.email);
  });
});
