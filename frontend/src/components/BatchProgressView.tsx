'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, XCircle, Download, Clock, Music2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { batchApi } from '@/lib/api';

interface BatchJob {
  id: string;
  title: string;
  status: string;
  progress: number;
  outputUrl: string | null;
  errorMessage: string | null;
  batchIndex: number;
}

interface BatchData {
  id: string;
  status: string;
  totalTracks: number;
  jobs: BatchJob[];
}

interface BatchProgressViewProps {
  batchId: string;
  onComplete: () => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

const statusIcon = (status: string) => {
  switch (status) {
    case 'COMPLETED':
      return <CheckCircle2 className="h-4 w-4 text-green-600" />;
    case 'FAILED':
      return <XCircle className="h-4 w-4 text-red-500" />;
    case 'PENDING':
      return <Clock className="h-4 w-4 text-slate-400" />;
    default:
      return <Loader2 className="h-4 w-4 text-violet-600 animate-spin" />;
  }
};

const statusColor = (status: string) => {
  switch (status) {
    case 'COMPLETED': return 'bg-green-100 text-green-700';
    case 'FAILED': return 'bg-red-100 text-red-700';
    case 'PENDING': return 'bg-slate-100 text-slate-600';
    default: return 'bg-violet-100 text-violet-700';
  }
};

export default function BatchProgressView({ batchId, onComplete }: BatchProgressViewProps) {
  const [batch, setBatch] = useState<BatchData | null>(null);

  useEffect(() => {
    const poll = setInterval(async () => {
      try {
        const { data } = await batchApi.getStatus(batchId);
        setBatch(data);

        if (data.status === 'COMPLETED' || data.status === 'PARTIALLY_FAILED' || data.status === 'FAILED') {
          clearInterval(poll);
          onComplete();
        }
      } catch (err) {
        console.error('Batch poll error:', err);
      }
    }, 3000);

    // Initial fetch
    batchApi.getStatus(batchId).then(({ data }) => setBatch(data)).catch(console.error);

    return () => clearInterval(poll);
  }, [batchId, onComplete]);

  if (!batch) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 text-violet-600 animate-spin" />
        <span className="ml-2 text-sm text-slate-500">Loading batch status...</span>
      </div>
    );
  }

  const completedCount = batch.jobs.filter((j) => j.status === 'COMPLETED').length;
  const failedCount = batch.jobs.filter((j) => j.status === 'FAILED').length;
  const totalDone = completedCount + failedCount;
  const overallProgress = batch.totalTracks > 0 ? Math.round((totalDone / batch.totalTracks) * 100) : 0;
  const isDone = batch.status === 'COMPLETED' || batch.status === 'PARTIALLY_FAILED' || batch.status === 'FAILED';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      {/* Overall Progress */}
      <div className="space-y-3">
        <div className="flex justify-between items-end">
          <div>
            <p className="text-xs font-black text-violet-600 uppercase tracking-widest">
              {isDone ? (batch.status === 'COMPLETED' ? 'All Done!' : 'Batch Finished') : 'Processing Batch'}
            </p>
            <p className="text-2xl font-black text-slate-900 tracking-tighter">
              {completedCount} of {batch.totalTracks} tracks
            </p>
          </div>
          <p className="text-3xl font-black text-slate-900">{overallProgress}%</p>
        </div>

        <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200 p-0.5">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${overallProgress}%` }}
            className="h-full bg-gradient-to-r from-violet-600 via-fuchsia-500 to-violet-600 rounded-full"
            transition={{ type: 'spring', bounce: 0, duration: 1 }}
          />
        </div>

        {failedCount > 0 && (
          <p className="text-xs text-red-500 font-semibold">{failedCount} track{failedCount !== 1 ? 's' : ''} failed</p>
        )}
      </div>

      {/* Per-Track List */}
      <div className="max-h-[400px] overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
        {batch.jobs.map((job) => (
          <div key={job.id} className="flex items-center gap-3 px-4 py-3">
            {/* Status Icon */}
            {statusIcon(job.status)}

            {/* Track Info */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{job.title}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusColor(job.status)}`}>
                  {job.status}
                </span>
                {job.status !== 'PENDING' && job.status !== 'COMPLETED' && job.status !== 'FAILED' && (
                  <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden max-w-[100px]">
                    <div
                      className="h-full bg-violet-500 rounded-full transition-all"
                      style={{ width: `${job.progress}%` }}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Download */}
            {job.status === 'COMPLETED' && (
              <a
                href={`${API_URL}/jobs/download/${job.id}`}
                className="p-2 rounded-lg bg-slate-100 hover:bg-violet-100 transition-colors"
                title="Download"
              >
                <Download className="h-4 w-4 text-violet-600" />
              </a>
            )}
          </div>
        ))}
      </div>
    </motion.div>
  );
}
