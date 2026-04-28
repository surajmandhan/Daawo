import React from 'react';
import { Play, Trash2 } from 'lucide-react';

export default function MovieCard({ m, onDelete }: { m: any; onDelete: (id: number) => void }) {
  return (
    <div style={{ position: 'relative', aspectRatio: '2/3', borderRadius: 14, overflow: 'hidden', background: '#0F172A', cursor: 'pointer' }}
      className="movie-card-hover">
      <img
        src={m.poster_path ? `https://image.tmdb.org/t/p/w400${m.poster_path}` : 'https://via.placeholder.com/200x300'}
        alt={m.title}
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      />
      <div className="movie-card-overlay" style={{
        position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.4) 50%, transparent 100%)',
        display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: 12, gap: 8, opacity: 0, transition: 'opacity 0.25s'
      }}>
        <p style={{ color: '#fff', fontSize: 12, fontWeight: 700, margin: 0, lineHeight: 1.3 }}>{m.title}</p>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {m.youtube_url
            ? <div style={{ background: '#1F80E0', borderRadius: 8, padding: '5px 8px', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Play size={11} fill="white" color="white" />
                <span style={{ color: '#fff', fontSize: 9, fontWeight: 800 }}>PLAYABLE</span>
              </div>
            : <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '5px 8px' }}>
                <span style={{ color: '#f87171', fontSize: 9, fontWeight: 800 }}>NO URL</span>
              </div>
          }
          <button onClick={e => { e.stopPropagation(); onDelete(m.id); }}
            style={{ background: 'rgba(239,68,68,0.9)', border: 'none', borderRadius: 8, width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <Trash2 size={13} color="white" />
          </button>
        </div>
      </div>
      {!m.youtube_url && (
        <div style={{ position: 'absolute', top: 8, left: 8, background: 'rgba(239,68,68,0.85)', borderRadius: 6, padding: '3px 7px' }}>
          <span style={{ color: '#fff', fontSize: 8, fontWeight: 900, letterSpacing: 0.5 }}>NO URL</span>
        </div>
      )}
    </div>
  );
}
