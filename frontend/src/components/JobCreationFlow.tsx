'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Link2, Image as ImageIcon, Music2, CheckCircle2,
  Loader2, UploadCloud, Lock, X, Clock, Sparkles,
  ArrowRight, Download, RefreshCw, AlertTriangle,
  Play, ListMusic
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { useToastStore } from '@/lib/toastStore';
import { batchApi, jobsApi } from '@/lib/api';
import { detectUrlType, isValidSourceUrl, getSourceLabel, isPlaylist, UrlType } from '@/lib/urlDetect';
import TrackListPreview from './TrackListPreview';
import BatchProgressView from './BatchProgressView';
import axios from 'axios';

interface ResolvedTrack {
  title: string;
  artist?: string;
  duration: number;
  thumbnail?: string | null;
  url?: string;
  searchQuery?: string;
}

export default function JobCreationFlow() {
  const [step, setStep] = useState(1);
  const [sourceUrl, setSourceUrl] = useState('');
  const [urlType, setUrlType] = useState<UrlType>('UNKNOWN');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [autoUpload, setAutoUpload] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isFetchingMetadata, setIsFetchingMetadata] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [batchId, setBatchId] = useState<string | null>(null);
  const [previewAudio, setPreviewAudio] = useState<HTMLAudioElement | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);

  // Playlist/batch state
  const [resolvedTracks, setResolvedTracks] = useState<ResolvedTrack[]>([]);
  const [selectedTracks, setSelectedTracks] = useState<ResolvedTrack[]>([]);
  const [playlistTitle, setPlaylistTitle] = useState('');
  const [isBatchMode, setIsBatchMode] = useState(false);

  const { addToast } = useToastStore();

  // Progress & Generation states
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [estimatedSeconds, setEstimatedSeconds] = useState(45);
  const [isCompleted, setIsCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Update URL type as user types
  useEffect(() => {
    setUrlType(detectUrlType(sourceUrl));
  }, [sourceUrl]);

  // Step numbering for display: when in playlist mode, we show a track selection step
  // Steps: 1=URL, 1.5=Track Select (playlist only), 2=Details, 3=Image, 4=Generate
  // Internally we use: 1, 1.5, 2, 3, 4 (1.5 only for playlists)
  const getImageStep = () => isBatchMode ? 3 : 3;
  const getGenerateStep = () => isBatchMode ? 4 : 4;

  // Poll for single job status
  useEffect(() => {
    let pollInterval: NodeJS.Timeout;

    if (isGenerating && jobId && !batchId && !isCompleted && !error) {
      pollInterval = setInterval(async () => {
        try {
          const { data: job } = await jobsApi.getStatus(jobId);
          setProgress(job.progress);

          if (job.status === 'COMPLETED') {
            setIsCompleted(true);
            addToast("Lofi video successfully rendered!", "success");
            clearInterval(pollInterval);
          } else if (job.status === 'FAILED') {
            setError(job.errorMessage || "Processing failed");
            setIsGenerating(false);
            addToast("Processing failed", "error");
            clearInterval(pollInterval);
          }
        } catch (err) {
          console.error("Polling error:", err);
        }
      }, 2000);
    }

    return () => clearInterval(pollInterval);
  }, [isGenerating, jobId, batchId, isCompleted, error, addToast]);

  // Handle estimated time countdown
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isGenerating && !isCompleted && !batchId && estimatedSeconds > 0) {
      timer = setInterval(() => {
        setEstimatedSeconds((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isGenerating, isCompleted, batchId, estimatedSeconds]);

  const handleFetchMetadata = async () => {
    setIsFetchingMetadata(true);
    setError(null);
    try {
      const detectedType = detectUrlType(sourceUrl);

      if (detectedType === 'YOUTUBE_SINGLE') {
        // Use existing single video metadata endpoint
        const [response] = await Promise.all([
          jobsApi.getMetadata(sourceUrl),
          new Promise(resolve => setTimeout(resolve, 600))
        ]);
        const metadata = response.data;
        setTitle(metadata.title);
        setDescription(metadata.description?.substring(0, 200) + "...");
        setIsBatchMode(false);
        setStep(2);
        addToast("Metadata fetched", "success");
      } else {
        // Use batch resolve-url for playlists and Spotify
        const [response] = await Promise.all([
          batchApi.resolveUrl(sourceUrl),
          new Promise(resolve => setTimeout(resolve, 600))
        ]);
        const data = response.data;

        if (data.type === 'SPOTIFY_TRACK') {
          // Single Spotify track → still use batch mode with 1 track
          setResolvedTracks(data.tracks);
          setSelectedTracks(data.tracks);
          setTitle(data.tracks[0]?.title || '');
          setDescription(data.tracks[0]?.artist ? `${data.tracks[0].artist} - ${data.tracks[0].title}` : '');
          setIsBatchMode(true);
          setStep(2); // Skip track selection for single track
          addToast("Spotify track resolved", "success");
        } else {
          // Playlist (YouTube or Spotify)
          setResolvedTracks(data.tracks);
          setPlaylistTitle(data.playlistTitle || 'Playlist');
          setIsBatchMode(true);
          setStep(1.5); // Show track selection
          addToast(`Found ${data.tracks.length} tracks`, "success");
        }
      }
    } catch (err: any) {
      const msg = err.response?.data?.error || "Could not fetch metadata. Check your URL and make sure the backend is running.";
      setError(msg);
      addToast(msg, "error");
    } finally {
      setIsFetchingMetadata(false);
    }
  };

  const handleTracksContinue = (tracks: ResolvedTrack[]) => {
    setSelectedTracks(tracks);
    if (tracks.length === 1) {
      setTitle(tracks[0].title);
      setDescription(tracks[0].artist ? `${tracks[0].artist} - ${tracks[0].title}` : '');
    } else {
      setTitle(playlistTitle);
      setDescription(`${tracks.length} tracks from ${playlistTitle}`);
    }
    setStep(2);
  };

  const handlePlayPreview = async () => {
    if (previewAudio) {
      if (isPreviewPlaying) {
        previewAudio.pause();
        setIsPreviewPlaying(false);
      } else {
        previewAudio.play();
        setIsPreviewPlaying(true);
      }
      return;
    }

    // Preview only works for YouTube single URLs
    if (urlType !== 'YOUTUBE_SINGLE') return;

    setIsPreviewLoading(true);
    try {
      const response = await axios.get(`http://localhost:4000/api/jobs/preview?url=${encodeURIComponent(sourceUrl)}`, {
        responseType: 'blob'
      });
      const url = URL.createObjectURL(response.data);
      const audio = new Audio(url);
      audio.onended = () => setIsPreviewPlaying(false);
      setPreviewAudio(audio);
      audio.play();
      setIsPreviewPlaying(true);
      addToast("Playing 15s preview", "info");
    } catch (err) {
      addToast("Failed to load preview", "error");
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const nextStep = () => setStep(s => s + 1);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'image/*': [] },
    maxFiles: 1,
    onDrop: (acceptedFiles) => {
      const file = acceptedFiles[0];
      setImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
        addToast("Background image uploaded", "success");
      };
      reader.readAsDataURL(file);
    },
  });

  const handleGenerate = async () => {
    if (!image) return;

    setIsGenerating(true);
    setIsCompleted(false);
    setProgress(0);
    setEstimatedSeconds(60);
    setError(null);

    try {
      if (isBatchMode) {
        // Batch mode: create batch with selected tracks
        const formData = new FormData();
        formData.append('sourceUrl', sourceUrl);
        formData.append('sourceType', urlType === 'YOUTUBE_PLAYLIST' ? 'YOUTUBE_PLAYLIST' : urlType === 'SPOTIFY_TRACK' ? 'SPOTIFY_TRACK' : 'SPOTIFY_PLAYLIST');
        formData.append('tracks', JSON.stringify(selectedTracks));
        formData.append('image', image);
        formData.append('autoUpload', autoUpload.toString());

        addToast(`Starting batch processing for ${selectedTracks.length} track(s)`, "info");
        const { data } = await batchApi.create(formData);
        setBatchId(data.batch.id);
      } else {
        // Single YouTube video: use existing job API
        const formData = new FormData();
        formData.append('youtubeUrl', sourceUrl);
        formData.append('title', title);
        formData.append('description', description);
        formData.append('image', image);
        formData.append('autoUpload', autoUpload.toString());

        addToast("Starting lofi rendering engine", "info");
        const { data } = await jobsApi.create(formData);
        setJobId(data.id);
      }
    } catch (err: any) {
      const msg = err.response?.data?.error || "Failed to start processing.";
      setError(msg);
      setIsGenerating(false);
      addToast(msg, "error");
    }
  };

  const handleBatchComplete = useCallback(() => {
    setIsCompleted(true);
    addToast("Batch processing complete!", "success");
  }, [addToast]);

  const handleDownload = async () => {
    if (!jobId) return;
    try {
      window.open(`http://localhost:4000/api/jobs/download/${jobId}`, '_blank');
      addToast("Download started", "success");
    } catch (err) {
      addToast("Download failed", "error");
    }
  };

  const resetAll = () => {
    setStep(1);
    setSourceUrl('');
    setUrlType('UNKNOWN');
    setTitle('');
    setDescription('');
    setImage(null);
    setImagePreview(null);
    setIsGenerating(false);
    setIsCompleted(false);
    setProgress(0);
    setJobId(null);
    setBatchId(null);
    setResolvedTracks([]);
    setSelectedTracks([]);
    setPlaylistTitle('');
    setIsBatchMode(false);
    setError(null);
    setPreviewAudio(null);
    setIsPreviewPlaying(false);
    addToast("Workspace cleared", "info");
  };

  const resetImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setImage(null);
    setImagePreview(null);
  };

  // URL type badge colors
  const typeBadge = () => {
    if (urlType === 'UNKNOWN') return null;
    const colors: Record<string, string> = {
      YOUTUBE_SINGLE: 'bg-red-100 text-red-700',
      YOUTUBE_PLAYLIST: 'bg-red-100 text-red-700',
      SPOTIFY_TRACK: 'bg-green-100 text-green-700',
      SPOTIFY_PLAYLIST: 'bg-green-100 text-green-700',
    };
    return (
      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${colors[urlType]}`}>
        {isPlaylist(urlType) && <ListMusic className="h-3 w-3" />}
        {getSourceLabel(urlType)}
      </span>
    );
  };

  return (
    <div className="max-w-2xl mx-auto py-8 md:py-12 px-4 space-y-6 md:space-y-8">
      {/* Error Message */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-50 border border-red-200 p-4 rounded-2xl flex items-start gap-3"
        >
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-bold text-red-800">System Error</p>
            <p className="text-xs text-red-600 mt-1">{error}</p>
          </div>
          <button onClick={() => setError(null)}>
            <X className="h-4 w-4 text-red-400" />
          </button>
        </motion.div>
      )}

      {/* Step 1: Source URL */}
      <motion.div
        layout
        className={cn("step-card relative overflow-hidden", step === 1 && "step-card-active")}
      >
        <div className="flex items-center gap-4 mb-6">
          <div className={cn("p-3 rounded-xl transition-colors duration-300", step >= 1 ? "bg-violet-100 text-violet-600" : "bg-slate-100 text-slate-400")}>
            <Link2 className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-lg">Step 1: Video Source</h3>
            <p className="text-slate-500 text-sm">Paste a YouTube or Spotify link</p>
          </div>
          {step === 1 && typeBadge()}
        </div>

        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div
              key="step1-active"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="relative">
                <input
                  type="text"
                  placeholder="YouTube or Spotify URL (video, playlist, or track)"
                  className="w-full px-4 py-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-violet-500 outline-none transition-all pr-12 text-sm sm:text-base"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                />
                {isValidSourceUrl(sourceUrl) && (
                  <CheckCircle2 className="absolute right-4 top-1/2 -translate-y-1/2 text-green-500 h-5 w-5" />
                )}
              </div>
              <Button
                className="w-full h-12 text-base shadow-lg shadow-violet-200"
                onClick={handleFetchMetadata}
                disabled={!isValidSourceUrl(sourceUrl) || isFetchingMetadata}
                loading={isFetchingMetadata}
              >
                {isFetchingMetadata ? 'Resolving...' : 'Fetch & Resolve'}
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="step1-completed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col gap-3"
            >
              <div className="flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="text-sm font-medium truncate text-slate-600">{sourceUrl}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {typeBadge()}
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                </div>
              </div>
              {urlType === 'YOUTUBE_SINGLE' && (
                <Button
                  variant="ghost"
                  className="flex items-center gap-2 text-violet-600 hover:bg-violet-50 w-full justify-center rounded-xl"
                  onClick={handlePlayPreview}
                  disabled={isPreviewLoading}
                >
                  {isPreviewLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : isPreviewPlaying ? <X className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {isPreviewLoading ? 'Generating Preview...' : isPreviewPlaying ? 'Stop Preview' : 'Play 15s Audio Preview'}
                </Button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Step 1.5: Track Selection (playlists only) */}
      {isBatchMode && resolvedTracks.length > 1 && (
        <motion.div
          layout
          className={cn(
            "step-card relative transition-all duration-300",
            step === 1.5 && "step-card-active",
            step < 1.5 && "opacity-60 grayscale-[0.5]"
          )}
        >
          {step < 1.5 && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/40 backdrop-blur-[1px] rounded-2xl">
              <div className="bg-white px-4 py-2 rounded-full shadow-sm border border-slate-100 flex items-center gap-2">
                <Lock className="h-4 w-4 text-slate-400" />
                <span className="text-xs font-medium text-slate-500 font-bold uppercase tracking-tight">Locked</span>
              </div>
            </div>
          )}

          <div className="flex items-center gap-4 mb-6">
            <div className={cn("p-3 rounded-xl transition-colors duration-300", step >= 1.5 ? "bg-violet-100 text-violet-600" : "bg-slate-100 text-slate-400")}>
              <ListMusic className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">Select Tracks</h3>
              <p className="text-slate-500 text-sm">Choose which tracks to convert</p>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {step === 1.5 ? (
              <TrackListPreview
                playlistTitle={playlistTitle}
                tracks={resolvedTracks}
                maxTracks={50}
                onContinue={handleTracksContinue}
              />
            ) : step > 1.5 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-slate-50 p-4 rounded-xl border border-slate-100"
              >
                <p className="text-sm font-black text-slate-900">{selectedTracks.length} tracks selected</p>
                <p className="text-xs text-slate-500 font-medium">from {playlistTitle}</p>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Step 2: Details */}
      <motion.div
        layout
        className={cn(
          "step-card relative transition-all duration-300",
          step === 2 && "step-card-active",
          step < 2 && "opacity-60 grayscale-[0.5]"
        )}
      >
        {step < 2 && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/40 backdrop-blur-[1px] rounded-2xl">
            <div className="bg-white px-4 py-2 rounded-full shadow-sm border border-slate-100 flex items-center gap-2">
              <Lock className="h-4 w-4 text-slate-400" />
              <span className="text-xs font-medium text-slate-500 font-bold uppercase tracking-tight">Locked</span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-4 mb-6">
          <div className={cn("p-3 rounded-xl transition-colors duration-300", step >= 2 ? "bg-violet-100 text-violet-600" : "bg-slate-100 text-slate-400")}>
            <Music2 className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-semibold text-lg">Step 2: Video Details</h3>
            <p className="text-slate-500 text-sm">Customize your output video info</p>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {step === 2 ? (
            <motion.div
              key="step2-active"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-400">Title</label>
                <input
                  type="text"
                  placeholder="My Lofi Masterpiece"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-violet-500 outline-none font-bold text-slate-700"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-slate-400">Description</label>
                                <textarea
                                  placeholder="Tell the world about your chill vibes..."
                                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-violet-500 outline-none min-h-[120px] resize-none text-sm leading-relaxed"
                                  value={description}
                                  onChange={(e) => setDescription(e.target.value)}
                                />
                              </div>
                
                              <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => setAutoUpload(!autoUpload)}>
                                <div className={cn("h-6 w-10 rounded-full p-1 transition-colors duration-200", autoUpload ? "bg-violet-600" : "bg-slate-300")}>
                                  <div className={cn("h-4 w-4 bg-white rounded-full shadow-sm transition-transform duration-200", autoUpload ? "translate-x-4" : "translate-x-0")} />
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-slate-700 select-none">Auto-upload to YouTube</p>
                                  <p className="text-xs text-slate-500 select-none">Post directly to your channel when done</p>
                                </div>
                              </div>
                
                              <Button className="w-full h-12 shadow-lg shadow-violet-200 font-bold" onClick={nextStep}>
                                Save & Continue <ArrowRight className="ml-2 h-4 w-4" />
                              </Button>
                            </motion.div>
                          ) : step > 2 ? (
                            <motion.div 
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-1"
                            >
                              <div className="flex justify-between items-start">
                                <div>
                                  <p className="text-sm font-black text-slate-900">{title || 'Untitled Lofi Video'}</p>
                                  <p className="text-xs text-slate-500 line-clamp-1 font-medium italic">{description || 'No description provided'}</p>
                                </div>
                                {autoUpload && (
                                   <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold uppercase tracking-tight">Auto-Upload</span>
                                )}
                              </div>
                            </motion.div>
                          ) : null}
                        </AnimatePresence>
                      </motion.div>
      {/* Step 3: Image Upload */}
      <motion.div
        layout
        className={cn(
          "step-card relative transition-all duration-300",
          step === 3 && "step-card-active",
          step < 3 && "opacity-60 grayscale-[0.5]"
        )}
      >
        {step < 3 && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/40 backdrop-blur-[1px] rounded-2xl">
            <div className="bg-white px-4 py-2 rounded-full shadow-sm border border-slate-100 flex items-center gap-2">
              <Lock className="h-4 w-4 text-slate-400" />
              <span className="text-xs font-medium text-slate-500 font-bold uppercase tracking-tight">Locked</span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-4 mb-6">
          <div className={cn("p-3 rounded-xl transition-colors duration-300", step >= 3 ? "bg-violet-100 text-violet-600" : "bg-slate-100 text-slate-400")}>
            <ImageIcon className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-semibold text-lg">Step 3: Background Image</h3>
            <p className="text-slate-500 text-sm">Upload a static visual for your video{isBatchMode && selectedTracks.length > 1 ? ' (shared across all tracks)' : ''}</p>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {step === 3 ? (
            <motion.div
              key="step3-active"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div {...getRootProps()} className={cn(
                "relative border-2 border-dashed rounded-3xl transition-all duration-300 min-h-[220px] flex flex-col items-center justify-center p-6 text-center cursor-pointer overflow-hidden",
                isDragActive ? "border-violet-500 bg-violet-50 shadow-inner" : "border-slate-200 hover:border-violet-400 hover:bg-slate-50/50 shadow-sm"
              )}>
                <input {...getInputProps()} />

                {imagePreview ? (
                  <div className="absolute inset-0 group">
                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                      <div className="bg-white p-3 rounded-full shadow-2xl scale-75 group-hover:scale-100 transition-transform duration-300" onClick={resetImage}>
                        <X className="h-6 w-6 text-red-500" />
                      </div>
                    </div>
                    <div className="absolute bottom-4 left-4 right-4 animate-in fade-in slide-in-from-bottom-2">
                       <div className="bg-white/95 backdrop-blur px-3 py-2 rounded-xl text-xs font-black text-violet-600 inline-block shadow-lg border border-white">
                          {image?.name}
                       </div>
                    </div>
                  </div>
                ) : (
                  <motion.div
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    className="flex flex-col items-center"
                  >
                    <div className="bg-violet-50 p-5 rounded-3xl mb-4 shadow-sm">
                      <UploadCloud className="h-10 w-10 text-violet-500" />
                    </div>
                    <p className="text-slate-900 font-black mb-1 text-base tracking-tight">Drop your visual here</p>
                    <p className="text-slate-400 text-[10px] uppercase font-bold tracking-widest">PNG, JPG or WebP (Max. 10MB)</p>
                  </motion.div>
                )}
              </div>
              <Button className="w-full h-12 shadow-lg shadow-violet-200 font-bold" onClick={nextStep} disabled={!image}>
                Looks Good, Final Step <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </motion.div>
          ) : step > 3 && imagePreview ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-4 bg-slate-50 p-3 rounded-2xl border border-slate-100"
            >
              <img src={imagePreview} className="h-14 w-14 rounded-xl object-cover border-2 border-white shadow-md" alt="Preview" />
              <div className="flex-1 min-w-0">
                 <p className="text-sm font-black text-slate-900 truncate">{image?.name}</p>
                 <p className="text-xs text-slate-500 font-bold uppercase tracking-tight">Ready for rendering</p>
              </div>
              <div className="bg-green-100 p-1.5 rounded-full">
                <CheckCircle2 className="text-green-600 h-5 w-5" />
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.div>

      {/* Step 4: Generate */}
      <motion.div
        layout
        className={cn(
          "step-card relative transition-all duration-300",
          step === 4 && "step-card-active shadow-[0_30px_60px_-15px_rgba(124,58,237,0.15)]",
          step < 4 && "opacity-60 grayscale-[0.5]"
        )}
      >
        {step < 4 && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/40 backdrop-blur-[1px] rounded-2xl">
            <div className="bg-white px-4 py-2 rounded-full shadow-sm border border-slate-100 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-400" />
              <span className="text-xs font-medium text-slate-500 font-bold uppercase tracking-tight">The Magic Step</span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-4 mb-6">
          <div className={cn("p-3 rounded-xl transition-colors duration-300", step >= 4 ? "bg-violet-100 text-violet-600" : "bg-slate-100 text-slate-400")}>
            {isCompleted ? <Sparkles className="h-6 w-6 text-yellow-500 animate-pulse" /> : <Loader2 className={cn("h-6 w-6", isGenerating && "animate-spin")} />}
          </div>
          <div>
            <h3 className="font-semibold text-lg">Final Step: Generate Lofi</h3>
            <p className="text-slate-500 text-sm">
              {isBatchMode && selectedTracks.length > 1
                ? `Process ${selectedTracks.length} tracks into separate lofi videos`
                : 'Start the conversion process'
              }
            </p>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {step === 4 && (
            <motion.div
              key="step4-content"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6"
            >
              {!isGenerating ? (
                <>
                  <div className="bg-gradient-to-br from-violet-50 to-white p-6 rounded-3xl border border-violet-100 shadow-inner">
                    <h4 className="font-black text-violet-900 mb-4 flex items-center gap-2 uppercase tracking-tight text-sm">
                      <div className="bg-violet-200 p-1.5 rounded-lg">
                        <Music2 className="h-4 w-4 text-violet-600" />
                      </div>
                      Processing Summary
                    </h4>
                    <ul className="text-xs font-bold text-slate-600 space-y-3">
                      {isBatchMode && selectedTracks.length > 1 && (
                        <li className="flex items-center gap-3">
                           <div className="h-2 w-2 rounded-full bg-violet-500" />
                           Batch: {selectedTracks.length} separate lofi videos
                        </li>
                      )}
                      <li className="flex items-center gap-3">
                         <div className="h-2 w-2 rounded-full bg-violet-500" />
                         Audio: {urlType.includes('SPOTIFY') ? 'Spotify → YouTube Search → ' : 'YouTube'} Extract + Slowed & Reverb
                      </li>
                      <li className="flex items-center gap-3">
                         <div className="h-2 w-2 rounded-full bg-violet-500" />
                         Video: Full HD Static Visual Rendering
                      </li>
                      <li className="flex items-center gap-3">
                         <div className="h-2 w-2 rounded-full bg-violet-500" />
                         Effects: Vinyl Pop + Low-pass warmth
                      </li>
                    </ul>
                  </div>
                  <Button
                    className="w-full h-14 text-lg font-black tracking-widest uppercase shadow-2xl shadow-violet-200 relative overflow-hidden group"
                    size="lg"
                    onClick={handleGenerate}
                  >
                    <span className="relative z-10">
                      {isBatchMode && selectedTracks.length > 1
                        ? `Generate ${selectedTracks.length} Lofi Videos`
                        : 'Generate Lofi Masterpiece'
                      }
                    </span>
                    <div className="absolute inset-0 bg-gradient-to-r from-violet-600 to-fuchsia-600 group-hover:scale-105 transition-transform duration-500" />
                  </Button>
                </>
              ) : batchId ? (
                /* Batch Progress View */
                <>
                  <BatchProgressView batchId={batchId} onComplete={handleBatchComplete} />
                  {isCompleted && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="pt-4"
                    >
                      <Button
                        variant="ghost"
                        className="w-full h-12 rounded-2xl font-black text-violet-600 hover:bg-violet-50 uppercase tracking-widest text-xs"
                        onClick={resetAll}
                      >
                        <RefreshCw className="mr-2 h-4 w-4" /> Create Another
                      </Button>
                    </motion.div>
                  )}
                </>
              ) : isCompleted ? (
                <motion.div
                  initial={{ opacity: 0, zoom: 0.9 }}
                  animate={{ opacity: 1, zoom: 1 }}
                  className="space-y-6 text-center py-4"
                >
                  <div className="relative inline-block">
                    <div className="bg-green-100 h-24 w-24 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-white shadow-2xl shadow-green-200/50">
                      <CheckCircle2 className="h-12 w-12 text-green-600" />
                    </div>
                  </div>
                  <div>
                    <h4 className="text-3xl font-black text-slate-900 mb-2 italic">CHILL VIBES SECURED!</h4>
                    <p className="text-slate-500 text-sm font-medium">Your lofi masterpiece is ready for the world.</p>
                  </div>

                  <div className="flex flex-col gap-3 pt-6">
                    <Button
                      className="w-full h-16 bg-slate-900 hover:bg-black text-white text-xl font-black rounded-[1.5rem] shadow-xl group"
                      onClick={handleDownload}
                    >
                      <Download className="mr-3 h-6 w-6 group-hover:translate-y-1 transition-transform" /> Download MP4
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full h-12 rounded-2xl font-black text-violet-600 hover:bg-violet-50 uppercase tracking-widest text-xs"
                      onClick={resetAll}
                    >
                      <RefreshCw className="mr-2 h-4 w-4" /> Create Another
                    </Button>
                  </div>
                </motion.div>
              ) : (
                <div className="space-y-6">
                  <div className="space-y-5">
                    <div className="flex justify-between items-end">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <p className="text-xs font-black text-violet-600 uppercase tracking-widest animate-pulse">Processing Video</p>
                          <Sparkles className="h-3 w-3 text-violet-400" />
                        </div>
                        <p className="text-4xl font-black text-slate-900 tracking-tighter">{Math.floor(progress)}%</p>
                      </div>
                      <div className="text-right pb-1">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1 justify-end mb-1">
                          <Clock className="h-3 w-3" /> Time Remaining
                        </p>
                        <p className="text-base font-black text-slate-800 italic">~{estimatedSeconds}s</p>
                      </div>
                    </div>

                    {/* Progress Bar Container */}
                    <div className="h-5 w-full bg-slate-100 rounded-full overflow-hidden border-2 border-slate-100 p-1 shadow-inner relative">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        className="h-full bg-gradient-to-r from-violet-600 via-fuchsia-500 to-violet-600 rounded-full shadow-[0_0_20px_rgba(139,92,246,0.6)]"
                        transition={{ type: "spring", bounce: 0, duration: 1 }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-5 bg-violet-50/50 rounded-2xl border border-violet-100/50 backdrop-blur-sm">
                    <div className="bg-white p-2 rounded-xl shadow-sm">
                      <Loader2 className="h-5 w-5 text-violet-600 animate-spin" />
                    </div>
                    <p className="text-xs text-slate-600 font-bold leading-relaxed">
                      Applying high-fidelity lofi warmth and crackle. <br/>
                      <span className="text-violet-600">Please keep this tab focused.</span>
                    </p>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
