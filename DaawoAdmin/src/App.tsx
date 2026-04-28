import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Film } from 'lucide-react';
import SideNav from './components/SideNav';
import Dashboard from './pages/Dashboard';
import Movies from './pages/Movies';
import UserList from './pages/UserList';
import './index.css';

/* ─── Splash ─── */
function Splash({ onDone }: { onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, 1600); return () => clearTimeout(t); }, [onDone]);
  return (
    <motion.div exit={{ opacity: 0 }} transition={{ duration: 0.5 }}
      style={{ position: 'fixed', inset: 0, background: '#030B17', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 24, zIndex: 999 }}>
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.6, ease: 'easeOut' }}>
        <div style={{ width: 72, height: 72, background: '#1F80E0', borderRadius: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 60px rgba(31,128,224,0.4)', marginBottom: 16, margin: '0 auto 20px' }}>
          <Film size={36} color="white" />
        </div>
        <h1 style={{ color: '#fff', fontSize: 36, fontWeight: 900, letterSpacing: -1, textAlign: 'center', margin: 0 }}>DAAWO</h1>
        <p style={{ color: '#8F98A0', fontSize: 12, fontWeight: 700, letterSpacing: 4, textAlign: 'center', marginTop: 6 }}>ADMIN CONTROL CENTER</p>
      </motion.div>
      <div style={{ display: 'flex', gap: 6 }}>
        {[0, 1, 2].map(i => (
          <motion.div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: '#1F80E0' }}
            animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }} />
        ))}
      </div>
    </motion.div>
  );
}

/* ─── Login ─── */
function Login({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email === 'suraj@gmail.com' && pass === 'Suraj@1234') { localStorage.setItem('da_admin', '1'); onLogin(); }
    else setErr('Invalid credentials.');
  };
  return (
    <div style={{ minHeight: '100vh', background: '#030B17', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: '-20%', right: '-10%', width: 700, height: 700, background: 'radial-gradient(circle, rgba(31,128,224,0.12), transparent 70%)', pointerEvents: 'none' }} />
      <motion.form initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} onSubmit={submit}
        style={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 28, padding: '0 24px', position: 'relative', zIndex: 1 }}>
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ width: 56, height: 56, background: '#1F80E0', borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px', boxShadow: '0 0 40px rgba(31,128,224,0.3)' }}>
            <Film size={28} color="white" />
          </div>
          <h1 style={{ color: '#fff', fontSize: 28, fontWeight: 900, margin: 0 }}>Admin Portal</h1>
          <p style={{ color: '#8F98A0', fontSize: 14 }}>Sign in to manage Daawo Platform</p>
        </div>
        {err && <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 12, padding: '12px 16px', color: '#f87171', fontSize: 13, fontWeight: 600, textAlign: 'center' }}>{err}</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <input type="email" placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} required
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14, padding: '15px 18px', color: '#fff', fontSize: 14, outline: 'none' }} />
          <input type="password" placeholder="Password" value={pass} onChange={e => setPass(e.target.value)} required
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14, padding: '15px 18px', color: '#fff', fontSize: 14, outline: 'none' }} />
        </div>
        <button type="submit" style={{ background: '#1F80E0', border: 'none', borderRadius: 14, padding: '16px 0', color: '#fff', fontWeight: 900, fontSize: 15, cursor: 'pointer', letterSpacing: 0.5, boxShadow: '0 8px 24px rgba(31,128,224,0.3)' }}>
          SIGN IN
        </button>
      </motion.form>
    </div>
  );
}

/* ─── App Shell ─── */
function AppShell({ onLogout }: { onLogout: () => void }) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#030B17' }}>
      <SideNav onLogout={onLogout} />
      <main style={{ flex: 1, padding: '40px 48px', overflowY: 'auto', maxWidth: 1400 }}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/movies" element={<Movies />} />
          <Route path="/users" element={<UserList />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

/* ─── Root ─── */
export default function App() {
  const [splash, setSplash] = useState(true);
  const [auth, setAuth] = useState(() => localStorage.getItem('da_admin') === '1');

  return (
    <AnimatePresence mode="wait">
      {splash ? (
        <Splash key="splash" onDone={() => setSplash(false)} />
      ) : !auth ? (
        <motion.div key="login" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Login onLogin={() => setAuth(true)} />
        </motion.div>
      ) : (
        <motion.div key="app" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ minHeight: '100vh' }}>
          <BrowserRouter>
            <AppShell onLogout={() => { localStorage.removeItem('da_admin'); setAuth(false); }} />
          </BrowserRouter>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
