// Supabase Edge Function — YouTube Playlist Proxy (paginated)
// Deno runtime — fetches YouTube server-side (no CORS)
// Deploy: npx supabase functions deploy youtube-playlist
//
// Query params:
//   playlistId  — YouTube playlist ID (required)
//   token       — continuation token for next page (optional)

const INNERTUBE_BASE = 'https://www.youtube.com/youtubei/v1';
const CLIENT_CONTEXT = {
  context: {
    client: {
      clientName: 'WEB',
      clientVersion: '2.20240101.00.00',
      hl: 'en',
      gl: 'US',
    },
  },
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function postBrowse(body: object) {
  const res = await fetch(`${INNERTUBE_BASE}/browse?prettyPrint=false`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`YouTube ${res.status}`);
  return res.json();
}

function parseItem(r: any, index: number) {
  if (!r?.videoId) return null;
  const title = r.title?.runs?.[0]?.text || r.title?.simpleText || `Episode ${index + 1}`;
  if (title === 'Deleted video' || title === 'Private video') return null;
  const thumbs: any[] = r.thumbnail?.thumbnails || [];
  const thumb =
    thumbs.sort((a: any, b: any) => (b.width || 0) - (a.width || 0))[0]?.url ||
    `https://img.youtube.com/vi/${r.videoId}/mqdefault.jpg`;
  return {
    id: r.videoId,
    title,
    thumbnail: thumb.startsWith('//') ? `https:${thumb}` : thumb,
    duration: r.lengthText?.simpleText || '',
    episodeNumber: index + 1,
    description: '',
  };
}

function getContinuationToken(items: any[]): string | null {
  for (const item of items) {
    const token = item?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
    if (token) return token;
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const playlistId = url.searchParams.get('playlistId');
    const continuationParam = url.searchParams.get('token'); // optional page token
    const offsetParam = parseInt(url.searchParams.get('offset') || '0', 10); // episode numbering offset

    if (!playlistId) {
      return new Response(JSON.stringify({ error: 'playlistId is required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let rawVideos: any[] = [];
    let nextToken: string | null = null;
    const episodes: any[] = [];

    if (continuationParam) {
      // ── Continuation page ──
      const more = await postBrowse({ ...CLIENT_CONTEXT, continuation: continuationParam });
      const newItems: any[] =
        more?.onResponseReceivedActions?.[0]?.appendContinuationItemsAction?.continuationItems || [];
      nextToken = getContinuationToken(newItems);
      for (const item of newItems) {
        if (!item?.playlistVideoRenderer) continue;
        const ep = parseItem(item.playlistVideoRenderer, offsetParam + episodes.length);
        if (ep) episodes.push(ep);
      }
    } else {
      // ── First page ──
      const data = await postBrowse({ ...CLIENT_CONTEXT, browseId: `VL${playlistId}` });

      if (data?.alerts?.length) {
        const a = data.alerts[0];
        const msg = a?.alertWithButtonRenderer?.text?.simpleText ||
          a?.alertRenderer?.text?.runs?.[0]?.text || 'Playlist unavailable';
        return new Response(JSON.stringify({ error: msg }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const sections: any[] =
        data?.contents?.twoColumnBrowseResultsRenderer?.tabs?.[0]
          ?.tabRenderer?.content?.sectionListRenderer?.contents || [];

      for (const section of sections) {
        const listItems = section?.itemSectionRenderer?.contents?.[0]?.playlistVideoListRenderer?.contents;
        if (listItems?.length) rawVideos = listItems;
        const tok = section?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
        if (tok) nextToken = tok;
      }

      if (!rawVideos.length) {
        return new Response(JSON.stringify({ error: 'Playlist empty or private' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      for (const item of rawVideos) {
        const ep = parseItem(item?.playlistVideoRenderer, episodes.length);
        if (ep) episodes.push(ep);
      }

      // Fetch one continuation batch automatically (gives ~200 videos on first load)
      if (nextToken) {
        const more = await postBrowse({ ...CLIENT_CONTEXT, continuation: nextToken });
        const newItems: any[] =
          more?.onResponseReceivedActions?.[0]?.appendContinuationItemsAction?.continuationItems || [];
        const nextNextToken = getContinuationToken(newItems);
        for (const item of newItems) {
          if (!item?.playlistVideoRenderer) continue;
          const ep = parseItem(item.playlistVideoRenderer, episodes.length);
          if (ep) episodes.push(ep);
        }
        nextToken = nextNextToken;
      }
    }

    return new Response(
      JSON.stringify({
        episodes,
        total: episodes.length,
        nextToken: nextToken || null, // client uses this to fetch more
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
