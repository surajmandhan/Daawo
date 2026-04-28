import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Film, Users, LogOut } from 'lucide-react';

const links = [
  { to: '/', icon: Home, label: 'Home', end: true },
  { to: '/movies', icon: Film, label: 'Movies', end: false },
  { to: '/users', icon: Users, label: 'Users', end: false },
];

export default function SideNav({ onLogout }: { onLogout: () => void }) {
  return (
    <aside style={{ width: 80, minHeight: '100vh', background: '#030B17', borderRight: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '28px 0', position: 'sticky', top: 0, zIndex: 50 }}>
      <div style={{ marginBottom: 36, width: 42, height: 42, background: '#1F80E0', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Film size={22} color="white" />
      </div>
      <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
        {links.map(({ to, icon: Icon, label, end }) => (
          <NavLink key={to} to={to} end={end} style={({ isActive }) => ({
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
            padding: '14px 0', width: '100%', textDecoration: 'none',
            color: isActive ? '#1F80E0' : '#8F98A0',
            background: isActive ? 'rgba(31,128,224,0.08)' : 'transparent',
            transition: 'all 0.2s',
          })}>
            <Icon size={22} />
            <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase' }}>{label}</span>
          </NavLink>
        ))}
      </nav>
      <button onClick={onLogout} style={{ background: 'none', border: 'none', color: '#8F98A0', cursor: 'pointer', padding: 12 }}>
        <LogOut size={22} />
      </button>
    </aside>
  );
}
