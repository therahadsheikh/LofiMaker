'use client';

import { useEffect, useState } from 'react';
import { Users, Music, CheckCircle, XCircle, Shield, Crown, Star, UserIcon } from 'lucide-react';
import { adminApi } from '@/lib/api';

interface Stats {
  totalUsers: number;
  totalJobs: number;
  completedJobs: number;
  failedJobs: number;
  usersByRole: Record<string, number>;
}

export function SystemStats() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getSystemStats()
      .then(({ data }) => setStats(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-200 p-5 animate-pulse">
            <div className="h-4 bg-slate-200 rounded w-20 mb-3" />
            <div className="h-8 bg-slate-200 rounded w-16" />
          </div>
        ))}
      </div>
    );
  }

  if (!stats) return null;

  const cards = [
    { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'text-violet-600 bg-violet-100' },
    { label: 'Total Jobs', value: stats.totalJobs, icon: Music, color: 'text-blue-600 bg-blue-100' },
    { label: 'Completed', value: stats.completedJobs, icon: CheckCircle, color: 'text-emerald-600 bg-emerald-100' },
    { label: 'Failed', value: stats.failedJobs, icon: XCircle, color: 'text-red-600 bg-red-100' },
  ];

  const roleIcons: Record<string, any> = {
    SUPER_ADMIN: Crown,
    ADMIN: Shield,
    SUBSCRIBED_USER: Star,
    FREE_USER: UserIcon,
  };

  const roleColors: Record<string, string> = {
    SUPER_ADMIN: 'text-red-600 bg-red-100',
    ADMIN: 'text-amber-600 bg-amber-100',
    SUBSCRIBED_USER: 'text-emerald-600 bg-emerald-100',
    FREE_USER: 'text-slate-600 bg-slate-100',
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center gap-3 mb-2">
                <div className={`p-2 rounded-lg ${card.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-sm font-medium text-slate-500">{card.label}</span>
              </div>
              <p className="text-2xl font-bold text-slate-900">{card.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Object.entries(stats.usersByRole).map(([role, count]) => {
          const Icon = roleIcons[role] || UserIcon;
          return (
            <div key={role} className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 mb-1">
                <div className={`p-1.5 rounded-lg ${roleColors[role] || 'text-slate-600 bg-slate-100'}`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <span className="text-xs font-medium text-slate-500">{role.replace(/_/g, ' ')}</span>
              </div>
              <p className="text-lg font-bold text-slate-900">{count}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
