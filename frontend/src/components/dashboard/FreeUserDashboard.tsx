'use client';

import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { UsageCounter } from './UsageCounter';
import { MyJobsTable } from './MyJobsTable';
import { MarketingBanner } from './MarketingBanner';
import { FollowedChannels } from './FollowedChannels';
import { AffiliateDashboard } from './AffiliateDashboard';

export function FreeUserDashboard() {
  return (
    <div className="space-y-6">
      <MarketingBanner />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <UsageCounter />
        <div className="bg-gradient-to-br from-violet-500 to-fuchsia-500 rounded-xl p-6 text-white flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-5 w-5" />
              <h3 className="font-semibold">Upgrade to Pro</h3>
            </div>
            <p className="text-sm opacity-90 mb-4">
              Get unlimited conversions, priority processing, and more.
            </p>
          </div>
          <Link
            href="/pricing"
            className="inline-flex items-center justify-center bg-white/20 hover:bg-white/30 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors w-full"
          >
            View Plans
          </Link>
        </div>
      </div>
      <FollowedChannels />
      <AffiliateDashboard />
      <MyJobsTable />
    </div>
  );
}
