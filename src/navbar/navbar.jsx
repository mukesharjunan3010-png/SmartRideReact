import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Navbar({ user, onLogout }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const go = (path) => { setOpen(false); navigate(path); };

  const itemStyle = { display: 'flex', alignItems: 'center', gap: '0.6rem', width: '100%', padding: '0.7rem 1rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, textAlign: 'left' };

  return (
    <header className="navbar">
      <div className="brand" style={{ cursor: 'pointer' }} onClick={() => navigate(user.isLoggedIn ? '/home' : '/')}>
        <div className="brand-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8C2.1 10.8 2 11 2 11.2V16c0 .6.4 1 1 1h2"></path>
            <circle cx="7" cy="17" r="2"></circle>
            <path d="M9 17h6"></path>
            <circle cx="17" cy="17" r="2"></circle>
          </svg>
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span className="brand-title">SmartRide</span>
          </div>
          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 500 }}>Smart Car & Bike Booking</div>
        </div>
      </div>

      {user.isLoggedIn && (
        <div ref={menuRef} style={{ position: 'relative' }}>
          <button onClick={() => setOpen(!open)} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', background: 'none', border: 'none', cursor: 'pointer' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>{user.name}</span>
            <span style={{ width: '38px', height: '38px', borderRadius: '50%', background: '#2563eb', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1rem' }}>
              {user.name.charAt(0).toUpperCase()}
            </span>
          </button>
          {open && (
            <div style={{ position: 'absolute', right: 0, top: '120%', minWidth: '210px', background: '#fff', border: '1px solid var(--border)', borderRadius: '12px', boxShadow: 'var(--shadow-lg)', overflow: 'hidden', zIndex: 2000 }}>
              <div style={{ padding: '0.8rem 1rem', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>{user.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user.email}</div>
              </div>
              <button style={itemStyle} onClick={() => go('/profile')}>👤 My Profile</button>
              <button style={itemStyle} onClick={() => go('/history')}>📋 Ride History</button>
              <button style={itemStyle} onClick={() => go('/settings')}>⚙️ Settings</button>
              <button style={{ ...itemStyle, color: '#dc2626', borderTop: '1px solid var(--border)' }} onClick={() => { setOpen(false); onLogout(); }}>🚪 Logout</button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
