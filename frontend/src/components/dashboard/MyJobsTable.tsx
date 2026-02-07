'use client';

import { useEffect, useState } from 'react';
import { Download, RefreshCw, ChevronDown, ChevronRight, ListMusic, Music2 } from 'lucide-react';
import { jobsApi, batchApi } from '@/lib/api';

interface Job {
  id: string;
  title: string;
  youtubeUrl: string;
  status: string;
  progress: number;
  outputUrl: string | null;
  createdAt: string;
  errorMessage: string | null;
  batchId: string | null;
  batchIndex: number | null;
}

interface Batch {
  id: string;
  title: string;
  sourceType: string;
  sourceUrl: string;
  status: string;
  totalTracks: number;
  createdAt: string;
  jobs: Pick<Job, 'id' | 'status' | 'progress' | 'title'>[];
}

const statusColors: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-700',
  DOWNLOADING: 'bg-blue-100 text-blue-700',
  PROCESSING: 'bg-violet-100 text-violet-700',
  UPLOADING: 'bg-indigo-100 text-indigo-700',
  COMPLETED: 'bg-emerald-100 text-emerald-700',
  FAILED: 'bg-red-100 text-red-700',
  PARTIALLY_FAILED: 'bg-orange-100 text-orange-700',
};

const sourceIcon = (sourceType: string) => {
  if (sourceType.includes('PLAYLIST')) return <ListMusic className="h-3.5 w-3.5" />;
  return <Music2 className="h-3.5 w-3.5" />;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export function MyJobsTable() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedBatches, setExpandedBatches] = useState<Set<string>>(new Set());

  const fetchData = async () => {
    setLoading(true);
    try {
      const [jobsRes, batchesRes] = await Promise.all([
        jobsApi.list(),
        batchApi.list().catch(() => ({ data: [] })),
      ]);

      // Filter out jobs that belong to batches (they'll show under batch grouping)
      const singleJobs = jobsRes.data.filter((j: Job) => !j.batchId);
      setJobs(singleJobs);
      setBatches(batchesRes.data);
    } catch (err) {
      console.error('Failed to fetch jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const toggleBatch = (batchId: string) => {
    setExpandedBatches((prev) => {
      const next = new Set(prev);
      if (next.has(batchId)) next.delete(batchId);
      else next.add(batchId);
      return next;
    });
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 animate-pulse">
        <div className="h-5 bg-slate-200 rounded w-28 mb-4" />
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-12 bg-slate-100 rounded mb-2" />
        ))}
      </div>
    );
  }

  const totalItems = jobs.length + batches.length;

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-slate-900">My Jobs</h3>
          <p className="text-sm text-slate-500">
            {jobs.length} single job{jobs.length !== 1 ? 's' : ''}
            {batches.length > 0 && `, ${batches.length} batch${batches.length !== 1 ? 'es' : ''}`}
          </p>
        </div>
        <button
          onClick={fetchData}
          className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
          title="Refresh"
        >
          <RefreshCw className="h-4 w-4 text-slate-500" />
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="text-left px-6 py-3 font-semibold">Title</th>
              <th className="text-left px-6 py-3 font-semibold">Status</th>
              <th className="text-center px-6 py-3 font-semibold">Progress</th>
              <th className="text-left px-6 py-3 font-semibold">Created</th>
              <th className="text-center px-6 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {/* Batches */}
            {batches.map((batch) => {
              const isExpanded = expandedBatches.has(batch.id);
              const completedJobs = batch.jobs.filter((j) => j.status === 'COMPLETED').length;
              const batchProgress = batch.totalTracks > 0 ? Math.round((completedJobs / batch.totalTracks) * 100) : 0;

              return (
                <tr key={batch.id} className="cursor-pointer" onClick={() => toggleBatch(batch.id)}>
                  <td colSpan={5} className="p-0">
                    {/* Batch Header Row */}
                    <div className="flex items-center px-6 py-3 hover:bg-slate-50 transition-colors">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        {isExpanded ? <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" /> : <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />}
                        <div className="flex items-center gap-1.5 text-slate-400">
                          {sourceIcon(batch.sourceType)}
                        </div>
                        <span className="font-medium text-slate-900 truncate">{batch.title || 'Batch'}</span>
                        <span className="text-xs text-slate-400 shrink-0">({batch.totalTracks} tracks)</span>
                      </div>
                      <div className="flex items-center gap-6">
                        <span className={`inline-flex text-xs font-semibold px-2.5 py-1 rounded-full ${statusColors[batch.status] || 'bg-slate-100 text-slate-600'}`}>
                          {batch.status}
                        </span>
                        <div className="flex items-center gap-2 w-24">
                          <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div className="h-full bg-violet-500 rounded-full transition-all" style={{ width: `${batchProgress}%` }} />
                          </div>
                          <span className="text-xs text-slate-500">{batchProgress}%</span>
                        </div>
                        <span className="text-slate-500 text-sm w-24">{new Date(batch.createdAt).toLocaleDateString()}</span>
                        <div className="w-20" />
                      </div>
                    </div>

                    {/* Expanded Child Jobs */}
                    {isExpanded && batch.jobs.map((job) => (
                      <div key={job.id} className="flex items-center px-6 py-2.5 pl-14 bg-slate-50/50 border-t border-slate-50">
                        <div className="flex-1 min-w-0">
                          <span className="text-sm text-slate-700 truncate block">{job.title}</span>
                        </div>
                        <div className="flex items-center gap-6">
                          <span className={`inline-flex text-xs font-semibold px-2.5 py-1 rounded-full ${statusColors[job.status] || 'bg-slate-100 text-slate-600'}`}>
                            {job.status}
                          </span>
                          <div className="flex items-center gap-2 w-24">
                            <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                              <div className="h-full bg-violet-500 rounded-full transition-all" style={{ width: `${job.progress}%` }} />
                            </div>
                            <span className="text-xs text-slate-500">{job.progress}%</span>
                          </div>
                          <span className="w-24" />
                          <div className="w-20 text-center">
                            {job.status === 'COMPLETED' && (
                              <a
                                href={`${API_URL}/jobs/download/${job.id}`}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-700"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Download className="h-3.5 w-3.5" />
                                Download
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </td>
                </tr>
              );
            })}

            {/* Single Jobs (not in batches) */}
            {jobs.map((job) => (
              <tr key={job.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-3 font-medium text-slate-900 max-w-[200px] truncate">{job.title}</td>
                <td className="px-6 py-3">
                  <span className={`inline-flex text-xs font-semibold px-2.5 py-1 rounded-full ${statusColors[job.status] || 'bg-slate-100 text-slate-600'}`}>
                    {job.status}
                  </span>
                </td>
                <td className="px-6 py-3">
                  <div className="flex items-center gap-2 justify-center">
                    <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-violet-500 rounded-full transition-all" style={{ width: `${job.progress}%` }} />
                    </div>
                    <span className="text-xs text-slate-500">{job.progress}%</span>
                  </div>
                </td>
                <td className="px-6 py-3 text-slate-500">{new Date(job.createdAt).toLocaleDateString()}</td>
                <td className="px-6 py-3 text-center">
                  {job.status === 'COMPLETED' && (
                    <a
                      href={`${API_URL}/jobs/download/${job.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-700"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </a>
                  )}
                  {job.status === 'FAILED' && (
                    <span className="text-xs text-red-500" title={job.errorMessage || ''}>Failed</span>
                  )}
                </td>
              </tr>
            ))}
            {totalItems === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                  No jobs yet. Create your first lofi video!
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
