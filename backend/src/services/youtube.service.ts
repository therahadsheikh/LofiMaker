import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';
import { google } from 'googleapis';

const execPromise = promisify(exec);

export interface VideoMetadata {
  title: string;
  description: string;
  duration: number;
  thumbnail: string;
}

export interface PlaylistTrack {
  title: string;
  url: string;
  duration: number;
  thumbnail: string;
}

export interface PlaylistMetadata {
  playlistTitle: string;
  tracks: PlaylistTrack[];
}

export const isPlaylistUrl = (url: string): boolean => {
  return /[?&]list=/.test(url);
};

export const getPlaylistMetadata = async (url: string): Promise<PlaylistMetadata> => {
  try {
    const ytDlpPath = path.join(process.cwd(), 'yt-dlp.exe');
    // Use --flat-playlist to get entries without downloading
    const { stdout } = await execPromise(
      `"${ytDlpPath}" --flat-playlist --dump-json "${url}"`,
      { maxBuffer: 50 * 1024 * 1024 } // 50MB buffer for large playlists
    );

    const lines = stdout.trim().split('\n');
    let playlistTitle = '';
    const tracks: PlaylistTrack[] = [];

    for (const line of lines) {
      try {
        const entry = JSON.parse(line);
        if (!playlistTitle && entry.playlist_title) {
          playlistTitle = entry.playlist_title;
        }
        tracks.push({
          title: entry.title || 'Unknown',
          url: entry.url ? `https://www.youtube.com/watch?v=${entry.id || entry.url}` : '',
          duration: entry.duration || 0,
          thumbnail: entry.thumbnails?.[0]?.url || entry.thumbnail || '',
        });
      } catch {
        // Skip unparseable lines
      }
    }

    return { playlistTitle: playlistTitle || 'YouTube Playlist', tracks };
  } catch (error: any) {
    console.error('Error fetching playlist metadata:', error);
    throw new Error(error.message || 'Could not fetch YouTube playlist metadata');
  }
};

export const getMetadata = async (url: string, channelName?: string): Promise<VideoMetadata> => {
  try {
    // Using local yt-dlp.exe
    const ytDlpPath = path.join(process.cwd(), 'yt-dlp.exe');
    const { stdout } = await execPromise(`"${ytDlpPath}" --no-playlist --skip-download --print "%(title)s|%(description)s|%(duration)s|%(thumbnail)s|%(filesize,filesize_approx)s" "${url}"`);
    const parts = stdout.trim().split('|');
    
    let title = parts[0] || 'Unknown Title';
    const description = parts[1] || '';
    const durationStr = parts[2] || '0';
    const thumbnail = parts[3] || '';
    const filesizeStr = parts[4] || '0';

    // Append Lofi Version suffix
    const suffix = channelName ? ` + Lofi Version by ${channelName}` : ' + Lofi Version';
    if (!title.includes('Lofi Version')) {
      title = `${title}${suffix}`;
    }

    const duration = durationStr === 'NA' ? 0 : parseInt(durationStr);
    const filesize = filesizeStr === 'NA' ? 0 : parseInt(filesizeStr);
    
    const sizeInMB = filesize / (1024 * 1024);
    if (sizeInMB > 200) {
      throw new Error('Video too large (max 200MB)');
    }

    return {
      title,
      description,
      duration,
      thumbnail,
    };
  } catch (error: any) {
    console.error('Error fetching metadata:', error);
    throw new Error(error.message || 'Could not fetch YouTube metadata');
  }
};

export const downloadAudio = async (url: string, outputPath: string): Promise<string> => {
  try {
    const ytDlpPath = path.join(process.cwd(), 'yt-dlp.exe');
    const ffmpegBinPath = path.join(process.cwd(), 'ffmpeg-master-latest-win64-gpl/bin');
    
    console.log(`[EXEC] Running yt-dlp with ffmpeg from: ${ffmpegBinPath}`);
    // Download best audio and convert to mp3, skipping playlists
    // --ffmpeg-location is critical if ffmpeg is not in system PATH
    const { stdout, stderr } = await execPromise(`"${ytDlpPath}" --no-playlist --ffmpeg-location "${ffmpegBinPath}" -x --audio-format mp3 -o "${outputPath}" "${url}"`);
    if (stderr) console.warn('[yt-dlp WARNING]:', stderr);
    return outputPath + '.mp3'; // yt-dlp appends extension
  } catch (error: any) {
    console.error('[yt-dlp ERROR]:', error.stderr || error.message);
    throw new Error(`Audio download failed: ${error.message}`);
  }
};

export const generatePreview = async (url: string, outputPath: string): Promise<string> => {
  try {
    const ytDlpPath = path.join(process.cwd(), 'yt-dlp.exe');
    const ffmpegPath = path.join(process.cwd(), 'ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe');
    
    // Download first 15 seconds and convert to mp3
    const { stdout, stderr } = await execPromise(`"${ytDlpPath}" --no-playlist -f "ba" -g "${url}"`);
    const audioUrl = stdout.trim();
    
    await execPromise(`"${ffmpegPath}" -ss 0 -t 15 -i "${audioUrl}" -acodec libmp3lame -y "${outputPath}"`);
    
    return outputPath;
  } catch (error: any) {
    console.error('[PREVIEW ERROR]:', error.message);
    throw new Error(`Preview generation failed: ${error.message}`);
  }
};

export const uploadToYouTube = async (
  videoPath: string,
  metadata: { title: string; description: string },
  refreshToken: string
): Promise<{ success: boolean; videoId: string; videoUrl: string }> => {
  // If no client ID, skip upload
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    console.warn('[YOUTUBE UPLOAD] Skipped: Missing Google Client Credentials in .env');
    return { success: false, videoId: 'skipped', videoUrl: '' };
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );

  oauth2Client.setCredentials({ refresh_token: refreshToken });

  const youtube = google.youtube({ version: 'v3', auth: oauth2Client });

  console.log(`[YOUTUBE UPLOAD] Starting upload: "${metadata.title}"`);

  try {
    const res = await youtube.videos.insert({
      part: ['snippet', 'status'],
      requestBody: {
        snippet: {
          title: metadata.title,
          description: metadata.description || 'Created with LofiMaker',
          categoryId: '10', // Music category
          tags: ['lofi', 'chill', 'beats', 'music', 'lofimaker'],
        },
        status: {
          privacyStatus: 'public',
          selfDeclaredMadeForKids: false,
        },
      },
      media: {
        body: fs.createReadStream(videoPath),
      },
    });

    const videoId = res.data.id!;
    console.log(`[YOUTUBE UPLOAD] Success! Video ID: ${videoId}`);

    return {
      success: true,
      videoId,
      videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
    };
  } catch (error: any) {
    console.error('[YOUTUBE UPLOAD ERROR]:', error);
    // Don't throw, just return failure so job doesn't crash completely
    return { success: false, videoId: '', videoUrl: '' };
  }
};