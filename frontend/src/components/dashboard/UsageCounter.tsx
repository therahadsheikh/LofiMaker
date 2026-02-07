'use client';

import { useEffect, useState } from 'react';
import { jobsApi, batchApi } from '@/lib/api';

const MONTHLY_LIMIT = 3;

export function UsageCounter() {
  const [used, setUsed] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUsage = async () => {
      try {
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);

        const [jobsRes, batchesRes] = await Promise.all([
          jobsApi.list(),
          batchApi.list().catch(() => ({ data: [] })),
        ]);

        // Count single jobs (no batch) this month
        const singleJobsThisMonth = jobsRes.data.filter(
          (j: any) => !j.batchId && new Date(j.createdAt) >= startOfMonth
        ).length;

        // Count batches this month
        const batchesThisMonth = batchesRes.data.filter(
          (b: any) => new Date(b.createdAt) >= startOfMonth
        ).length;

        setUsed(singleJobsThisMonth + batchesThisMonth);
      } catch (err) {
        console.error('Failed to fetch usage:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUsage();
  }, []);

  const percentage = Math.min(100, (used / MONTHLY_LIMIT) * 100);
  const remaining = Math.max(0, MONTHLY_LIMIT - used);
  const circumference = 2 * Math.PI * 40;
  const offset = circumference - (percentage / 100) * circumference;

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 animate-pulse">
        <div className="h-5 bg-slate-200 rounded w-32 mb-4" />
        <div className="h-24 bg-slate-100 rounded" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6">
      <h3 className="font-semibold text-slate-900 mb-4">Monthly Usage</h3>
      <div className="flex items-center gap-6">
        <div className="relative w-24 h-24">
          <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="40" fill="none" stroke="#e2e8f0" strokeWidth="8" />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke={percentage >= 100 ? '#ef4444' : '#7c3aed'}
              strokeWidth="8"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-lg font-bold text-slate-900">{used}/{MONTHLY_LIMIT}</span>
          </div>
        </div>
        <div>
          <p className="text-sm text-slate-600">
            <span className="font-semibold text-slate-900">{remaining}</span> conversion{remaining !== 1 ? 's' : ''} remaining
          </p>
          <p className="text-xs text-slate-400 mt-1">Resets on the 1st of each month</p>
          <p className="text-xs text-slate-400 mt-0.5">A playlist counts as 1 conversion</p>
          {percentage >= 100 && (
            <p className="text-xs text-red-500 font-semibold mt-2">Limit reached! Upgrade for unlimited.</p>
          )}
        </div>
      </div>
    </div>
  );
}
