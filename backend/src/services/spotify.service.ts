// Spotify API Service - Client Credentials Flow (no user auth required)

interface SpotifyToken {
  accessToken: string;
  expiresAt: number;
}

interface SpotifyTrack {
  title: string;
  artist: string;
  album: string;
  durationMs: number;
  thumbnailUrl: string | null;
}

interface SpotifyPlaylistResult {
  name: string;
  description: string;
  thumbnailUrl: string | null;
  tracks: SpotifyTrack[];
}

let cachedToken: SpotifyToken | null = null;

export const getAccessToken = async (): Promise<string> => {
  // Return cached token if still valid (with 60s buffer)
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60000) {
    return cachedToken.accessToken;
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('Spotify credentials not configured. Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env');
  }

  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
    },
    body: 'grant_type=client_credentials',
  });

  if (!response.ok) {
    throw new Error(`Spotify auth failed: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  cachedToken = {
    accessToken: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };

  return cachedToken.accessToken;
};

export const parseSpotifyUrl = (url: string): { type: 'track' | 'playlist'; id: string } | null => {
  // Match: https://open.spotify.com/track/6rqhFgbbKwnb9MLmUQDhG6
  // Match: https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M
  // Also handles ?si= query params
  const trackMatch = url.match(/open\.spotify\.com\/track\/([a-zA-Z0-9]+)/);
  if (trackMatch) return { type: 'track', id: trackMatch[1] };

  const playlistMatch = url.match(/open\.spotify\.com\/playlist\/([a-zA-Z0-9]+)/);
  if (playlistMatch) return { type: 'playlist', id: playlistMatch[1] };

  return null;
};

export const getTrackMetadata = async (trackId: string): Promise<SpotifyTrack> => {
  const token = await getAccessToken();

  const response = await fetch(`https://api.spotify.com/v1/tracks/${trackId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch Spotify track: ${response.status}`);
  }

  const data = await response.json();

  return {
    title: data.name,
    artist: data.artists.map((a: any) => a.name).join(', '),
    album: data.album?.name || '',
    durationMs: data.duration_ms,
    thumbnailUrl: data.album?.images?.[0]?.url || null,
  };
};

export const getPlaylistTracks = async (playlistId: string): Promise<SpotifyPlaylistResult> => {
  const token = await getAccessToken();

  // Fetch playlist metadata
  const playlistRes = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}?fields=name,description,images`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!playlistRes.ok) {
    throw new Error(`Failed to fetch Spotify playlist: ${playlistRes.status}`);
  }

  const playlistData = await playlistRes.json();

  // Fetch all tracks with pagination
  const tracks: SpotifyTrack[] = [];
  let nextUrl: string | null = `https://api.spotify.com/v1/playlists/${playlistId}/tracks?fields=items(track(name,artists,album,duration_ms)),next&limit=100`;

  while (nextUrl) {
    const tracksRes: any = await fetch(nextUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!tracksRes.ok) break;

    const tracksData: any = await tracksRes.json();

    for (const item of tracksData.items) {
      if (!item.track) continue; // Skip null tracks (removed from Spotify)
      tracks.push({
        title: item.track.name,
        artist: item.track.artists.map((a: any) => a.name).join(', '),
        album: item.track.album?.name || '',
        durationMs: item.track.duration_ms,
        thumbnailUrl: item.track.album?.images?.[0]?.url || null,
      });
    }

    nextUrl = tracksData.next;
  }

  return {
    name: playlistData.name,
    description: playlistData.description || '',
    thumbnailUrl: playlistData.images?.[0]?.url || null,
    tracks,
  };
};

export const buildYouTubeSearchQuery = (track: SpotifyTrack): string => {
  return `ytsearch:${track.artist} - ${track.title}`;
};
