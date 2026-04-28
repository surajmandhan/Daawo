import React, { useState, useEffect } from 'react';
import { Plus, Search, Pencil, Trash2, Film, Tv, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';
import AddMovieModal from '../components/AddMovieModal';

export default function Movies() {
  const [movies, setMovies]     = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [query, setQuery]       = useState('');
  const [filterCat, setFilterCat] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editMovie, setEditMovie] = useState<any | null>(null); // null = add, obj = edit

  useEffect(() => { loadMovies(); }, []);

  const loadMovies = async () => {
    setLoading(true);
    const { data } = await supabase.from('movies').select('*').order('created_at', { ascending: false });
    setMovies(data || []);
    setLoading(false);
  };

  const openAdd  = () => { setEditMovie(null); setShowModal(true); };
  const openEdit = (m: any) => { setEditMovie(m); setShowModal(true); };

  const handleDelete = async (m: any) => {
    if (!window.confirm(`Delete "${m.title}"?`)) return;
    await supabase.from('movies').delete().eq('id', m.id);
    loadMovies();
  };

  const filtered = movies.filter(m => {
    const q = query.toLowerCase();
    return (!q || m.title?.toLowerCase().includes(q)) &&
           (!filterCat || m.category === filterCat);
  });

  const S: Record<string, React.CSSProperties> = {
    page:    { display: 'flex', flexDirection: 'column', gap: 24 },
    header:  { display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' },
    title:   { color: '#fff', fontSize: 32, fontWeight: 900, margin: 0 },
    sub:     { color: '#6B7280', fontSize: 14, marginTop: 4 },
    addBtn:  { background: '#1F80E0', border: 'none', borderRadius: 14, padding: '12px 22px', color: '#fff', fontWeight: 800, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 },
    toolbar: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
    searchWrap: { background: '#141B29', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, padding: '11px 16px', display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 220 },
    searchInput: { background: 'none', border: 'none', outline: 'none', color: '#fff', fontSize: 14, flex: 1 } as any,
    filterBtn: (a: boolean) => ({ background: a ? 'rgba(31,128,224,0.15)' : '#141B29', border: `1px solid ${a ? '#1F80E0' : 'rgba(255,255,255,0.07)'}`, borderRadius: 10, padding: '9px 16px', color: a ? '#60a5fa' : '#8F98A0', fontWeight: 700, fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap' } as React.CSSProperties),
    // Table
    tableWrap: { background: '#0A1628', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 20, overflow: 'hidden' },
    thead: { display: 'grid', gridTemplateColumns: '40px 60px 1fr 120px 110px 120px', gap: 0, background: '#111827', borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '12px 20px', alignItems: 'center' },
    th:    { color: '#4B5563', fontSize: 10, fontWeight: 900, letterSpacing: 1.5, textTransform: 'uppercase' as const },
    row:   (even: boolean): React.CSSProperties => ({ display: 'grid', gridTemplateColumns: '40px 60px 1fr 120px 110px 120px', gap: 0, padding: '14px 20px', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.04)', background: even ? 'rgba(255,255,255,0.01)' : 'transparent', transition: 'background 0.15s' }),
    poster: { width: 38, height: 54, borderRadius: 8, objectFit: 'cover' as const, background: '#141B29' },
    rowTitle: { color: '#fff', fontSize: 14, fontWeight: 700, marginBottom: 4 },
    rowMeta:  { color: '#6B7280', fontSize: 11 },
    catBadge: (cat: string): React.CSSProperties => ({ display: 'inline-block', padding: '3px 8px', borderRadius: 6, fontSize: 10, fontWeight: 800, background: cat === 'TV & Series' ? 'rgba(168,85,247,0.12)' : 'rgba(31,128,224,0.12)', color: cat === 'TV & Series' ? '#c084fc' : '#60a5fa' }),
    urlBadge: (has: boolean): React.CSSProperties => ({ display: 'inline-block', padding: '3px 8px', borderRadius: 6, fontSize: 10, fontWeight: 800, background: has ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.1)', color: has ? '#4ade80' : '#f87171' }),
    actionWrap: { display: 'flex', gap: 8, alignItems: 'center' },
    editBtn:  { background: '#1F80E0', border: 'none', borderRadius: 9, padding: '7px 12px', color: '#fff', fontWeight: 700, fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 },
    delBtn:   { background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 9, padding: '7px 9px', color: '#f87171', cursor: 'pointer', display: 'flex', alignItems: 'center' },
    empty: { padding: '80px 20px', textAlign: 'center' as const, color: '#6B7280' },
  };

  return (
    <div style={S.page}>
      {showModal && (
        <AddMovieModal
          editMovie={editMovie}
          onClose={() => { setShowModal(false); setEditMovie(null); }}
          onSave={() => { setShowModal(false); setEditMovie(null); loadMovies(); }}
        />
      )}

      {/* Header */}
      <div style={S.header}>
        <div>
          <h1 style={S.title}>Movie Library</h1>
          <p style={S.sub}>{movies.length} titles in catalog</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button style={{ ...S.addBtn, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }} onClick={loadMovies}>
            <RefreshCw size={16} />
          </button>
          <button style={S.addBtn} onClick={openAdd}>
            <Plus size={18} /> Add Movie
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div style={S.toolbar}>
        <div style={S.searchWrap}>
          <Search size={15} color="#6B7280" />
          <input style={S.searchInput} placeholder="Search title..." value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        {[null, 'Movies', 'TV & Series'].map(cat => (
          <button key={cat ?? 'all'} style={S.filterBtn(filterCat === cat)} onClick={() => setFilterCat(cat)}>
            {cat === null ? `All (${movies.length})` : `${cat} (${movies.filter(m => m.category === cat).length})`}
          </button>
        ))}
        <span style={{ color: '#6B7280', fontSize: 12 }}>{filtered.length} results</span>
      </div>

      {/* Table */}
      <div style={S.tableWrap}>
        {/* Head */}
        <div style={S.thead}>
          <span style={S.th}>#</span>
          <span style={S.th}>Poster</span>
          <span style={S.th}>Title</span>
          <span style={S.th}>Category</span>
          <span style={S.th}>URL</span>
          <span style={S.th}>Actions</span>
        </div>

        {/* Rows */}
        {loading ? (
          <div style={S.empty}>Loading catalog...</div>
        ) : filtered.length === 0 ? (
          <div style={S.empty}>
            <p style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 8 }}>No movies found</p>
            <p>Try a different search or add a new movie.</p>
          </div>
        ) : (
          filtered.map((m, i) => (
            <div key={m.id} style={S.row(i % 2 === 0)}>
              {/* # */}
              <span style={{ color: '#4B5563', fontSize: 12, fontWeight: 700 }}>{i + 1}</span>

              {/* Poster */}
              {m.poster_path
                ? <img src={`https://image.tmdb.org/t/p/w92${m.poster_path}`} alt={m.title} style={S.poster} />
                : <div style={{ ...S.poster, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Film size={18} color="#4B5563" />
                  </div>
              }

              {/* Title + Meta */}
              <div>
                <div style={S.rowTitle}>{m.title}</div>
                <div style={S.rowMeta}>{m.release_year} · TMDB #{m.tmdb_id}</div>
              </div>

              {/* Category */}
              <div>
                <span style={S.catBadge(m.category)}>
                  {m.category === 'TV & Series' ? '📺' : '🎬'} {m.sub_category || m.category}
                </span>
              </div>

              {/* URL status */}
              <div>
                <span style={S.urlBadge(!!(m.youtube_url || m.playlist_url))}>
                  {(m.youtube_url || m.playlist_url) ? '▶ URL Set' : '✕ No URL'}
                </span>
              </div>

              {/* Actions */}
              <div style={S.actionWrap}>
                <button style={S.editBtn} onClick={() => openEdit(m)}>
                  <Pencil size={13} /> Edit
                </button>
                <button style={S.delBtn} onClick={() => handleDelete(m)}>
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
