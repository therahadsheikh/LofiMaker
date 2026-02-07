'use client';

import { create } from 'zustand';

export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'SUBSCRIBED_USER' | 'FREE_USER';

interface User {
  id: string;
  email: string;
  isVerified: boolean;
  emailVerified: boolean;
  role: UserRole;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  setUser: (user: User | null, token: string | null) => void;
  logout: () => void;
  hydrate: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isHydrated: false,
  setUser: (user, token) => {
    if (user && token) {
      localStorage.setItem('lofi_user', JSON.stringify(user));
      localStorage.setItem('lofi_token', token);
    } else {
      localStorage.removeItem('lofi_user');
      localStorage.removeItem('lofi_token');
    }
    set({ user, token, isAuthenticated: !!user });
  },
  logout: () => {
    localStorage.removeItem('lofi_user');
    localStorage.removeItem('lofi_token');
    set({ user: null, token: null, isAuthenticated: false });
  },
  hydrate: () => {
    try {
      const userStr = localStorage.getItem('lofi_user');
      const token = localStorage.getItem('lofi_token');
      if (userStr && token) {
        const user = JSON.parse(userStr) as User;
        set({ user, token, isAuthenticated: true, isHydrated: true });
      } else {
        set({ isHydrated: true });
      }
    } catch {
      set({ isHydrated: true });
    }
  },
}));
