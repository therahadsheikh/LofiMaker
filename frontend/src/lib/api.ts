'use client';

import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lofi_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-logout on 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('lofi_user');
      localStorage.removeItem('lofi_token');
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (data: { email: string; password: string; isVerified: boolean }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  verifyEmail: (data: { email: string; code: string }) =>
    api.post('/auth/verify-email', data),
  resendCode: (data: { email: string }) =>
    api.post('/auth/resend-code', data),
  googleLogin: (accessToken: string) =>
    api.post('/auth/google', { accessToken }),
  getMe: () => api.get('/auth/me'),
};

export const adminApi = {
  listUsers: (page = 1, limit = 10) =>
    api.get(`/admin/users?page=${page}&limit=${limit}`),
  updateUserRole: (userId: string, role: string) =>
    api.patch(`/admin/users/${userId}/role`, { role }),
  getSystemStats: () => api.get('/admin/stats'),
  listAllJobs: (page = 1, limit = 10) =>
    api.get(`/admin/jobs?page=${page}&limit=${limit}`),
  // Pricing Tiers
  listPricingTiers: () => api.get('/admin/pricing'),
  createPricingTier: (data: { name: string; price: number; interval?: string; features?: string[]; jobLimit?: number; sortOrder?: number }) =>
    api.post('/admin/pricing', data),
  updatePricingTier: (id: string, data: Record<string, unknown>) =>
    api.patch(`/admin/pricing/${id}`, data),
  deletePricingTier: (id: string) => api.delete(`/admin/pricing/${id}`),
  // Force Premium
  forceAssignPremium: (userId: string) =>
    api.post(`/admin/users/${userId}/force-premium`),
  // Global Settings
  getGlobalSettings: () => api.get('/admin/settings'),
  updateGlobalSetting: (key: string, value: string) =>
    api.put('/admin/settings', { key, value }),
};

export const jobsApi = {
  create: (formData: FormData) =>
    api.post('/jobs', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  list: () => api.get('/jobs'),
  getStatus: (id: string) => api.get(`/jobs/${id}`),
  getMetadata: (url: string) => api.get(`/jobs/metadata?url=${encodeURIComponent(url)}`),
};

export const batchApi = {
  resolveUrl: (url: string) => api.get(`/batches/resolve-url?url=${encodeURIComponent(url)}`),
  create: (formData: FormData) =>
    api.post('/batches', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  list: () => api.get('/batches'),
  getStatus: (id: string) => api.get(`/batches/${id}`),
};

export const marketingApi = {
  getMyPopups: () => api.get('/marketing/my-popups'),
  listAllPopups: () => api.get('/marketing/popups'),
  createPopup: (data: { title: string; message: string; type?: string; targetAll?: boolean; userId?: string }) =>
    api.post('/marketing/popups', data),
  deletePopup: (id: string) => api.delete(`/marketing/popups/${id}`),
  sendEmail: (data: { subject: string; message: string; targetRole?: string }) =>
    api.post('/marketing/send-email', data),
};

export const channelApi = {
  follow: (channelUrl: string) => api.post('/channels/follow', { channelUrl }),
  list: () => api.get('/channels'),
  update: (id: string, data: { isActive?: boolean; autoUpload?: boolean; templateId?: string | null }) =>
    api.patch(`/channels/${id}`, data),
  unfollow: (id: string) => api.delete(`/channels/${id}`),
  createTemplate: (formData: FormData) =>
    api.post('/channels/templates', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  listTemplates: () => api.get('/channels/templates'),
  deleteTemplate: (id: string) => api.delete(`/channels/templates/${id}`),
};

export const affiliateApi = {
  apply: () => api.post('/affiliates/apply'),
  getMe: () => api.get('/affiliates/me'),
  trackClick: (code: string) => api.get(`/affiliates/track/${code}`),
  recordConversion: (data: { referralCode: string; referredEmail: string }) =>
    api.post('/affiliates/convert', data),
  // Admin
  list: () => api.get('/affiliates/admin/list'),
  updateStatus: (id: string, status: string) =>
    api.patch(`/affiliates/admin/${id}/status`, { status }),
};

export const notificationApi = {
  list: () => api.get('/notifications'),
  markAsRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/notifications/read-all'),
};

export const youtubeApi = {
  getConnectUrl: () => api.get('/youtube/connect'),
  exchange: (code: string) => api.post('/youtube/exchange', { code }),
  getStatus: () => api.get('/youtube/status'),
  disconnect: () => api.delete('/youtube/disconnect'),
};

export default api;
