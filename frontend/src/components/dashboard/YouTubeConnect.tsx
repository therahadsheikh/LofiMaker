'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Youtube, Link2, Unlink } from 'lucide-react';
import { youtubeApi } from '@/lib/api';

export function YouTubeConnect() {
  const searchParams = useSearchParams();
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    // Check for callback params
    const ytStatus = searchParams.get('youtube');
    if (ytStatus === 'connected') {
      setMessage('YouTube channel connected successfully!');
      setConnected(true);
      setLoading(false);
      return;
    }
    if (ytStatus === 'error') {
      setMessage('Failed to connect YouTube. Please try again.');
    }

    youtubeApi.getStatus()
      .then(({ data }) => setConnected(data.connected))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [searchParams]);

  const handleConnect = async () => {
    try {
      const { data } = await youtubeApi.getConnectUrl();
      window.location.href = data.url;
    } catch (err) {
      console.error('Failed to get connect URL:', err);
    }
  };

  const handleDisconnect = async () => {
    try {
      await youtubeApi.disconnect();
      setConnected(false);
      setMessage('YouTube channel disconnected.');
    } catch (err) {
      console.error('Failed to disconnect:', err);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-5 animate-pulse">
        <div className="h-5 bg-slate-200 rounded w-40 mb-3" />
        <div className="h-10 bg-slate-100 rounded" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${connected ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-500'}`}>
            <Youtube className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 text-sm">YouTube Channel</h3>
            <p className="text-xs text-slate-500">
              {connected ? 'Connected - auto-upload enabled' : 'Connect to auto-upload videos'}
            </p>
          </div>
        </div>

        {connected ? (
          <button
            onClick={handleDisconnect}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 transition-colors"
          >
            <Unlink className="h-3.5 w-3.5" />
            Disconnect
          </button>
        ) : (
          <button
            onClick={handleConnect}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 px-3 py-1.5 rounded-lg transition-colors shadow-sm"
          >
            <Link2 className="h-3.5 w-3.5" />
            Connect
          </button>
        )}
      </div>

      {message && (
        <p className={`text-xs mt-3 ${message.includes('success') || message.includes('disconnected') ? 'text-emerald-600' : 'text-red-500'}`}>
          {message}
        </p>
      )}
    </div>
  );
}
