'use client';

import { useToastStore } from '@/lib/toastStore';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: 20, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 20, scale: 0.95 }}
            className={cn(
              "pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-lg border min-w-[300px] glass",
              toast.type === 'success' && "border-green-100 bg-green-50/90 text-green-800",
              toast.type === 'error' && "border-red-100 bg-red-50/90 text-red-800",
              toast.type === 'info' && "border-violet-100 bg-violet-50/90 text-violet-800"
            )}
          >
            {toast.type === 'success' && <CheckCircle2 className="h-5 w-5 text-green-600" />}
            {toast.type === 'error' && <AlertCircle className="h-5 w-5 text-red-600" />}
            {toast.type === 'info' && <Info className="h-5 w-5 text-violet-600" />}
            
            <p className="flex-1 text-sm font-bold">{toast.message}</p>
            
            <button 
              onClick={() => removeToast(toast.id)}
              className="p-1 hover:bg-black/5 rounded-full transition-colors"
            >
              <X className="h-4 w-4 opacity-50" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
