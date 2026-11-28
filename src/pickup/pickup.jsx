import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const POPULAR_DESTINATIONS = [
  { name: 'Chennai Central Railway Station', short: 'Central Stn', dist: 5.2 },
  { name: 'Chennai International Airport, Terminal 1', short: 'Airport T1', dist: 14.8 },
  { name: 'Marina Beach Promenade', short: 'Marina Beach', dist: 6.4 },
  { name: 'TIDEL Park, OMR Tech Corridor', short: 'OMR IT Park', dist: 11.5 },
  { name: 'Phoenix MarketCity Mall, Velachery', short: 'Phoenix Mall', dist: 9.1 },
  { name: 'T. Nagar Shopping Hub', short: 'T. Nagar', dist: 4.8 },
];

const drawRouteMap = (canvas) => {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = (canvas.width = canvas.parentElement.clientWidth * (window.devicePixelRatio || 1));
  const h = (canvas.height = canvas.parentElement.clientHeight * (window.devicePixelRatio || 1));

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 14;
  for (let x = 60; x < w; x += 140) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 60; y < h; y += 110) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

  ctx.fillStyle = '#dcfce7';
  ctx.fillRect(80, 80, 110, 80);
  ctx.fillRect(260, 80, 140, 80);

  const pX = w * 0.2, pY = h * 0.72, dX = w * 0.8, dY = h * 0.28;
  const midX = (pX + dX) / 2, midY = (pY + dY) / 2 - 40;

  ctx.strokeStyle = 'rgba(37, 99, 235, 0.25)';
  ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(pX, pY); ctx.quadraticCurveTo(midX, midY, dX, dY); ctx.stroke();

  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(pX, pY); ctx.quadraticCurveTo(midX, midY, dX, dY); ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#10b981';
  ctx.beginPath(); ctx.arc(pX, pY, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#065f46';
  ctx.font = 'bold 11px system-ui';
  ctx.fillText('🟢 Pickup', pX - 25, pY + 22);

  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.arc(dX, dY, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#991b1b';
  ctx.font = 'bold 11px system-ui';
  ctx.fillText('🔴 Drop', dX - 20, dY - 14);
};

export default function Pickup({
  pickup, drop, setPickup, setDrop,
  distanceKm, setDistanceKm, durationMins, setDurationMins,
  showToast = () => {}, onBack, onNext,
}) {
  const navigate = useNavigate();
  const searchCanvasRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => drawRouteMap(searchCanvasRef.current), 50);
    return () => clearTimeout(t);
  }, [pickup, drop]);

  const handleBackClick = () => {
    if (typeof onBack === 'function') {
      onBack();
    } else {
      navigate(-1);
    }
  };

  const handleConfirmRoute = () => {
    const activePickup = pickup?.trim() || 'My Current Location (GPS Pin)';
    if (!pickup?.trim()) {
      setPickup(activePickup);
    }

    if (!drop?.trim()) {
      alert('⚠️ Please select or enter a Destination!');
      return;
    }

    showToast('✅ Route Confirmed', `Heading to ${drop}`);

    if (typeof onNext === 'function') {
      onNext();
    } else {
      navigate('/booking');
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title"><span>📍</span><span>Pickup & Destination</span></div>
      </div>
      <div className="card-body">
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginBottom: '1.25rem' }}>
          Enter your pickup location and destination.
        </p>

        <div className="route-selector-box">
          <div className="input-row">
            <span style={{ color: '#10b981', fontSize: '1.25rem' }}>🟢</span>
            <input
              type="text"
              placeholder="Enter Pickup Location"
              value={pickup}
              onChange={(e) => setPickup(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setPickup('My Current Location (GPS Pin)');
                showToast('📍 GPS Located', 'Pickup set to your current spot');
              }}
            >
              🎯 Auto-Locate
            </button>
          </div>

          <button
            type="button"
            className="swap-btn"
            onClick={() => { const temp = pickup; setPickup(drop); setDrop(temp); }}
            title="Swap Locations"
          >
            ⇅
          </button>

          <div className="input-row">
            <span style={{ color: '#ef4444', fontSize: '1.25rem' }}>🔴</span>
            <input
              type="text"
              placeholder="Enter Destination"
              value={drop}
              onChange={(e) => setDrop(e.target.value)}
            />
          </div>
        </div>

        <div style={{ marginTop: '1.25rem' }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--dark)', marginBottom: '0.5rem' }}>
            Popular Destinations:
          </div>
          <div className="popular-chips">
            {POPULAR_DESTINATIONS.map((p, idx) => (
              <span
                key={idx}
                className="chip"
                onClick={() => {
                  setDrop(p.name);
                  setDistanceKm(p.dist);
                  setDurationMins(Math.round(p.dist * 2.2));
                  showToast('📍 Selected', p.name);
                }}
              >
                📍 {p.short}
              </span>
            ))}
          </div>
        </div>

        <div style={{ marginTop: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Route Map Preview:</span>
            <span className="badge badge-success">
              {pickup && drop ? `Distance: ${distanceKm} km • ~${durationMins} mins` : 'Enter locations to preview route'}
            </span>
          </div>
          <div className="map-canvas-container"><canvas ref={searchCanvasRef}></canvas></div>
        </div>

        <div
          className="page-nav-bar"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            marginTop: '1.5rem',
            paddingTop: '1rem',
            borderTop: '1px solid #e5e7eb',
          }}
        >
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleBackClick}
            style={{
              padding: '10px 18px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            <span>⬅ Back</span>
          </button>

          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={handleConfirmRoute}
            style={{
              padding: '10px 22px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            <span>Next</span>
            <span>➔</span>
          </button>
        </div>
      </div>
    </div>
  );
}