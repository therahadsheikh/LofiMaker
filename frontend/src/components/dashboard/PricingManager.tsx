'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, DollarSign, Edit3, Check, X, RefreshCw } from 'lucide-react';
import { adminApi } from '@/lib/api';
import { useToastStore } from '@/lib/toastStore';

interface PricingTier {
  id: string;
  name: string;
  price: number;
  interval: string;
  features: string;
  jobLimit: number;
  isActive: boolean;
  sortOrder: number;
}

export function PricingManager() {
  const [tiers, setTiers] = useState<PricingTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const { addToast } = useToastStore();

  // Create form
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [interval, setInterval] = useState('MONTHLY');
  const [features, setFeatures] = useState('');
  const [jobLimit, setJobLimit] = useState('-1');

  // Edit form
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editInterval, setEditInterval] = useState('');
  const [editFeatures, setEditFeatures] = useState('');
  const [editJobLimit, setEditJobLimit] = useState('');

  const fetchTiers = async () => {
    setLoading(true);
    try {
      const { data } = await adminApi.listPricingTiers();
      setTiers(data.data);
    } catch {
      addToast('Failed to fetch pricing tiers', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTiers(); }, []);

  const handleCreate = async () => {
    if (!name || !price) return;
    try {
      const featureList = features.split(',').map((f) => f.trim()).filter(Boolean);
      await adminApi.createPricingTier({
        name,
        price: parseFloat(price),
        interval,
        features: featureList,
        jobLimit: parseInt(jobLimit),
      });
      addToast('Pricing tier created', 'success');
      setName(''); setPrice(''); setFeatures(''); setShowCreate(false);
      fetchTiers();
    } catch {
      addToast('Failed to create tier', 'error');
    }
  };

  const startEdit = (tier: PricingTier) => {
    setEditId(tier.id);
    setEditName(tier.name);
    setEditPrice(tier.price.toString());
    setEditInterval(tier.interval);
    try {
      const parsed = JSON.parse(tier.features);
      setEditFeatures(Array.isArray(parsed) ? parsed.join(', ') : tier.features);
    } catch {
      setEditFeatures(tier.features);
    }
    setEditJobLimit(tier.jobLimit.toString());
  };

  const handleSaveEdit = async () => {
    if (!editId) return;
    try {
      const featureList = editFeatures.split(',').map((f) => f.trim()).filter(Boolean);
      await adminApi.updatePricingTier(editId, {
        name: editName,
        price: parseFloat(editPrice),
        interval: editInterval,
        features: featureList,
        jobLimit: parseInt(editJobLimit),
      });
      addToast('Tier updated', 'success');
      setEditId(null);
      fetchTiers();
    } catch {
      addToast('Failed to update tier', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminApi.deletePricingTier(id);
      addToast('Tier deleted', 'success');
      setTiers((prev) => prev.filter((t) => t.id !== id));
    } catch {
      addToast('Failed to delete tier', 'error');
    }
  };

  const toggleActive = async (tier: PricingTier) => {
    try {
      await adminApi.updatePricingTier(tier.id, { isActive: !tier.isActive });
      setTiers((prev) =>
        prev.map((t) => (t.id === tier.id ? { ...t, isActive: !t.isActive } : t))
      );
    } catch {
      addToast('Failed to toggle tier', 'error');
    }
  };

  const parseFeatures = (str: string): string[] => {
    try {
      const parsed = JSON.parse(str);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-emerald-500" />
            Dynamic Pricing
          </h3>
          <p className="text-sm text-slate-500">{tiers.length} tier{tiers.length !== 1 ? 's' : ''} configured</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" /> New Tier
          </button>
          <button onClick={fetchTiers} className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
            <RefreshCw className="h-4 w-4 text-slate-500" />
          </button>
        </div>
      </div>

      {/* Create Form */}
      {showCreate && (
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-emerald-50 dark:bg-emerald-900/20 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input type="text" placeholder="Tier name (e.g. Pro)" className="px-3 py-2 rounded-lg border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500 outline-none dark:bg-slate-800 dark:border-slate-700 dark:text-white" value={name} onChange={(e) => setName(e.target.value)} />
            <input type="number" placeholder="Price ($)" className="px-3 py-2 rounded-lg border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500 outline-none dark:bg-slate-800 dark:border-slate-700 dark:text-white" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select value={interval} onChange={(e) => setInterval(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-200 text-sm dark:bg-slate-800 dark:border-slate-700 dark:text-white">
              <option value="MONTHLY">Monthly</option>
              <option value="LIFETIME">Lifetime</option>
              <option value="ONE_TIME">One-Time</option>
            </select>
            <input type="number" placeholder="Job limit (-1 = unlimited)" className="px-3 py-2 rounded-lg border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500 outline-none dark:bg-slate-800 dark:border-slate-700 dark:text-white" value={jobLimit} onChange={(e) => setJobLimit(e.target.value)} />
          </div>
          <input type="text" placeholder="Features (comma separated)" className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500 outline-none dark:bg-slate-800 dark:border-slate-700 dark:text-white" value={features} onChange={(e) => setFeatures(e.target.value)} />
          <button onClick={handleCreate} className="px-4 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700 transition-colors">
            Create Tier
          </button>
        </div>
      )}

      {/* Tier List */}
      {loading ? (
        <div className="p-6 animate-pulse space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="h-16 bg-slate-100 dark:bg-slate-800 rounded" />)}
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {tiers.map((tier) => (
            <div key={tier.id} className="px-6 py-4">
              {editId === tier.id ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" className="px-2 py-1 text-sm border rounded dark:bg-slate-800 dark:border-slate-700 dark:text-white" value={editName} onChange={(e) => setEditName(e.target.value)} />
                    <input type="number" className="px-2 py-1 text-sm border rounded dark:bg-slate-800 dark:border-slate-700 dark:text-white" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select className="px-2 py-1 text-sm border rounded dark:bg-slate-800 dark:border-slate-700 dark:text-white" value={editInterval} onChange={(e) => setEditInterval(e.target.value)}>
                      <option value="MONTHLY">Monthly</option>
                      <option value="LIFETIME">Lifetime</option>
                      <option value="ONE_TIME">One-Time</option>
                    </select>
                    <input type="number" className="px-2 py-1 text-sm border rounded dark:bg-slate-800 dark:border-slate-700 dark:text-white" value={editJobLimit} onChange={(e) => setEditJobLimit(e.target.value)} />
                  </div>
                  <input type="text" className="w-full px-2 py-1 text-sm border rounded dark:bg-slate-800 dark:border-slate-700 dark:text-white" value={editFeatures} onChange={(e) => setEditFeatures(e.target.value)} />
                  <div className="flex gap-2">
                    <button onClick={handleSaveEdit} className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200"><Check className="h-3.5 w-3.5" /></button>
                    <button onClick={() => setEditId(null)} className="p-1.5 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200"><X className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{tier.name}</p>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${tier.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {tier.isActive ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      ${tier.price}/{tier.interval.toLowerCase()} | {tier.jobLimit === -1 ? 'Unlimited' : tier.jobLimit} jobs
                    </p>
                    {parseFeatures(tier.features).length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {parseFeatures(tier.features).map((f, i) => (
                          <span key={i} className="text-[10px] px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded">
                            {f}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <button onClick={() => toggleActive(tier)} className="text-xs px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 transition-colors">
                    {tier.isActive ? 'Disable' : 'Enable'}
                  </button>
                  <button onClick={() => startEdit(tier)} className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 text-slate-400 hover:text-blue-500 transition-colors">
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button onClick={() => handleDelete(tier.id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-500 transition-colors">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
          {tiers.length === 0 && (
            <p className="px-6 py-8 text-center text-slate-400 text-sm">No pricing tiers configured yet.</p>
          )}
        </div>
      )}
    </div>
  );
}
