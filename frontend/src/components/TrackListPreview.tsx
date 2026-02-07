'use client';

import { useState } from 'react';
import { CheckCircle2, Circle, Music2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { motion } from 'framer-motion';

interface Track {
  title: string;
  artist?: string;
  duration: number;
  thumbnail?: string | null;
  url?: string;
  searchQuery?: string;
}

interface TrackListPreviewProps {
  playlistTitle: string;
  tracks: Track[];
  maxTracks: number; // 50 for free, 200 for subscribed
  onContinue: (selectedTracks: Track[]) => void;
}

const formatDuration = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
};

export default function TrackListPreview({ playlistTitle, tracks, maxTracks, onContinue }: TrackListPreviewProps) {
  const capped = tracks.slice(0, maxTracks);
  const [selected, setSelected] = useState<Set<number>>(() => new Set(capped.map((_, i) => i)));

  const toggleTrack = (index: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === capped.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(capped.map((_, i) => i)));
    }
  };

  const handleContinue = () => {
    const selectedTracks = capped.filter((_, i) => selected.has(i));
    onContinue(selectedTracks);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h4 className="font-bold text-slate-900 text-sm">{playlistTitle}</h4>
          <p className="text-xs text-slate-500">{tracks.length} tracks found{tracks.length > maxTracks ? ` (showing first ${maxTracks})` : ''}</p>
        </div>
        <button
          onClick={toggleAll}
          className="text-xs font-semibold text-violet-600 hover:text-violet-700 px-3 py-1.5 rounded-lg hover:bg-violet-50 transition-colors"
        >
          {selected.size === capped.length ? 'Deselect All' : 'Select All'}
        </button>
      </div>

      {/* Track List */}
      <div className="max-h-[360px] overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
        {capped.map((track, i) => (
          <div
            key={i}
            onClick={() => toggleTrack(i)}
            className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors ${
              selected.has(i) ? 'bg-violet-50/50' : 'bg-white hover:bg-slate-50'
            }`}
          >
            {/* Checkbox */}
            {selected.has(i) ? (
              <CheckCircle2 className="h-5 w-5 text-violet-600 shrink-0" />
            ) : (
              <Circle className="h-5 w-5 text-slate-300 shrink-0" />
            )}

            {/* Thumbnail */}
            {track.thumbnail ? (
              <img src={track.thumbnail} alt="" className="h-10 w-10 rounded-lg object-cover shrink-0" />
            ) : (
              <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                <Music2 className="h-4 w-4 text-slate-400" />
              </div>
            )}

            {/* Info */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{track.title}</p>
              {track.artist && <p className="text-xs text-slate-500 truncate">{track.artist}</p>}
            </div>

            {/* Duration */}
            {track.duration > 0 && (
              <span className="text-xs text-slate-400 font-medium shrink-0">{formatDuration(track.duration)}</span>
            )}
          </div>
        ))}
      </div>

      {/* Continue Button */}
      <Button
        className="w-full h-12 shadow-lg shadow-violet-200 font-bold"
        onClick={handleContinue}
        disabled={selected.size === 0}
      >
        Continue with {selected.size} track{selected.size !== 1 ? 's' : ''}
      </Button>
    </motion.div>
  );
}
