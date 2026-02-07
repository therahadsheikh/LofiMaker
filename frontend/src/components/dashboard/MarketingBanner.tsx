'use client';

import { useEffect, useState } from 'react';
import { X, Megaphone } from 'lucide-react';
import { marketingApi } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';

interface Popup {
  id: string;
  title: string;
  message: string;
  type: string;
}

export function MarketingBanner() {
  const [popups, setPopups] = useState<Popup[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  useEffect(() => {
    marketingApi.getMyPopups()
      .then(({ data }) => setPopups(data))
      .catch(() => {});
  }, []);

  const dismiss = (id: string) => {
    setDismissed((prev) => new Set(prev).add(id));
  };

  const visible = popups.filter((p) => !dismissed.has(p.id));
  if (visible.length === 0) return null;

  return (
    <div className="space-y-3">
      <AnimatePresence>
        {visible.map((popup) => (
          <motion.div
            key={popup.id}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            className={`rounded-xl border p-4 flex items-start gap-3 ${
              popup.type === 'MODAL'
                ? 'bg-gradient-to-r from-violet-50 to-fuchsia-50 border-violet-200'
                : 'bg-blue-50 border-blue-200'
            }`}
          >
            <Megaphone className={`h-5 w-5 shrink-0 mt-0.5 ${popup.type === 'MODAL' ? 'text-violet-600' : 'text-blue-600'}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-900">{popup.title}</p>
              <p className="text-xs text-slate-600 mt-0.5">{popup.message}</p>
            </div>
            <button onClick={() => dismiss(popup.id)} className="shrink-0 p-1 hover:bg-white/50 rounded-lg transition-colors">
              <X className="h-4 w-4 text-slate-400" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
