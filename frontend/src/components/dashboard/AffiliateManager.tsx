'use client';

import { useEffect, useState } from 'react';
import { Link2, Check, X, RefreshCw } from 'lucide-react';
import { affiliateApi } from '@/lib/api';
import { useToastStore } from '@/lib/toastStore';

interface AffiliateRow {
  id: string;
  referralCode: string;
  status: string;
  totalClicks: number;
  totalSignups: number;
  totalEarnings: number;
  paidOut: number;
  user: { email: string; role: string };
  _count: { referrals: number };
  createdAt: string;
}

export function AffiliateManager() {
  const [affiliates, setAffiliates] = useState<AffiliateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToastStore();

  const fetchAffiliates = async () => {
    setLoading(true);
    try {
      const { data } = await affiliateApi.list();
      setAffiliates(data.data);
    } catch {
      addToast('Failed to load affiliates', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAffiliates(); }, []);

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await affiliateApi.updateStatus(id, status);
      addToast(`Affiliate ${status.toLowerCase()}`, 'success');
      setAffiliates((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status } : a))
      );
    } catch {
      addToast('Failed to update status', 'error');
    }
  };

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      PENDING: 'bg-amber-100 text-amber-700',
      APPROVED: 'bg-emerald-100 text-emerald-700',
      REJECTED: 'bg-red-100 text-red-700',
    };
    return colors[status] || 'bg-slate-100 text-slate-600';
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Link2 className="h-4 w-4 text-amber-500" />
            Affiliate Management
          </h3>
          <p className="text-sm text-slate-500">
            {affiliates.filter((a) => a.status === 'PENDING').length} pending approval
          </p>
        </div>
        <button onClick={fetchAffiliates} className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
          <RefreshCw className="h-4 w-4 text-slate-500" />
        </button>
      </div>

      {loading ? (
        <div className="p-6 animate-pulse space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="h-12 bg-slate-100 dark:bg-slate-800 rounded" />)}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400">
              <tr>
                <th className="text-left px-6 py-3 font-semibold">Email</th>
                <th className="text-left px-6 py-3 font-semibold">Code</th>
                <th className="text-center px-6 py-3 font-semibold">Status</th>
                <th className="text-center px-6 py-3 font-semibold">Clicks</th>
                <th className="text-center px-6 py-3 font-semibold">Signups</th>
                <th className="text-center px-6 py-3 font-semibold">Earned</th>
                <th className="text-center px-6 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {affiliates.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="px-6 py-3 font-medium text-slate-900 dark:text-white">{a.user.email}</td>
                  <td className="px-6 py-3 font-mono text-xs text-slate-500">{a.referralCode}</td>
                  <td className="px-6 py-3 text-center">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusBadge(a.status)}`}>
                      {a.status}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-center text-slate-600 dark:text-slate-400">{a.totalClicks}</td>
                  <td className="px-6 py-3 text-center text-slate-600 dark:text-slate-400">{a.totalSignups}</td>
                  <td className="px-6 py-3 text-center font-semibold text-emerald-600">${a.totalEarnings.toFixed(2)}</td>
                  <td className="px-6 py-3 text-center">
                    {a.status === 'PENDING' && (
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleStatusChange(a.id, 'APPROVED')}
                          className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-200 transition-colors"
                          title="Approve"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleStatusChange(a.id, 'REJECTED')}
                          className="p-1.5 rounded-lg bg-red-100 text-red-700 hover:bg-red-200 transition-colors"
                          title="Reject"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {affiliates.length === 0 && (
            <p className="px-6 py-8 text-center text-slate-400 text-sm">No affiliate applications yet.</p>
          )}
        </div>
      )}
    </div>
  );
}
