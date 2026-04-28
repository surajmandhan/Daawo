/**
 * YouTube Playlist Fetcher
 * Works on native (direct) and web (direct with api_key — YouTube allows CORS for this endpoint)
 * NOTE: Do NOT add X-YouTube-* custom headers — they trigger CORS preflight which YouTube blocks.
 */
import { Platform } from 'react-native';

export interface Episode {
  id: string;
  title: string;
  thumbnail: string;
  duration: string;
  episodeNumber: number;
  description: string;
}

export interface PlaylistPage {
  episodes: Episode[];
  nextToken: string | null;
}

// YouTube public InnerTube key — used by YouTube's own web client, CORS-friendly
const INNERTUBE_KEY = 'AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8';
const INNERTUBE_URL = `https://www.youtube.com/youtubei/v1/browse?key=${INNERTUBE_KEY}&prettyPrint=false`;

// Supabase fallback (last resort for web)
const SUPABASE_URL = 'https://dncbxzlwsreyulxifvhr.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRuY2J4emx3c3JleXVseGlmdmhyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcxMzM5MDYsImV4cCI6MjA5MjcwOTkwNn0.wjo1Cm_CPzklg25fM6pgLfG0qAt4yJ4gV9kGO7W3TfM';
const EDGE_FUNCTION_URL = `${SUPABASE_URL}/functions/v1/youtube-playlist`;

const CLIENT = {
  context: {
    client: { clientName: 'WEB', clientVersion: '2.20240101.00.00', hl: 'en', gl: 'US' },
  },
};

export function extractPlaylistId(input: string): string | null {
  if (!input?.trim()) return null;
  const match = input.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  if (match) return match[1];
  if (/^(PL|UU|FL|LL|WL)[a-zA-Z0-9_-]{5,}$/.test(input.trim())) return input.trim();
  return null;
}

export function formatDuration(_: any): string { return ''; }

// ── InnerTube fetch — uses proxy on web to avoid CORS ──────────────────────────
async function ytPost(body: object, useProxy = false): Promise<any> {
  let url = INNERTUBE_URL;
  if (useProxy && Platform.OS === 'web') {
    url = `https://api.allorigins.win/raw?url=${encodeURIComponent(INNERTUBE_URL)}`;
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`YouTube ${res.status}`);
  return res.json();
}

function parseItem(r: any, index: number): Episode | null {
  if (!r?.videoId) return null;
  const title: string = r.title?.runs?.[0]?.text || r.title?.simpleText || `Episode ${index + 1}`;
  if (title === 'Deleted video' || title === 'Private video') return null;
  const thumbs: any[] = r.thumbnail?.thumbnails || [];
  const thumb = thumbs.sort((a: any, b: any) => (b.width || 0) - (a.width || 0))[0]?.url
    || `https://img.youtube.com/vi/${r.videoId}/mqdefault.jpg`;
  return {
    id: r.videoId,
    title,
    thumbnail: thumb.startsWith('//') ? `https:${thumb}` : thumb,
    duration: r.lengthText?.simpleText || '',
    episodeNumber: index + 1,
    description: '',
  };
}

function getToken(items: any[]): string | null {
  for (const item of items) {
    const t = item?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
    if (t) return t;
  }
  return null;
}

// ── Parse first-page response ─────────────────────────────────────────────────
function parseFirstPage(data: any, offset: number): PlaylistPage {
  if (data?.alerts?.length) {
    const a = data.alerts[0];
    throw new Error(
      a?.alertWithButtonRenderer?.text?.simpleText ||
      a?.alertRenderer?.text?.runs?.[0]?.text ||
      'Playlist unavailable'
    );
  }

  const sections: any[] =
    data?.contents?.twoColumnBrowseResultsRenderer?.tabs?.[0]
      ?.tabRenderer?.content?.sectionListRenderer?.contents || [];

  let rawVideos: any[] = [];
  let nextToken: string | null = null;

  for (const sec of sections) {
    const pl = sec?.itemSectionRenderer?.contents?.[0]?.playlistVideoListRenderer;
    if (pl?.contents?.length) {
      rawVideos = pl.contents;
      nextToken = getToken(pl.contents); // token is INSIDE the list for large playlists
    }
    const t = sec?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
    if (t) nextToken = t;
  }

  if (!rawVideos.length) throw new Error('Playlist is empty or private.');

  const episodes: Episode[] = [];
  for (const item of rawVideos) {
    const ep = parseItem(item?.playlistVideoRenderer, offset + episodes.length);
    if (ep) episodes.push(ep);
  }
  return { episodes, nextToken };
}

// ── Parse continuation page ───────────────────────────────────────────────────
function parseContinuation(data: any, offset: number): PlaylistPage {
  const items: any[] =
    data?.onResponseReceivedActions?.[0]?.appendContinuationItemsAction?.continuationItems || [];
  const nextToken = getToken(items);
  const episodes: Episode[] = [];
  for (const item of items) {
    const ep = parseItem(item?.playlistVideoRenderer, offset + episodes.length);
    if (ep) episodes.push(ep);
  }
  return { episodes, nextToken };
}

// ── Fetch one page (direct InnerTube) ────────────────────────────────────────
async function fetchDirect(playlistId: string, token: string | null, offset: number, useProxy = false): Promise<PlaylistPage> {
  if (token) {
    const data = await ytPost({ ...CLIENT, continuation: token }, useProxy);
    return parseContinuation(data, offset);
  }
  const data = await ytPost({ ...CLIENT, browseId: `VL${playlistId}` }, useProxy);
  return parseFirstPage(data, offset);
}

// ── Supabase Edge Function fallback ──────────────────────────────────────────
async function fetchEdge(playlistId: string, token: string | null, offset: number): Promise<PlaylistPage> {
  let url = `${EDGE_FUNCTION_URL}?playlistId=${playlistId}&offset=${offset}`;
  if (token) url += `&token=${encodeURIComponent(token)}`;
  const res = await fetch(url, {
    headers: { 
      'apikey': SUPABASE_ANON_KEY, 
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}` 
    },
  });
  if (!res.ok) throw new Error(`Edge Function failed: ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return { episodes: data.episodes || [], nextToken: data.nextToken || null };
}

// ── Main: fetch one page, try direct first, then proxy, then edge ─────────────
export async function fetchPlaylistPage(
  playlistUrl: string,
  token: string | null = null,
  offset = 0
): Promise<PlaylistPage> {
  const playlistId = extractPlaylistId(playlistUrl);
  if (!playlistId) throw new Error('Invalid playlist URL. Use: youtube.com/playlist?list=PLxxxxxx');

  if (Platform.OS !== 'web') {
    return await fetchDirect(playlistId, token, offset, false);
  }

  // On Web: Try direct (might fail due to CORS) -> then Proxy -> then Edge
  try {
    return await fetchDirect(playlistId, token, offset, false);
  } catch (e1: any) {
    console.warn('Direct fetch failed, trying proxy...', e1.message);
    try {
      return await fetchDirect(playlistId, token, offset, true);
    } catch (e2: any) {
      console.warn('Proxy fetch failed, trying edge function...', e2.message);
      try {
        return await fetchEdge(playlistId, token, offset);
      } catch (e3: any) {
        throw new Error(`All fetch methods failed.\n1. Direct: ${e1.message}\n2. Proxy: ${e2.message}\n3. Edge: ${e3.message}`);
      }
    }
  }
}

// ── Fetch ALL pages (used for DB import) ─────────────────────────────────────
export async function fetchAllPlaylistEpisodes(
  playlistUrl: string,
  onProgress?: (count: number) => void
): Promise<Episode[]> {
  const playlistId = extractPlaylistId(playlistUrl);
  if (!playlistId) throw new Error('Invalid playlist URL.');

  const all: Episode[] = [];
  let token: string | null = null;
  let page = 0;

  while (true) {
    const result = await fetchDirect(playlistId, token, all.length, Platform.OS === 'web');
    all.push(...result.episodes);
    onProgress?.(all.length);
    token = result.nextToken;
    if (!token) break;
    page++;
    if (page > 50) break; // safety cap at ~5000 episodes
    await new Promise(r => setTimeout(r, 200)); // small delay
  }

  return all;
}

// Legacy compat
export async function fetchPlaylistEpisodes(playlistUrl: string): Promise<Episode[]> {
  return fetchAllPlaylistEpisodes(playlistUrl);
}
