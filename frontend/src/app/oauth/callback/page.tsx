'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Music, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { youtubeApi } from '@/lib/api';

function OAuthCallbackContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Connecting your YouTube channel...');

  useEffect(() => {
    const code = searchParams.get('code');
    const error = searchParams.get('error');

    if (error) {
      setStatus('error');
      setMessage('Authorization was cancelled or denied.');
      setTimeout(() => router.push('/dashboard?youtube=error'), 2000);
      return;
    }

    if (!code) {
      setStatus('error');
      setMessage('No authorization code received.');
      setTimeout(() => router.push('/dashboard?youtube=error'), 2000);
      return;
    }

    youtubeApi.exchange(code)
      .then(() => {
        setStatus('success');
        setMessage('YouTube channel connected successfully!');
        setTimeout(() => router.push('/dashboard?youtube=connected'), 1500);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err.response?.data?.error || 'Failed to connect YouTube channel.');
        setTimeout(() => router.push('/dashboard?youtube=error'), 3000);
      });
  }, [searchParams, router]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-fuchsia-50 flex items-center justify-center p-4">
      <div className="text-center">
        <div className="inline-flex items-center gap-2 mb-8">
          <div className="bg-violet-600 p-2.5 rounded-xl shadow-lg shadow-violet-200">
            <Music className="text-white h-6 w-6" />
          </div>
          <span className="font-black text-2xl tracking-tight text-slate-900 italic">LofiMaker</span>
        </div>

        <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl shadow-violet-100/50 border border-white/60 p-8 max-w-sm mx-auto">
          {status === 'loading' && (
            <Loader2 className="h-10 w-10 text-violet-600 animate-spin mx-auto mb-4" />
          )}
          {status === 'success' && (
            <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-4" />
          )}
          {status === 'error' && (
            <XCircle className="h-10 w-10 text-red-500 mx-auto mb-4" />
          )}
          <p className="text-slate-700 font-medium">{message}</p>
          <p className="text-slate-400 text-xs mt-2">Redirecting to dashboard...</p>
        </div>
      </div>
    </div>
  );
}

export default function OAuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="h-8 w-8 text-violet-600 animate-spin" />
        </div>
      }
    >
      <OAuthCallbackContent />
    </Suspense>
  );
}
