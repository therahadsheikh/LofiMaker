'use client';

import { useEffect, useState } from 'react';
import { Link2, Users, DollarSign, MousePointerClick, Copy, Check, RefreshCw } from 'lucide-react';
import { affiliateApi } from '@/lib/api';
import { useToastStore } from '@/lib/toastStore';

interface Referral {
  id: string;
  referredEmail: string;
  status: string;
  commission: number;
  createdAt: string;
}

interface AffiliateData {
  id: string;
  referralCode: string;
  status: string;
  totalClicks: number;
  totalSignups: number;
  totalEarnings: number;
  paidOut: number;
  referrals: Referral[];
}

export function AffiliateDashboard() {
  const [affiliate, setAffiliate] = useState<AffiliateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [copied, setCopied] = useState(false);
  const { addToast } = useToastStore();

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data } = await affiliateApi.getMe();
      setAffiliate(data.data);
    } catch {
      // Not an affiliate yet, that's fine
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleApply = async () => {
    setApplying(true);
    try {
      const { data } = await affiliateApi.apply();
      setAffiliate(data.data);
      addToast('Affiliate application submitted!', 'success');
    } catch (err: any) {
      addToast(err.response?.data?.error || 'Failed to apply', 'error');
    } finally {
      setApplying(false);
    }
  };

  const copyLink = () => {
    if (!affiliate) return;
    const link = `${window.location.origin}/?ref=${affiliate.referralCode}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 animate-pulse">
        <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded w-40 mb-4" />
        <div className="h-20 bg-slate-100 dark:bg-slate-800 rounded" />
      </div>
    );
  }

  // Not yet an affiliate — show apply CTA
  if (!affiliate) {
    return (
      <div className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-xl border border-amber-200 dark:border-amber-800 p-6">
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-600">
            <Link2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white">Affiliate Program</h3>
            <p className="text-sm text-slate-500">Earn commissions by referring users to LofiMaker</p>
          </div>
        </div>
        <button
          onClick={handleApply}
          disabled={applying}
          className="px-4 py-2 bg-amber-600 text-white text-sm font-semibold rounded-lg hover:bg-amber-700 transition-colors disabled:opacity-50"
        >
          {applying ? 'Applying...' : 'Apply to Become an Affiliate'}
        </button>
      </div>
    );
  }

  // Pending approval
  if (affiliate.status === 'PENDING') {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-amber-200 dark:border-amber-800 p-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-amber-100 text-amber-600">
            <Link2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white">Affiliate Application Pending</h3>
            <p className="text-sm text-slate-500">Your application is being reviewed. You&apos;ll be notified once approved.</p>
          </div>
        </div>
      </div>
    );
  }

  // Rejected
  if (affiliate.status === 'REJECTED') {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-red-200 dark:border-red-800 p-6">
        <h3 className="font-semibold text-slate-900 dark:text-white">Affiliate Application Rejected</h3>
        <p className="text-sm text-slate-500 mt-1">Your application was not approved at this time.</p>
      </div>
    );
  }

  // Approved — show full dashboard
  const unpaid = affiliate.totalEarnings - affiliate.paidOut;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Link2 className="h-4 w-4 text-amber-500" />
            Affiliate Dashboard
          </h3>
          <p className="text-sm text-slate-500">Your referral stats and earnings</p>
        </div>
        <button onClick={fetchData} className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
          <RefreshCw className="h-4 w-4 text-slate-500" />
        </button>
      </div>

      {/* Referral Link */}
      <div className="px-6 py-3 bg-amber-50 dark:bg-amber-900/20 border-b border-slate-100 dark:border-slate-800">
        <p className="text-xs font-semibold text-slate-500 mb-1">Your Referral Link</p>
        <div className="flex items-center gap-2">
          <code className="flex-1 text-sm bg-white dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 truncate">
            {typeof window !== 'undefined' ? `${window.location.origin}/?ref=${affiliate.referralCode}` : `/?ref=${affiliate.referralCode}`}
          </code>
          <button
            onClick={copyLink}
            className="p-2 rounded-lg bg-amber-100 text-amber-700 hover:bg-amber-200 transition-colors"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-100 dark:bg-slate-800">
        <div className="bg-white dark:bg-slate-900 p-4 text-center">
          <MousePointerClick className="h-4 w-4 text-blue-500 mx-auto mb-1" />
          <p className="text-lg font-bold text-slate-900 dark:text-white">{affiliate.totalClicks}</p>
          <p className="text-[10px] text-slate-500">Clicks</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 text-center">
          <Users className="h-4 w-4 text-violet-500 mx-auto mb-1" />
          <p className="text-lg font-bold text-slate-900 dark:text-white">{affiliate.totalSignups}</p>
          <p className="text-[10px] text-slate-500">Signups</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 text-center">
          <DollarSign className="h-4 w-4 text-emerald-500 mx-auto mb-1" />
          <p className="text-lg font-bold text-slate-900 dark:text-white">${affiliate.totalEarnings.toFixed(2)}</p>
          <p className="text-[10px] text-slate-500">Total Earned</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 text-center">
          <DollarSign className="h-4 w-4 text-amber-500 mx-auto mb-1" />
          <p className="text-lg font-bold text-slate-900 dark:text-white">${unpaid.toFixed(2)}</p>
          <p className="text-[10px] text-slate-500">Unpaid</p>
        </div>
      </div>

      {/* Recent Referrals */}
      {affiliate.referrals.length > 0 && (
        <div>
          <div className="px-6 py-2 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Recent Referrals</p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {affiliate.referrals.map((ref) => (
              <div key={ref.id} className="px-6 py-2 flex items-center justify-between text-sm">
                <span className="text-slate-700 dark:text-slate-300">{ref.referredEmail}</span>
                <div className="flex items-center gap-3">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    ref.status === 'CONVERTED' ? 'bg-emerald-100 text-emerald-700' :
                    ref.status === 'PAID_OUT' ? 'bg-blue-100 text-blue-700' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    {ref.status.replace(/_/g, ' ')}
                  </span>
                  {ref.commission > 0 && (
                    <span className="text-xs text-emerald-600 font-semibold">${ref.commission.toFixed(2)}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
