'use client';

import { Suspense } from 'react';
import { useAuthStore, UserRole } from '@/lib/store';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { Navbar } from '@/components/layout/Navbar';
import { YouTubeConnect } from '@/components/dashboard/YouTubeConnect';
import { SuperAdminDashboard } from '@/components/dashboard/SuperAdminDashboard';
import { AdminDashboard } from '@/components/dashboard/AdminDashboard';
import { SubscribedUserDashboard } from '@/components/dashboard/SubscribedUserDashboard';
import { FreeUserDashboard } from '@/components/dashboard/FreeUserDashboard';

const roleBadgeColors: Record<UserRole, string> = {
  SUPER_ADMIN: 'bg-red-100 text-red-700 border-red-200',
  ADMIN: 'bg-amber-100 text-amber-700 border-amber-200',
  SUBSCRIBED_USER: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  FREE_USER: 'bg-slate-100 text-slate-600 border-slate-200',
};

const roleLabels: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  SUBSCRIBED_USER: 'Pro User',
  FREE_USER: 'Free User',
};

function DashboardContent() {
  const user = useAuthStore((s) => s.user);

  if (!user) return null;

  const renderDashboard = () => {
    switch (user.role) {
      case 'SUPER_ADMIN':
        return <SuperAdminDashboard />;
      case 'ADMIN':
        return <AdminDashboard />;
      case 'SUBSCRIBED_USER':
        return <SubscribedUserDashboard />;
      case 'FREE_USER':
      default:
        return <FreeUserDashboard />;
    }
  };

  return (
    <>
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome back, <span className="text-violet-600">{user.email.split('@')[0]}</span>
            </h1>
            <span className={`text-xs font-bold uppercase tracking-tight px-2.5 py-1 rounded-full border ${roleBadgeColors[user.role]}`}>
              {roleLabels[user.role]}
            </span>
          </div>
          <p className="text-slate-500 text-sm">Here&apos;s what&apos;s happening with your account</p>
        </div>

        <div className="mb-6">
          <Suspense fallback={<div className="h-16 bg-white rounded-xl border border-slate-200 animate-pulse" />}>
            <YouTubeConnect />
          </Suspense>
        </div>

        {renderDashboard()}
      </div>
    </>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}
