'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, Radio, Power, PowerOff, Upload, RefreshCw, ImagePlus, X } from 'lucide-react';
import { channelApi } from '@/lib/api';
import { useToastStore } from '@/lib/toastStore';

interface ThumbnailTemplate {
  id: string;
  name: string;
  imagePath: string;
}

interface FollowedChannel {
  id: string;
  channelUrl: string;
  channelId: string;
  channelName: string;
  thumbnailUrl: string | null;
  templateId: string | null;
  template: { id: string; name: string } | null;
  autoUpload: boolean;
  isActive: boolean;
  lastCheckedAt: string;
  lastVideoId: string | null;
  createdAt: string;
}

export function FollowedChannels() {
  const [channels, setChannels] = useState<FollowedChannel[]>([]);
  const [templates, setTemplates] = useState<ThumbnailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showTemplateUpload, setShowTemplateUpload] = useState(false);
  const [channelUrl, setChannelUrl] = useState('');
  const [adding, setAdding] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateFile, setTemplateFile] = useState<File | null>(null);
  const { addToast } = useToastStore();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [channelsRes, templatesRes] = await Promise.all([
        channelApi.list(),
        channelApi.listTemplates(),
      ]);
      setChannels(channelsRes.data.data);
      setTemplates(templatesRes.data.data);
    } catch {
      addToast('Failed to load channel data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleFollow = async () => {
    if (!channelUrl.trim()) return;
    setAdding(true);
    try {
      await channelApi.follow(channelUrl.trim());
      addToast('Channel followed!', 'success');
      setChannelUrl('');
      setShowAdd(false);
      fetchData();
    } catch (err: any) {
      addToast(err.response?.data?.error || 'Failed to follow channel', 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleUnfollow = async (id: string) => {
    try {
      await channelApi.unfollow(id);
      addToast('Channel unfollowed', 'success');
      setChannels((prev) => prev.filter((c) => c.id !== id));
    } catch {
      addToast('Failed to unfollow', 'error');
    }
  };

  const toggleActive = async (ch: FollowedChannel) => {
    try {
      await channelApi.update(ch.id, { isActive: !ch.isActive });
      setChannels((prev) =>
        prev.map((c) => (c.id === ch.id ? { ...c, isActive: !c.isActive } : c))
      );
    } catch {
      addToast('Failed to update channel', 'error');
    }
  };

  const toggleAutoUpload = async (ch: FollowedChannel) => {
    try {
      await channelApi.update(ch.id, { autoUpload: !ch.autoUpload });
      setChannels((prev) =>
        prev.map((c) => (c.id === ch.id ? { ...c, autoUpload: !c.autoUpload } : c))
      );
    } catch {
      addToast('Failed to update channel', 'error');
    }
  };

  const setTemplate = async (channelId: string, templateId: string | null) => {
    try {
      await channelApi.update(channelId, { templateId });
      fetchData();
    } catch {
      addToast('Failed to set template', 'error');
    }
  };

  const handleUploadTemplate = async () => {
    if (!templateFile) return;
    try {
      const formData = new FormData();
      formData.append('image', templateFile);
      formData.append('name', templateName || 'Untitled');
      await channelApi.createTemplate(formData);
      addToast('Template uploaded', 'success');
      setTemplateFile(null);
      setTemplateName('');
      setShowTemplateUpload(false);
      fetchData();
    } catch {
      addToast('Failed to upload template', 'error');
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    try {
      await channelApi.deleteTemplate(id);
      addToast('Template deleted', 'success');
      setTemplates((prev) => prev.filter((t) => t.id !== id));
    } catch {
      addToast('Failed to delete template', 'error');
    }
  };

  const activeCount = channels.filter((c) => c.isActive).length;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Radio className="h-4 w-4 text-violet-500" />
            Follow & Fetch (Auto-Pilot)
          </h3>
          <p className="text-sm text-slate-500">
            {activeCount} active channel{activeCount !== 1 ? 's' : ''} monitored
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowTemplateUpload(!showTemplateUpload)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200 transition-colors"
          >
            <ImagePlus className="h-3.5 w-3.5" /> Template
          </button>
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-violet-100 text-violet-700 rounded-lg hover:bg-violet-200 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" /> Follow Channel
          </button>
          <button
            onClick={fetchData}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className="h-4 w-4 text-slate-500" />
          </button>
        </div>
      </div>

      {/* Follow Channel Form */}
      {showAdd && (
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-violet-50 dark:bg-violet-900/20 space-y-3">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Paste a YouTube channel or handle URL (e.g. https://youtube.com/@ChannelName)
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="https://youtube.com/@ChannelName"
              className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm focus:ring-2 focus:ring-violet-500 outline-none dark:bg-slate-800 dark:border-slate-700 dark:text-white"
              value={channelUrl}
              onChange={(e) => setChannelUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleFollow()}
            />
            <button
              onClick={handleFollow}
              disabled={adding || !channelUrl.trim()}
              className="px-4 py-2 bg-violet-600 text-white text-sm font-semibold rounded-lg hover:bg-violet-700 transition-colors disabled:opacity-50"
            >
              {adding ? 'Following...' : 'Follow'}
            </button>
          </div>
          <p className="text-[10px] text-slate-400">Max 10 channels. New uploads are detected every 30 minutes.</p>
        </div>
      )}

      {/* Template Upload Form */}
      {showTemplateUpload && (
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-emerald-50 dark:bg-emerald-900/20 space-y-3">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Upload a base thumbnail image. Video titles will be overlaid automatically.
          </p>
          <div className="flex gap-2 items-end">
            <div className="flex-1 space-y-2">
              <input
                type="text"
                placeholder="Template name"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500 outline-none dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
              />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setTemplateFile(e.target.files?.[0] || null)}
                className="text-sm text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-100 file:text-emerald-700 hover:file:bg-emerald-200"
              />
            </div>
            <button
              onClick={handleUploadTemplate}
              disabled={!templateFile}
              className="px-4 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50"
            >
              Upload
            </button>
          </div>
          {/* Existing templates */}
          {templates.length > 0 && (
            <div className="pt-2 space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Your Templates</p>
              {templates.map((t) => (
                <div key={t.id} className="flex items-center justify-between text-sm py-1">
                  <span className="text-slate-700 dark:text-slate-300">{t.name}</span>
                  <button
                    onClick={() => handleDeleteTemplate(t.id)}
                    className="text-slate-400 hover:text-red-500 transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Channel List */}
      {loading ? (
        <div className="p-6 animate-pulse space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-14 bg-slate-100 dark:bg-slate-800 rounded" />
          ))}
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {channels.map((ch) => (
            <div
              key={ch.id}
              className={`px-6 py-3 flex items-center gap-4 transition-colors ${
                ch.isActive
                  ? 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  : 'opacity-50 bg-slate-50 dark:bg-slate-800/30'
              }`}
            >
              {/* Channel info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {ch.channelName}
                </p>
                <p className="text-xs text-slate-500 truncate">{ch.channelUrl}</p>
              </div>

              {/* Template selector */}
              <select
                value={ch.templateId || ''}
                onChange={(e) => setTemplate(ch.id, e.target.value || null)}
                className="text-[10px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              >
                <option value="">No template</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>

              {/* Auto-upload toggle */}
              <button
                onClick={() => toggleAutoUpload(ch)}
                title={ch.autoUpload ? 'Auto-upload ON' : 'Auto-upload OFF'}
                className={`p-1.5 rounded-lg transition-colors ${
                  ch.autoUpload
                    ? 'bg-blue-100 text-blue-600 hover:bg-blue-200'
                    : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
              </button>

              {/* Active toggle */}
              <button
                onClick={() => toggleActive(ch)}
                title={ch.isActive ? 'Monitoring active' : 'Monitoring paused'}
                className={`p-1.5 rounded-lg transition-colors ${
                  ch.isActive
                    ? 'bg-emerald-100 text-emerald-600 hover:bg-emerald-200'
                    : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                }`}
              >
                {ch.isActive ? <Power className="h-3.5 w-3.5" /> : <PowerOff className="h-3.5 w-3.5" />}
              </button>

              {/* Last checked */}
              <span className="text-xs text-slate-400 shrink-0 hidden sm:inline">
                {new Date(ch.lastCheckedAt).toLocaleString()}
              </span>

              {/* Unfollow */}
              <button
                onClick={() => handleUnfollow(ch.id)}
                className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-500 transition-colors shrink-0"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          {channels.length === 0 && (
            <p className="px-6 py-8 text-center text-slate-400 text-sm">
              No channels followed yet. Click &quot;Follow Channel&quot; to get started.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
