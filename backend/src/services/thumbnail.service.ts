import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';

const execPromise = promisify(exec);

const ffmpegPath = path.join(
  process.cwd(),
  'ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe'
);

/**
 * Overlays text (original title + "Lofi Version") onto a user's thumbnail template image.
 * Uses FFmpeg drawtext filter.
 *
 * @param templateImagePath - Path to the user's base thumbnail template
 * @param title - The original video title
 * @param outputPath - Where to save the generated thumbnail
 */
export const generateThumbnail = async (
  templateImagePath: string,
  title: string,
  outputPath: string
): Promise<string> => {
  // Ensure the output directory exists
  const outDir = path.dirname(outputPath);
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  // Escape special characters for FFmpeg drawtext
  const escapedTitle = title
    .replace(/\\/g, '\\\\\\\\')
    .replace(/'/g, "'\\''")
    .replace(/:/g, '\\:')
    .replace(/%/g, '%%');

  const lofiLabel = 'Lofi Version';

  // Two-line text overlay: title on top, "Lofi Version" below it
  const drawTextFilter = [
    `drawtext=text='${escapedTitle}':fontsize=36:fontcolor=white:borderw=2:bordercolor=black:x=(w-text_w)/2:y=h-120`,
    `drawtext=text='${lofiLabel}':fontsize=28:fontcolor=#c084fc:borderw=2:bordercolor=black:x=(w-text_w)/2:y=h-70`,
  ].join(',');

  const cmd = `"${ffmpegPath}" -y -i "${templateImagePath}" -vf "${drawTextFilter}" "${outputPath}"`;

  try {
    await execPromise(cmd);
    console.log(`[THUMBNAIL] Generated: ${outputPath}`);
    return outputPath;
  } catch (error: any) {
    console.error('[THUMBNAIL ERROR]:', error.message);
    throw new Error(`Thumbnail generation failed: ${error.message}`);
  }
};
