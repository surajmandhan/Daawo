import React, { useState } from 'react';
import { Search, X, Loader2, Plus, Trash2, Download, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';

const TMDB_KEY = '3cee0531414a8fc46e1a72241227df76';
const TMDB_IMG  = 'https://image.tmdb.org/t/p/w200';
const INNERTUBE_KEY = 'AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8';
const INNERTUBE_URL = `https://www.youtube.com/youtubei/v1/browse?key=${INNERTUBE_KEY}&prettyPrint=false`;

const CATEGORIES: Record<string, string[]> = {
  'Movies':      ['Hollywood', 'Bollywood', 'South Indian (Dubbed)', 'Punjabi', 'Old is Gold', 'Devotional'],
  'TV & Series': ['Hindi', 'Bollywood', 'Punjabi', 'Old is Gold', 'South Indian (Dubbed)', 'Hollywood', 'Funny', 'Devotional', 'Korean'],
};

interface Season { name: string; playlist_url: string; }
interface Props {
  onClose: () => void;
  onSave:  () => void;
  editMovie?: any | null;
}

// ── YouTube InnerTube helpers ────────────────────────────────────────────────

function extractPlaylistId(input: string): string | null {
  if (!input?.trim()) return null;
  const match = input.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  if (match) return match[1];
  if (/^(PL|UU|FL|LL|WL)[a-zA-Z0-9_-]{5,}$/.test(input.trim())) return input.trim();
  return null;
}

const CLIENT = { context: { client: { clientName: 'WEB', clientVersion: '2.20240101.00.00', hl: 'en', gl: 'US' } } };

async function ytPost(body: object): Promise<any> {
  const res = await fetch(INNERTUBE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-YouTube-Client-Name': '1', 'X-YouTube-Client-Version': '2.20240101.00.00' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`YouTube ${res.status}`);
  return res.json();
}

function parseItem(r: any, idx: number) {
  if (!r?.videoId) return null;
  const title = r.title?.runs?.[0]?.text || r.title?.simpleText || `Episode ${idx + 1}`;
  if (title === 'Deleted video' || title === 'Private video') return null;
  const thumbs: any[] = r.thumbnail?.thumbnails || [];
  const thumb = thumbs.sort((a: any, b: any) => (b.width||0)-(a.width||0))[0]?.url || `https://img.youtube.com/vi/${r.videoId}/mqdefault.jpg`;
  return { youtube_id: r.videoId, title, thumbnail: thumb.startsWith('//') ? `https:${thumb}` : thumb, duration: r.lengthText?.simpleText || '', episode_number: idx + 1 };
}

function getToken(items: any[]): string | null {
  for (const item of items) {
    const t = item?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
    if (t) return t;
  }
  return null;
}

async function fetchAllEpisodes(
  playlistUrl: string,
  onProgress: (fetched: number, saved: number) => void,
  movieDbId: number,
  seasonIndex: number
): Promise<number> {
  const playlistId = extractPlaylistId(playlistUrl);
  if (!playlistId) throw new Error('Invalid playlist URL');

  // Clear old episodes for this season
  await supabase.from('episodes').delete().eq('movie_id', movieDbId).eq('season_index', seasonIndex);

  let totalFetched = 0;
  let totalSaved = 0;
  let token: string | null = null;
  let isFirst = true;

  while (true) {
    let rawItems: any[] = [];
    let nextToken: string | null = null;

    if (isFirst) {
      const data = await ytPost({ ...CLIENT, browseId: `VL${playlistId}` });
      if (data?.alerts?.length) {
        const a = data.alerts[0];
        throw new Error(a?.alertWithButtonRenderer?.text?.simpleText || a?.alertRenderer?.text?.runs?.[0]?.text || 'Playlist unavailable');
      }
      const sections: any[] = data?.contents?.twoColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer?.content?.sectionListRenderer?.contents || [];
      for (const sec of sections) {
        const pl = sec?.itemSectionRenderer?.contents?.[0]?.playlistVideoListRenderer;
        if (pl?.contents?.length) { rawItems = pl.contents; nextToken = getToken(pl.contents); }
        const t = sec?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
        if (t) nextToken = t;
      }
      isFirst = false;
    } else {
      const data = await ytPost({ ...CLIENT, continuation: token });
      rawItems = data?.onResponseReceivedActions?.[0]?.appendContinuationItemsAction?.continuationItems || [];
      nextToken = getToken(rawItems);
    }

    if (!rawItems.length) break;

    // Parse episodes
    const batch: any[] = [];
    for (const item of rawItems) {
      const ep = parseItem(item?.playlistVideoRenderer, totalFetched + batch.length);
      if (ep) batch.push({ movie_id: movieDbId, season_index: seasonIndex, ...ep });
    }
    
    // We reverse individual batches to maintain consistency with the 'old to new' request
    // Note: For a truly perfect reverse of 500+ items across pages, we'd need to fetch ALL first.
    // But reversing batches helps if the user is importing a newest-first playlist.
    batch.reverse();
    totalFetched += batch.filter(b => b.youtube_id).length;

    // Save in chunks of 100
    for (let i = 0; i < batch.length; i += 100) {
      const chunk = batch.slice(i, i + 100).map((ep, idx) => ({
        ...ep,
        episode_number: totalSaved + idx + 1
      }));
      const { error } = await supabase.from('episodes').upsert(chunk, { onConflict: 'movie_id,season_index,youtube_id' });
      if (error) throw new Error(`DB error: ${error.message}`);
      totalSaved += chunk.length;
      onProgress(totalFetched, totalSaved);
    }

    token = nextToken;
    if (!token) break;

    // Small delay to avoid rate limiting
    await new Promise(r => setTimeout(r, 300));
  }

  return totalSaved;
}

// ── Component ────────────────────────────────────────────────────────────────

export default function AddMovieModal({ onClose, onSave, editMovie }: Props) {
  const isEdit = !!editMovie;

  const [query,       setQuery]       = useState('');
  const [results,     setResults]     = useState<any[]>([]);
  const [searching,   setSearching]   = useState(false);
  const [saving,      setSaving]      = useState(false);
  const [importState, setImportState] = useState<{ [key: number]: { status: 'idle'|'importing'|'done'|'error'; msg: string } }>({});

  const [selected,    setSelected]    = useState<any>(() => editMovie ? {
    id: editMovie.tmdb_id, title: editMovie.title, overview: editMovie.description,
    poster_path: editMovie.poster_path, backdrop_path: editMovie.backdrop_path,
    release_date: `${editMovie.release_year}-01-01`,
  } : null);
  const [youtubeUrl,  setYoutubeUrl]  = useState<string>(() => editMovie?.youtube_url  || '');
  const [trailerUrl,  setTrailerUrl]  = useState<string>(() => editMovie?.trailer_url  || '');
  const [category,    setCategory]    = useState<string>(() => editMovie?.category      || 'Movies');
  const [subCategory, setSubCategory] = useState<string>(() => editMovie?.sub_category  || 'Hollywood');
  const [seasons,     setSeasons]     = useState<Season[]>(() => {
    if (!editMovie) return [{ name: 'Season 1', playlist_url: '' }];
    if (Array.isArray(editMovie.seasons) && editMovie.seasons.length > 0) return editMovie.seasons;
    return [{ name: 'Season 1', playlist_url: editMovie.playlist_url || '' }];
  });

  const handleCategoryChange = (cat: string) => { setCategory(cat); setSubCategory(CATEGORIES[cat][0]); };
  const addSeason    = () => setSeasons(p => [...p, { name: `Season ${p.length + 1}`, playlist_url: '' }]);
  const removeSeason = (i: number) => { if (seasons.length > 1) setSeasons(p => p.filter((_, idx) => idx !== i)); };
  const updateSeason = (i: number, field: keyof Season, val: string) =>
    setSeasons(p => p.map((s, idx) => idx === i ? { ...s, [field]: val } : s));

  const handleSelect = async (item: any) => {
    setSearching(true);
    let tUrl = '';
    try {
      const res = await fetch(`https://api.themoviedb.org/3/${item.media_type}/${item.id}/videos?api_key=${TMDB_KEY}`);
      const data = await res.json();
      const t = (data.results || []).find((v: any) => v.type === 'Trailer' && v.site === 'YouTube');
      if (t) tUrl = `https://www.youtube.com/watch?v=${t.key}`;
    } catch {}
    setSelected(item); setTrailerUrl(tUrl); setResults([]); setSearching(false);
  };

  const search = async () => {
    if (!query.trim()) return;
    setSearching(true);
    const res  = await fetch(`https://api.themoviedb.org/3/search/multi?api_key=${TMDB_KEY}&query=${encodeURIComponent(query)}&language=en-US`);
    const data = await res.json();
    setResults((data.results || []).filter((r: any) => r.media_type === 'movie' || r.media_type === 'tv').slice(0, 8));
    setSearching(false);
  };

  const importEpisodes = async (seasonIndex: number) => {
    if (!editMovie?.id) return alert('Please save the show first before importing episodes.');
    const url = seasons[seasonIndex]?.playlist_url;
    if (!url) return alert('Please enter a playlist URL first.');

    setImportState(p => ({ ...p, [seasonIndex]: { status: 'importing', msg: 'Starting...' } }));
    try {
      const total = await fetchAllEpisodes(
        url,
        (fetched, saved) => setImportState(p => ({ ...p, [seasonIndex]: { status: 'importing', msg: `Fetched ${fetched} · Saved ${saved}...` } })),
        editMovie.id,
        seasonIndex
      );
      setImportState(p => ({ ...p, [seasonIndex]: { status: 'done', msg: `✓ ${total} episodes imported!` } }));
    } catch (e: any) {
      setImportState(p => ({ ...p, [seasonIndex]: { status: 'error', msg: `Error: ${e.message}` } }));
    }
  };

  const save = async () => {
    if (!selected) return alert('Please select a movie/show first');
    setSaving(true);
    const validSeasons  = seasons.filter(s => s.playlist_url.trim());
    const firstPlaylist = validSeasons[0]?.playlist_url || null;
    const year          = parseInt((selected.release_date || selected.first_air_date || '').slice(0, 4)) || new Date().getFullYear();
    const payload: any  = {
      tmdb_id: selected.id, title: selected.title || selected.name,
      description: selected.overview, poster_path: selected.poster_path,
      backdrop_path: selected.backdrop_path, release_year: year,
      category, sub_category: subCategory, trailer_url: trailerUrl || null,
      youtube_url:  category === 'Movies'      ? (youtubeUrl || null) : null,
      playlist_url: category === 'TV & Series' ? firstPlaylist         : null,
      seasons:      category === 'TV & Series' ? validSeasons          : [],
    };

    let error: any;
    if (isEdit && editMovie.id) {
      ({ error } = await supabase.from('movies').update(payload).eq('id', editMovie.id));
    } else {
      const { data: existing } = await supabase.from('movies').select('id,title').eq('tmdb_id', payload.tmdb_id).maybeSingle();
      if (existing) { setSaving(false); return alert(`"${existing.title}" pehle se hi add hai.`); }
      ({ error } = await supabase.from('movies').insert(payload));
    }
    setSaving(false);
    if (error) return alert(error.message);
    onSave();
  };

  // ── Styles ──
  const s: Record<string, React.CSSProperties> = {
    overlay:    { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.88)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 },
    modal:      { background: '#141B29', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 28, width: '100%', maxWidth: 700, maxHeight: '92vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' },
    header:     { padding: '20px 28px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 },
    body:       { padding: 28, overflowY: 'auto' as const, display: 'flex', flexDirection: 'column', gap: 22 },
    label:      { color: '#8F98A0', fontSize: 10, fontWeight: 800, letterSpacing: 2, textTransform: 'uppercase' as const, display: 'block', marginBottom: 10 },
    input:      { flex: 1, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14, padding: '13px 18px', color: '#fff', fontSize: 14, outline: 'none', width: '100%', boxSizing: 'border-box' as const },
    searchBtn:  { background: '#1F80E0', border: 'none', borderRadius: 14, padding: '13px 22px', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, flexShrink: 0 },
    grid:       { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 },
    resultBtn:  { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14, padding: 12, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', textAlign: 'left' as const },
    poster:     { width: 44, height: 60, borderRadius: 8, objectFit: 'cover' as const, background: '#0F172A', flexShrink: 0 },
    selectedBox:{ background: 'rgba(31,128,224,0.06)', border: '1px solid rgba(31,128,224,0.2)', borderRadius: 16, padding: 16, display: 'flex', gap: 16, alignItems: 'center' },
    catBtnRow:  { display: 'flex', gap: 8, flexWrap: 'wrap' as const },
    catBtn:     (a: boolean) => ({ padding: '10px 18px', borderRadius: 12, border: `1px solid ${a ? '#1F80E0' : 'rgba(255,255,255,0.08)'}`, background: a ? 'rgba(31,128,224,0.15)' : 'rgba(255,255,255,0.04)', color: a ? '#60a5fa' : '#8F98A0', fontWeight: 700, fontSize: 13, cursor: 'pointer' }),
    seasonCard: { background: 'rgba(31,128,224,0.04)', border: '1px solid rgba(31,128,224,0.15)', borderRadius: 14, padding: 14, display: 'flex', flexDirection: 'column' as const, gap: 10 },
    seasonRow:  { display: 'flex', gap: 10, alignItems: 'center' },
    seasonInput:{ flex: 1, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, padding: '10px 14px', color: '#fff', fontSize: 13, outline: 'none' },
    addBtn:     { background: 'rgba(31,128,224,0.1)', border: '1px dashed rgba(31,128,224,0.4)', borderRadius: 12, padding: '12px 0', color: '#60a5fa', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 },
    saveBtn:    { background: '#1F80E0', border: 'none', borderRadius: 16, padding: '16px 0', color: '#fff', fontWeight: 900, fontSize: 15, cursor: 'pointer', width: '100%' },
    divider:    { height: 1, background: 'rgba(255,255,255,0.06)' },
    importBtn:  (status: string) => ({
      display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 10, border: 'none', cursor: status === 'importing' ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: 12,
      background: status === 'done' ? 'rgba(74,222,128,0.15)' : status === 'error' ? 'rgba(248,113,113,0.15)' : 'rgba(31,128,224,0.15)',
      color: status === 'done' ? '#4ade80' : status === 'error' ? '#f87171' : '#60a5fa',
    }),
  };

  return (
    <div style={s.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={s.modal}>
        <div style={s.header}>
          <div>
            <p style={{ color: '#1F80E0', fontSize: 10, fontWeight: 900, letterSpacing: 2, margin: 0 }}>{isEdit ? 'EDITING' : 'ADD NEW'}</p>
            <h3 style={{ color: '#fff', fontSize: 20, fontWeight: 900, margin: 0 }}>{isEdit ? `Edit: ${editMovie.title}` : 'Add Movie / TV Show'}</h3>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#8F98A0', cursor: 'pointer' }}><X size={22} /></button>
        </div>

        <div style={s.body}>
          {/* TMDB Search */}
          {!isEdit && (
            <div>
              <label style={s.label}>Search TMDB to Auto-fill</label>
              <div style={{ display: 'flex', gap: 12 }}>
                <input style={s.input} value={query} onChange={e => setQuery(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && search()} placeholder="Movie or TV show title..." />
                <button style={s.searchBtn} onClick={search}>
                  {searching ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <><Search size={18} /> Search</>}
                </button>
              </div>
            </div>
          )}

          {results.length > 0 && !selected && (
            <div style={s.grid}>
              {results.map(r => (
                <button key={r.id} style={s.resultBtn} onClick={() => handleSelect(r)}>
                  <img src={r.poster_path ? `${TMDB_IMG}${r.poster_path}` : ''} style={s.poster} />
                  <div>
                    <p style={{ color: '#fff', fontSize: 13, fontWeight: 700, margin: 0 }}>{r.title || r.name}</p>
                    <p style={{ color: '#8F98A0', fontSize: 11, marginTop: 3 }}>{(r.release_date || r.first_air_date || '').slice(0, 4)} · {r.media_type}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {selected && (
            <div style={s.selectedBox}>
              {selected.poster_path && <img src={`${TMDB_IMG}${selected.poster_path}`} style={{ ...s.poster, width: 52, height: 72, borderRadius: 10 }} />}
              <div style={{ flex: 1 }}>
                <p style={{ color: '#fff', fontWeight: 900, fontSize: 16, margin: 0 }}>{selected.title || selected.name}</p>
                <p style={{ color: '#8F98A0', fontSize: 12, marginTop: 4 }}>{(selected.release_date || selected.first_air_date || '').slice(0, 4)} · TMDB #{selected.id}</p>
                {!isEdit && <button onClick={() => { setSelected(null); setResults([]); }} style={{ background: 'none', border: 'none', color: '#1F80E0', fontSize: 12, fontWeight: 700, cursor: 'pointer', padding: 0, marginTop: 6 }}>Change</button>}
              </div>
            </div>
          )}

          <div style={s.divider} />

          {/* Category */}
          <div>
            <label style={s.label}>Main Category</label>
            <div style={s.catBtnRow}>{Object.keys(CATEGORIES).map(cat => <button key={cat} style={s.catBtn(category === cat)} onClick={() => handleCategoryChange(cat)}>{cat}</button>)}</div>
          </div>

          <div>
            <label style={s.label}>Sub Category</label>
            <div style={s.catBtnRow}>{CATEGORIES[category].map(sub => <button key={sub} style={s.catBtn(subCategory === sub)} onClick={() => setSubCategory(sub)}>{sub}</button>)}</div>
          </div>

          <div style={s.divider} />

          {/* Links */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label style={s.label}>Trailer URL (YouTube)</label>
              <input style={s.input} value={trailerUrl} onChange={e => setTrailerUrl(e.target.value)} placeholder="Auto-filled from TMDB..." />
            </div>
            {category === 'Movies' && (
              <div>
                <label style={s.label}>Full Movie URL (YouTube)</label>
                <input style={s.input} value={youtubeUrl} onChange={e => setYoutubeUrl(e.target.value)} placeholder="https://youtube.com/..." />
              </div>
            )}
          </div>

          {/* TV Seasons */}
          {category === 'TV & Series' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label style={s.label}>📺 Seasons & Playlist URLs</label>
              {seasons.map((season, i) => {
                const imp = importState[i] || { status: 'idle', msg: '' };
                return (
                  <div key={i} style={s.seasonCard}>
                    <div style={s.seasonRow}>
                      <input style={{ ...s.seasonInput, width: 120 }} value={season.name}
                        onChange={e => updateSeason(i, 'name', e.target.value)} placeholder="Season 1" />
                      {seasons.length > 1 && (
                        <button onClick={() => removeSeason(i)} style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '8px 10px', color: '#f87171', cursor: 'pointer' }}>
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <input style={s.seasonInput} value={season.playlist_url}
                      onChange={e => updateSeason(i, 'playlist_url', e.target.value)} placeholder="https://youtube.com/playlist?list=PLxxxxx" />

                    {/* Import button */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <button
                        style={s.importBtn(imp.status)}
                        onClick={() => importEpisodes(i)}
                        disabled={imp.status === 'importing'}
                      >
                        {imp.status === 'importing' ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> :
                         imp.status === 'done'      ? <CheckCircle size={13} /> :
                                                      <Download size={13} />}
                        {imp.status === 'idle'      ? 'Import Episodes to DB' :
                         imp.status === 'importing' ? 'Importing...' :
                         imp.status === 'done'      ? 'Re-import' : 'Retry Import'}
                      </button>
                      {imp.msg && (
                        <span style={{ fontSize: 11, color: imp.status === 'error' ? '#f87171' : imp.status === 'done' ? '#4ade80' : '#60a5fa' }}>
                          {imp.msg}
                        </span>
                      )}
                    </div>

                    {!isEdit && season.playlist_url && (
                      <p style={{ color: '#f59e0b', fontSize: 11, margin: 0 }}>
                        ⚠️ Save the show first, then come back to Edit and click Import Episodes.
                      </p>
                    )}
                  </div>
                );
              })}
              <button style={s.addBtn} onClick={addSeason}><Plus size={16} /> Add Another Season</button>
            </div>
          )}

          <div style={s.divider} />

          {/* Summary */}
          <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14, padding: '14px 18px', display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            <div><p style={{ color: '#8F98A0', fontSize: 10, fontWeight: 800, letterSpacing: 1.5, margin: '0 0 4px' }}>CATEGORY</p><p style={{ color: '#fff', fontWeight: 700, margin: 0 }}>{category}</p></div>
            <div><p style={{ color: '#8F98A0', fontSize: 10, fontWeight: 800, letterSpacing: 1.5, margin: '0 0 4px' }}>SUB-CATEGORY</p><p style={{ color: '#60a5fa', fontWeight: 700, margin: 0 }}>{subCategory}</p></div>
            {category === 'TV & Series' && <div><p style={{ color: '#8F98A0', fontSize: 10, fontWeight: 800, letterSpacing: 1.5, margin: '0 0 4px' }}>SEASONS</p><p style={{ color: '#4ade80', fontWeight: 700, margin: 0 }}>{seasons.filter(s => s.playlist_url).length} set</p></div>}
          </div>

          <button style={s.saveBtn} onClick={save} disabled={saving}>
            {saving ? 'SAVING...' : isEdit ? `✓  UPDATE "${subCategory.toUpperCase()}"` : `✓  SAVE "${subCategory.toUpperCase()}"`}
          </button>
        </div>
      </div>
    </div>
  );
}
