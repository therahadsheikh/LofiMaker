export type UrlType = 'YOUTUBE_SINGLE' | 'YOUTUBE_PLAYLIST' | 'SPOTIFY_TRACK' | 'SPOTIFY_PLAYLIST' | 'UNKNOWN';

export const detectUrlType = (url: string): UrlType => {
  if (!url) return 'UNKNOWN';

  // Spotify track
  if (/open\.spotify\.com\/track\/[a-zA-Z0-9]+/.test(url)) return 'SPOTIFY_TRACK';

  // Spotify playlist
  if (/open\.spotify\.com\/playlist\/[a-zA-Z0-9]+/.test(url)) return 'SPOTIFY_PLAYLIST';

  // YouTube playlist (has list= param)
  if (/^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+/.test(url) && /[?&]list=/.test(url)) {
    return 'YOUTUBE_PLAYLIST';
  }

  // YouTube single video
  if (/^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+/.test(url)) return 'YOUTUBE_SINGLE';

  return 'UNKNOWN';
};

export const isValidSourceUrl = (url: string): boolean => {
  return detectUrlType(url) !== 'UNKNOWN';
};

export const getSourceLabel = (type: UrlType): string => {
  switch (type) {
    case 'YOUTUBE_SINGLE': return 'YouTube Video';
    case 'YOUTUBE_PLAYLIST': return 'YouTube Playlist';
    case 'SPOTIFY_TRACK': return 'Spotify Track';
    case 'SPOTIFY_PLAYLIST': return 'Spotify Playlist';
    default: return 'Unknown';
  }
};

export const isPlaylist = (type: UrlType): boolean => {
  return type === 'YOUTUBE_PLAYLIST' || type === 'SPOTIFY_PLAYLIST';
};
