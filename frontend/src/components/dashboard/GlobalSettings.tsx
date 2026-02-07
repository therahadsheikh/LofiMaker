'use client';

import { useEffect, useState } from 'react';
import { Settings, Save, RefreshCw } from 'lucide-react';
import { adminApi } from '@/lib/api';
import { useToastStore } from '@/lib/toastStore';

const SETTING_KEYS = [
  { key: 'affiliate_commission_rate', label: 'Affiliate Commission Rate (%)', placeholder: '20' },
  { key: 'affiliate_min_payout', label: 'Minimum Payout ($)', placeholder: '50' },
  { key: 'affiliate_cookie_days', label: 'Referral Cookie Duration (days)', placeholder: '30' },
  { key: 'free_tier_job_limit', label: 'Free Tier Monthly Job Limit', placeholder: '3' },
  { key: 'max_channels_per_user', label: 'Max Followed Channels Per User', placeholder: '10' },
  { key: 'poll_interval_minutes', label: 'Channel Poll Interval (minutes)', placeholder: '30' },
];

export function GlobalSettings() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const { addToast } = useToastStore();

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const { data } = await adminApi.getGlobalSettings();
      setSettings(data.data);
    } catch {
      addToast('Failed to fetch settings', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSettings(); }, []);

  const handleSave = async (key: string) => {
    setSaving(key);
    try {
      await adminApi.updateGlobalSetting(key, settings[key] || '');
      addToast(`Setting "${key}" updated`, 'success');
    } catch {
      addToast('Failed to save setting', 'error');
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Settings className="h-4 w-4 text-blue-500" />
            Global Settings
          </h3>
          <p className="text-sm text-slate-500">Commission rates, limits, and system configuration</p>
        </div>
        <button onClick={fetchSettings} className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
          <RefreshCw className="h-4 w-4 text-slate-500" />
        </button>
      </div>

      {loading ? (
        <div className="p-6 animate-pulse space-y-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-10 bg-slate-100 dark:bg-slate-800 rounded" />)}
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {SETTING_KEYS.map(({ key, label, placeholder }) => (
            <div key={key} className="px-6 py-3 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</p>
                <p className="text-[10px] text-slate-400 font-mono">{key}</p>
              </div>
              <input
                type="text"
                placeholder={placeholder}
                className="w-32 px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-right focus:ring-2 focus:ring-blue-500 outline-none dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                value={settings[key] || ''}
                onChange={(e) => setSettings((prev) => ({ ...prev, [key]: e.target.value }))}
              />
              <button
                onClick={() => handleSave(key)}
                disabled={saving === key}
                className="p-1.5 rounded-lg bg-blue-100 text-blue-600 hover:bg-blue-200 transition-colors disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
