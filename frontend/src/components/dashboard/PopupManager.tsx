'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, Megaphone, Send, RefreshCw } from 'lucide-react';
import { marketingApi } from '@/lib/api';
import { useToastStore } from '@/lib/toastStore';

interface Popup {
  id: string;
  title: string;
  message: string;
  type: string;
  isActive: boolean;
  targetAll: boolean;
  userId: string | null;
  createdAt: string;
  user?: { email: string } | null;
}

export function PopupManager() {
  const [popups, setPopups] = useState<Popup[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showEmail, setShowEmail] = useState(false);
  const { addToast } = useToastStore();

  // Create form
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState('BANNER');
  const [targetAll, setTargetAll] = useState(true);

  // Email form
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [emailTarget, setEmailTarget] = useState('');

  const fetchPopups = async () => {
    setLoading(true);
    try {
      const { data } = await marketingApi.listAllPopups();
      setPopups(data);
    } catch {
      addToast('Failed to fetch popups', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPopups(); }, []);

  const handleCreate = async () => {
    if (!title || !message) return;
    try {
      await marketingApi.createPopup({ title, message, type, targetAll });
      addToast('Popup created', 'success');
      setTitle(''); setMessage(''); setShowCreate(false);
      fetchPopups();
    } catch {
      addToast('Failed to create popup', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await marketingApi.deletePopup(id);
      addToast('Popup deleted', 'success');
      setPopups((prev) => prev.filter((p) => p.id !== id));
    } catch {
      addToast('Failed to delete popup', 'error');
    }
  };

  const handleSendEmail = async () => {
    if (!emailSubject || !emailMessage) return;
    try {
      const { data } = await marketingApi.sendEmail({
        subject: emailSubject,
        message: emailMessage,
        targetRole: emailTarget || undefined,
      });
      addToast(data.message, 'success');
      setEmailSubject(''); setEmailMessage(''); setShowEmail(false);
    } catch {
      addToast('Failed to send email', 'error');
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white">Marketing & Popups</h3>
          <p className="text-sm text-slate-500">{popups.length} popup{popups.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowEmail(!showEmail)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors">
            <Send className="h-3.5 w-3.5" /> Email Blast
          </button>
          <button onClick={() => setShowCreate(!showCreate)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-violet-100 text-violet-700 rounded-lg hover:bg-violet-200 transition-colors">
            <Plus className="h-3.5 w-3.5" /> New Popup
          </button>
          <button onClick={fetchPopups} className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors">
            <RefreshCw className="h-4 w-4 text-slate-500" />
          </button>
        </div>
      </div>

      {/* Create Popup Form */}
      {showCreate && (
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 space-y-3">
          <input
            type="text"
            placeholder="Popup title"
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:ring-2 focus:ring-violet-500 outline-none dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            placeholder="Message..."
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm min-h-[80px] resize-none focus:ring-2 focus:ring-violet-500 outline-none dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <div className="flex items-center gap-4">
            <select value={type} onChange={(e) => setType(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-200 text-sm dark:bg-slate-800 dark:border-slate-700 dark:text-white">
              <option value="BANNER">Banner</option>
              <option value="MODAL">Modal</option>
            </select>
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
              <input type="checkbox" checked={targetAll} onChange={(e) => setTargetAll(e.target.checked)} className="rounded" />
              Target all users
            </label>
          </div>
          <button onClick={handleCreate} className="px-4 py-2 bg-violet-600 text-white text-sm font-semibold rounded-lg hover:bg-violet-700 transition-colors">
            Create Popup
          </button>
        </div>
      )}

      {/* Email Blast Form */}
      {showEmail && (
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-blue-50 dark:bg-blue-900/20 space-y-3">
          <input
            type="text"
            placeholder="Email subject"
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            value={emailSubject}
            onChange={(e) => setEmailSubject(e.target.value)}
          />
          <textarea
            placeholder="Email body..."
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm min-h-[80px] resize-none focus:ring-2 focus:ring-blue-500 outline-none dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            value={emailMessage}
            onChange={(e) => setEmailMessage(e.target.value)}
          />
          <div className="flex items-center gap-3">
            <select value={emailTarget} onChange={(e) => setEmailTarget(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-200 text-sm dark:bg-slate-800 dark:border-slate-700 dark:text-white">
              <option value="">All users</option>
              <option value="FREE_USER">Free users</option>
              <option value="SUBSCRIBED_USER">Subscribed users</option>
            </select>
            <button onClick={handleSendEmail} className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors">
              Send Email Blast
            </button>
          </div>
        </div>
      )}

      {/* Popup List */}
      {loading ? (
        <div className="p-6 animate-pulse space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="h-12 bg-slate-100 rounded" />)}
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {popups.map((popup) => (
            <div key={popup.id} className="px-6 py-3 flex items-center gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
              <Megaphone className={`h-4 w-4 shrink-0 ${popup.type === 'MODAL' ? 'text-violet-500' : 'text-blue-500'}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{popup.title}</p>
                <p className="text-xs text-slate-500 truncate">{popup.message}</p>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 shrink-0">
                {popup.type}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 bg-emerald-100 text-emerald-700">
                {popup.targetAll ? 'ALL' : popup.user?.email || 'Targeted'}
              </span>
              <span className="text-xs text-slate-400 shrink-0">{new Date(popup.createdAt).toLocaleDateString()}</span>
              <button onClick={() => handleDelete(popup.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors shrink-0">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          {popups.length === 0 && (
            <p className="px-6 py-8 text-center text-slate-400 text-sm">No popups created yet.</p>
          )}
        </div>
      )}
    </div>
  );
}
