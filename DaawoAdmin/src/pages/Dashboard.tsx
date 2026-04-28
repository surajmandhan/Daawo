import React, { useState, useEffect } from 'react';
import { Film, Users, Clock, TrendingUp, Plus, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import MovieCard from '../components/MovieCard';
import AddMovieModal from '../components/AddMovieModal';

export default function Dashboard() {
  const [stats, setStats] = useState({ movies: 0, users: 0, watchlist: 0, blocked: 0 });
  const [recent, setRecent] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    const [m, u, w, b] = await Promise.all([
      supabase.from('movies').select('*', { count: 'exact' }).order('created_at', { ascending: false }).limit(6),
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('watchlist').select('*', { count: 'exact', head: true }),
      supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('is_blocked', true),
    ]);
    setStats({ movies: m.count || 0, users: u.count || 0, watchlist: w.count || 0, blocked: b.count || 0 });
    setRecent(m.data || []);
  };

  const S = {
    page: { display: 'flex', flexDirection: 'column' as const, gap: 36 },
    hero: { position: 'relative' as const, borderRadius: 24, overflow: 'hidden', height: 340 },
    heroImg: { width: '100%', height: '100%', objectFit: 'cover' as const },
    heroGrad: { position: 'absolute' as const, inset: 0, background: 'linear-gradient(to right, #030B17 30%, rgba(3,11,23,0.5) 70%, transparent), linear-gradient(to top, #030B17, transparent 60%)' },
    heroContent: { position: 'absolute' as const, inset: 0, padding: '0 48px', display: 'flex', flexDirection: 'column' as const, justifyContent: 'center', gap: 16 },
    tag: { background: 'rgba(31,128,224,0.15)', border: '1px solid rgba(31,128,224,0.3)', color: '#1F80E0', fontSize: 10, fontWeight: 800, letterSpacing: 2, padding: '4px 12px', borderRadius: 99, width: 'fit-content' },
    heroTitle: { color: '#fff', fontSize: 48, fontWeight: 900, margin: 0, lineHeight: 1.1 },
    heroSub: { color: '#8F98A0', fontSize: 15, maxWidth: 440 },
    heroBtns: { display: 'flex', gap: 14, marginTop: 8 },
    btnWhite: { background: '#fff', border: 'none', borderRadius: 12, padding: '13px 28px', color: '#030B17', fontWeight: 900, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 },
    btnGhost: { background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: '13px 28px', color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer', backdropFilter: 'blur(8px)' },
    statsRow: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 },
    statCard: { background: '#141B29', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 20, padding: '24px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
    statLeft: { display: 'flex', flexDirection: 'column' as const, gap: 6 },
    statLabel: { color: '#8F98A0', fontSize: 10, fontWeight: 800, letterSpacing: 1.5, textTransform: 'uppercase' as const },
    statVal: { color: '#fff', fontSize: 34, fontWeight: 900, lineHeight: 1 },
    statIcon: { width: 48, height: 48, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' },
    section: { display: 'flex', flexDirection: 'column' as const, gap: 20 },
    secHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
    secTitle: { color: '#fff', fontSize: 22, fontWeight: 900, margin: 0 },
    viewAll: { background: 'none', border: 'none', color: '#1F80E0', fontWeight: 700, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 },
    grid: { display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 14 },
  };

  const statsData = [
    { label: 'Movies', val: stats.movies, icon: Film, color: '#1F80E0', bg: 'rgba(31,128,224,0.1)' },
    { label: 'Members', val: stats.users, icon: Users, color: '#A855F7', bg: 'rgba(168,85,247,0.1)' },
    { label: 'Watchlists', val: stats.watchlist, icon: Clock, color: '#22C55E', bg: 'rgba(34,197,94,0.1)' },
    { label: 'Blocked', val: stats.blocked, icon: TrendingUp, color: '#F59E0B', bg: 'rgba(245,158,11,0.1)' },
  ];

  return (
    <div style={S.page}>
      {showModal && <AddMovieModal onClose={() => setShowModal(false)} onSave={fetchAll} />}

      {/* Hero */}
      <div style={S.hero}>
        <img src="https://image.tmdb.org/t/p/original/tmU7GeKVybMWFButWEGl2M4GeiP.jpg" style={S.heroImg} alt="Hero" />
        <div style={S.heroGrad} />
        <div style={S.heroContent}>
          <div style={S.tag}>PLATFORM STATUS · ONLINE</div>
          <h1 style={S.heroTitle}>Daawo<br /><span style={{ color: '#1F80E0' }}>Control Center</span></h1>
          <p style={S.heroSub}>Manage {stats.movies} movies and {stats.users} users from one powerful dashboard.</p>
          <div style={S.heroBtns}>
            <button style={S.btnWhite} onClick={() => setShowModal(true)}><Plus size={18} /> Add Movie</button>
            <button style={S.btnGhost}>View Activity</button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div style={S.statsRow}>
        {statsData.map(({ label, val, icon: Icon, color, bg }) => (
          <div key={label} style={S.statCard}>
            <div style={S.statLeft}>
              <span style={S.statLabel}>{label}</span>
              <span style={S.statVal}>{val}</span>
            </div>
            <div style={{ ...S.statIcon, background: bg }}><Icon size={24} color={color} /></div>
          </div>
        ))}
      </div>

      {/* Recent Movies */}
      <div style={S.section}>
        <div style={S.secHeader}>
          <h2 style={S.secTitle}>Recent Additions</h2>
          <button style={S.viewAll}>View All <ChevronRight size={16} /></button>
        </div>
        <div style={S.grid}>
          {recent.map(m => (
            <MovieCard key={m.id} m={m} onDelete={async id => {
              await supabase.from('movies').delete().eq('id', id);
              fetchAll();
            }} />
          ))}
          {recent.length === 0 && (
            <div style={{ gridColumn: '1/-1', padding: 60, textAlign: 'center', color: '#8F98A0' }}>
              No movies yet. Add your first one!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
