import React, { useState, useEffect } from 'react';
import { Search, ShieldOff, Shield, Trash2, Users as UsersIcon } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function UserList() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'blocked'>('all');

  useEffect(() => { fetch(); }, []);

  const fetch = async () => {
    setLoading(true);
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    setUsers(data || []);
    setLoading(false);
  };

  const toggleBlock = async (u: any) => {
    await supabase.from('profiles').update({ is_blocked: !u.is_blocked }).eq('id', u.id);
    fetch();
  };

  const deleteUser = async (id: string) => {
    if (confirm('Permanently delete this user?')) {
      await supabase.from('profiles').delete().eq('id', id);
      fetch();
    }
  };

  const filtered = users.filter(u => {
    const matchQ = (u.full_name || '').toLowerCase().includes(query.toLowerCase()) || (u.email || '').toLowerCase().includes(query.toLowerCase());
    if (filter === 'active') return matchQ && !u.is_blocked;
    if (filter === 'blocked') return matchQ && u.is_blocked;
    return matchQ;
  });

  const active = users.filter(u => !u.is_blocked).length;
  const blocked = users.filter(u => u.is_blocked).length;

  const S = {
    page: { display: 'flex', flexDirection: 'column' as const, gap: 32 },
    header: { display: 'flex', flexDirection: 'column' as const, gap: 6 },
    pageTitle: { color: '#fff', fontSize: 36, fontWeight: 900, margin: 0 },
    subtitle: { color: '#8F98A0', fontSize: 14 },
    statsRow: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 },
    statCard: { background: '#141B29', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 20, padding: '22px 24px', display: 'flex', alignItems: 'center', gap: 16 },
    statIcon: (bg: string) => ({ width: 44, height: 44, borderRadius: 12, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }),
    statLabel: { color: '#8F98A0', fontSize: 11, fontWeight: 700, letterSpacing: 1 },
    statVal: { color: '#fff', fontSize: 28, fontWeight: 900, lineHeight: 1 },
    toolbar: { display: 'flex', alignItems: 'center', gap: 16 },
    searchBox: { background: '#141B29', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14, padding: '12px 18px', display: 'flex', alignItems: 'center', gap: 10, flex: 1 },
    searchInput: { background: 'none', border: 'none', outline: 'none', color: '#fff', fontSize: 14, flex: 1 },
    filters: { display: 'flex', gap: 8 },
    filterBtn: (active: boolean) => ({ background: active ? '#1F80E0' : '#141B29', border: `1px solid ${active ? '#1F80E0' : 'rgba(255,255,255,0.06)'}`, borderRadius: 10, padding: '9px 18px', color: active ? '#fff' : '#8F98A0', fontWeight: 700, fontSize: 12, cursor: 'pointer' }),
    table: { background: '#141B29', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 20, overflow: 'hidden' },
    thead: { background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.05)' },
    th: { color: '#8F98A0', fontSize: 10, fontWeight: 800, letterSpacing: 1.5, textTransform: 'uppercase' as const, padding: '14px 20px', textAlign: 'left' as const },
    td: { padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.03)' },
    avatar: { width: 38, height: 38, borderRadius: '50%', objectFit: 'cover' as const },
    nameBlock: { display: 'flex', flexDirection: 'column' as const, gap: 2 },
    name: { color: '#fff', fontSize: 14, fontWeight: 700 },
    email: { color: '#8F98A0', fontSize: 12 },
    badge: (blocked: boolean) => ({ display: 'inline-block', padding: '4px 10px', borderRadius: 99, fontSize: 10, fontWeight: 800, letterSpacing: 0.5, background: blocked ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)', color: blocked ? '#f87171' : '#4ade80', border: `1px solid ${blocked ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)'}` }),
    actions: { display: 'flex', gap: 8 },
    actionBtn: (danger: boolean) => ({ background: danger ? 'rgba(239,68,68,0.08)' : 'rgba(31,128,224,0.08)', border: `1px solid ${danger ? 'rgba(239,68,68,0.15)' : 'rgba(31,128,224,0.15)'}`, borderRadius: 10, padding: '7px 14px', color: danger ? '#f87171' : '#60a5fa', fontWeight: 700, fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }),
    empty: { padding: '60px 0', textAlign: 'center' as const, color: '#8F98A0' },
  };

  return (
    <div style={S.page}>
      <div style={S.header}>
        <h1 style={S.pageTitle}>User Management</h1>
        <p style={S.subtitle}>Control and monitor all platform subscribers.</p>
      </div>

      {/* Summary Cards */}
      <div style={S.statsRow}>
        {[
          { label: 'Total Users', val: users.length, color: '#1F80E0', bg: 'rgba(31,128,224,0.1)' },
          { label: 'Active', val: active, color: '#22C55E', bg: 'rgba(34,197,94,0.1)' },
          { label: 'Blocked', val: blocked, color: '#EF4444', bg: 'rgba(239,68,68,0.1)' },
        ].map(({ label, val, color, bg }) => (
          <div key={label} style={S.statCard}>
            <div style={S.statIcon(bg)}><UsersIcon size={20} color={color} /></div>
            <div>
              <p style={{ ...S.statLabel, marginBottom: 4 }}>{label}</p>
              <p style={S.statVal}>{val}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div style={S.toolbar}>
        <div style={S.searchBox}>
          <Search size={16} color="#8F98A0" />
          <input style={S.searchInput} placeholder="Search users..." value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <div style={S.filters}>
          {(['all', 'active', 'blocked'] as const).map(f => (
            <button key={f} style={S.filterBtn(filter === f)} onClick={() => setFilter(f)}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div style={S.table}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead style={S.thead}>
            <tr>
              {['User', 'Email', 'Joined', 'Status', 'Actions'].map(h => (
                <th key={h} style={S.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ ...S.td, ...S.empty }}>Loading users...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={5} style={{ ...S.td, ...S.empty }}>No users found.</td></tr>
            ) : (
              filtered.map(u => (
                <tr key={u.id} style={{ transition: 'background 0.15s' }}>
                  <td style={S.td}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <img src={u.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.full_name || u.email || 'U')}&background=1F80E0&color=fff`} style={S.avatar} />
                      <span style={S.name}>{u.full_name || 'Anonymous'}</span>
                    </div>
                  </td>
                  <td style={S.td}><span style={{ color: '#8F98A0', fontSize: 13 }}>{u.email}</span></td>
                  <td style={S.td}><span style={{ color: '#8F98A0', fontSize: 12 }}>{u.created_at ? new Date(u.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</span></td>
                  <td style={S.td}><span style={S.badge(u.is_blocked)}>{u.is_blocked ? 'BLOCKED' : 'ACTIVE'}</span></td>
                  <td style={S.td}>
                    <div style={S.actions}>
                      <button style={S.actionBtn(u.is_blocked)} onClick={() => toggleBlock(u)}>
                        {u.is_blocked ? <Shield size={14} /> : <ShieldOff size={14} />}
                        {u.is_blocked ? 'Unblock' : 'Block'}
                      </button>
                      <button style={S.actionBtn(true)} onClick={() => deleteUser(u.id)}>
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
