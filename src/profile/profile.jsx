import React from 'react';

export default function Profile({ user, rides = 0, onBack }) {
  const row = { display: 'flex', justifyContent: 'space-between', padding: '0.85rem 0', borderBottom: '1px solid var(--border)' };
  return (
    <div className="card" style={{ maxWidth: '560px', margin: '2rem auto' }}>
      <div className="card-header">
        <div className="card-title"><span>👤</span><span>My Profile</span></div>
      </div>
      <div className="card-body">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: '#2563eb', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', fontWeight: 800 }}>
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <div style={{ fontWeight: 900, fontSize: '1.3rem' }}>{user.name}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>SmartRide Member</div>
          </div>
        </div>
        <div style={row}><span style={{ color: 'var(--text-muted)' }}>Email</span><strong>{user.email}</strong></div>
        <div style={row}><span style={{ color: 'var(--text-muted)' }}>Mobile</span><strong>{user.phone || '—'}</strong></div>
        <div style={row}><span style={{ color: 'var(--text-muted)' }}>Completed Rides</span><strong>{rides}</strong></div>
        <div className="page-nav-bar">
          <button className="btn btn-outline" onClick={onBack}>⬅ Back to Home</button>
        </div>
      </div>
    </div>
  );
}
