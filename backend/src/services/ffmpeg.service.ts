import ffmpeg from 'fluent-ffmpeg';
import path from 'path';

// Set local paths for ffmpeg and ffprobe
const ffmpegPath = path.join(process.cwd(), 'ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe');
const ffprobePath = path.join(process.cwd(), 'ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe');

ffmpeg.setFfmpegPath(ffmpegPath);
ffmpeg.setFfprobePath(ffprobePath);

/**
 * Parse ffmpeg timemark (HH:MM:SS.ms) into seconds.
 */
const parseTimemark = (timemark: string): number => {
  const parts = timemark.split(':');
  if (parts.length === 3) {
    return parseFloat(parts[0]) * 3600 + parseFloat(parts[1]) * 60 + parseFloat(parts[2]);
  }
  return 0;
};

/**
 * Get audio duration in seconds using ffprobe.
 */
const getAudioDuration = (audioPath: string): Promise<number> => {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(audioPath, (err, metadata) => {
      if (err) return reject(err);
      resolve(metadata.format.duration || 0);
    });
  });
};

export const processLofi = async (
  inputPath: string,
  imagePath: string,
  outputPath: string,
  onProgress: (progress: number) => void
): Promise<void> => {
  console.log(`[FFMPEG] Input Audio: ${inputPath}`);
  console.log(`[FFMPEG] Input Image: ${imagePath}`);
  console.log(`[FFMPEG] Output Path: ${outputPath}`);

  // Get audio duration first so we can calculate real progress
  let audioDuration = 0;
  try {
    audioDuration = await getAudioDuration(inputPath);
    console.log(`[FFMPEG] Audio duration: ${audioDuration}s`);
  } catch (err) {
    console.warn('[FFMPEG] Could not probe audio duration, progress will be estimated');
  }

  return new Promise((resolve, reject) => {
    ffmpeg()
      .input(imagePath)
      .loop()
      .input(inputPath)
      .videoFilters([
        // Ensure dimensions are divisible by 2 (Required for H.264)
        'scale=trunc(iw/2)*2:trunc(ih/2)*2'
      ])
      .audioFilters([
        'lowpass=f=3000',
        'aecho=0.8:0.88:60:0.4',
        'atempo=0.9',
        'asetrate=44100*0.9',
        'aresample=44100'
      ])
      .videoCodec('libx264')
      .audioCodec('aac')
      .outputOptions([
        '-tune stillimage',
        '-pix_fmt yuv420p',
        '-shortest',
        '-preset ultrafast' // Faster processing for the demo
      ])
      .on('start', (cmd) => {
        console.log('[FFMPEG] Command started');
      })
      .on('progress', (progress) => {
        let pct = 0;

        if (audioDuration > 0 && progress.timemark) {
          // Calculate progress from timemark vs audio duration
          // Audio is slowed by atempo=0.9, so output is ~11% longer
          const outputDuration = audioDuration / 0.9;
          const currentTime = parseTimemark(progress.timemark);
          pct = Math.min(99, Math.round((currentTime / outputDuration) * 100));
        } else if (progress.percent && progress.percent > 0 && progress.percent <= 100) {
          // Fallback: only use percent if it's sane
          pct = Math.round(progress.percent);
        }

        if (pct > 0) {
          console.log(`[FFMPEG] Progress: ${pct}%`);
          onProgress(pct);
        }
      })
      .on('end', () => {
        console.log('[FFMPEG] Finished successfully');
        resolve();
      })
      .on('error', (err, stdout, stderr) => {
        console.error('[FFMPEG] ERROR:', err.message);
        console.error('[FFMPEG] STDERR:', stderr);
        reject(err);
      })
      .save(outputPath);
  });
};
