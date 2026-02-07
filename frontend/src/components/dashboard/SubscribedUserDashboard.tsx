'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Music, CheckCircle, Plus } from 'lucide-react';
import { jobsApi } from '@/lib/api';
import { MyJobsTable } from './MyJobsTable';
import { MarketingBanner } from './MarketingBanner';
import { FollowedChannels } from './FollowedChannels';
import { AffiliateDashboard } from './AffiliateDashboard';

export function SubscribedUserDashboard() {
  const [stats, setStats] = useState({ total: 0, completed: 0 });

  useEffect(() => {
    jobsApi.list()
      .then(({ data }) => {
        setStats({
          total: data.length,
          completed: data.filter((j: any) => j.status === 'COMPLETED').length,
        });
      })
      .catch(console.error);
  }, []);

  return (
    <div className="space-y-6">
      <MarketingBanner />
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-violet-100 text-violet-600">
              <Music className="h-4 w-4" />
            </div>
            <span className="text-sm font-medium text-slate-500">Total Jobs</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-emerald-100 text-emerald-600">
              <CheckCircle className="h-4 w-4" />
            </div>
            <span className="text-sm font-medium text-slate-500">Completed</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats.completed}</p>
        </div>
        <div className="bg-gradient-to-br from-violet-500 to-fuchsia-500 rounded-xl p-5 text-white sm:col-span-1 col-span-2">
          <p className="text-sm font-medium opacity-90 mb-2">Unlimited plan</p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 bg-white/20 hover:bg-white/30 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
          >
            <Plus className="h-4 w-4" />
            Create New
          </Link>
        </div>
      </div>
      <FollowedChannels />
      <AffiliateDashboard />
      <MyJobsTable />
    </div>
  );
}
