import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';

const STAGE_PROGRESS = [0.25, 0.5, 0.75, 1.0];

const drawTrackingMap = (canvas, rideStage, vehicleIcon) => {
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

  const safeStage = Math.min(Math.max(Number(rideStage) || 0, 0), 3);
  const t = STAGE_PROGRESS[safeStage];

  const carX = Math.pow(1 - t, 2) * pX + 2 * (1 - t) * t * midX + Math.pow(t, 2) * dX;
  const carY = Math.pow(1 - t, 2) * pY + 2 * (1 - t) * t * midY + Math.pow(t, 2) * dY;

  ctx.fillStyle = 'rgba(37, 99, 235, 0.3)';
  ctx.beginPath(); ctx.arc(carX, carY, 18, 0, Math.PI * 2); ctx.fill();
  ctx.font = '22px sans-serif';
  ctx.fillText(vehicleIcon || '🚗', carX - 11, carY + 8);
};

export default function RideStatus({
  activeRide,
  rideStage = 0,
  setRideStage = () => {},
  showToast = () => {},
  onComplete = () => {},
  onCancel = () => {},
  onRideUpdate = () => {},
  onNext,
}) {
  const navigate = useNavigate();
  const trackingCanvasRef = useRef(null);

  useEffect(() => {
    if (!activeRide) return;
    const t = setTimeout(() => drawTrackingMap(trackingCanvasRef.current, rideStage, activeRide.vehicleIcon), 50);
    return () => clearTimeout(t);
  }, [rideStage, activeRide]);

  if (!activeRide) return null;

  const safeStage = Math.min(Math.max(Number(rideStage) || 0, 0), 3);
  const ratio = STAGE_PROGRESS[safeStage];
  const totalDistance = Number(activeRide.distance) || 10;
  const coveredKm = (totalDistance * ratio).toFixed(1);
  const remainingKm = Math.max(0, totalDistance - Number(coveredKm)).toFixed(1);
  const etaMins = Math.max(1, Math.round(totalDistance * 2.2 * (1 - ratio)));

  const advanceStage = async () => {
    if (safeStage >= 3) return;
    const next = safeStage + 1;
    try {
      const updated = await api.setRideStage(activeRide.id, next);
      setRideStage(next);
      onRideUpdate(updated);
      if (next === 1) showToast('📍 Driver Arrived', 'Driver reached pickup. Share OTP: ' + activeRide.otp);
      if (next === 2) showToast('🚀 Trip Started', 'Driving to destination!');
      if (next === 3) {
        showToast('🏁 Safe Arrival', `Ride complete! Total fare ₹${Number(activeRide.fare).toFixed(2)}.`);
        onComplete(updated);
      }
    } catch (err) {
      showToast('❌ Could not update ride', err.message);
    }
  };

  const cancelRide = async () => {
    if (!window.confirm('⚠️ Are you sure you want to cancel this ride?')) return;
    try {
      const cancelled = await api.cancelRide(activeRide.id);
      setRideStage(0);
      showToast('❌ Cancelled', 'Your ride has been cancelled.');
      onCancel(cancelled);
    } catch (err) {
      showToast('❌ Could not cancel ride', err.message);
    }
  };

  const handleNextPage = () => {
    if (safeStage < 3) {
      showToast('⏳ Ride in progress', 'Complete the ride before going to payment.');
      return;
    }
    if (typeof onNext === 'function') {
      onNext();
    } else {
      navigate('/payment');
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title"><span>📡</span><span>Ride Status & Live Tracking</span></div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <span className="badge badge-success">Live Ride Active</span>
          <button type="button" className="btn btn-danger btn-sm" onClick={cancelRide}>❌ Cancel Ride</button>
        </div>
      </div>

      <div className="card-body">
        <div className="tracking-stepper">
          <div className="tracking-stepper-line">
            <div className="tracking-stepper-progress" style={{ width: `${(safeStage + 1) * 25}%` }}></div>
          </div>
          {['Driver Assigned', 'Driver Arrived', 'Trip Started', 'Ride Completed'].map((title, idx) => (
            <div key={idx} className={`t-node ${safeStage === idx ? 'active' : safeStage > idx ? 'completed' : ''}`}>
              <div className="t-circle">{idx + 1}</div>
              <span className="t-label">{title}</span>
            </div>
          ))}
        </div>

        <div style={{ background: '#f8fafc', border: '1px solid var(--border)', borderRadius: '12px', padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Live State:</div>
            <div style={{ fontWeight: 900, fontSize: '1.25rem' }}>
              {['Driver Assigned & On The Way', 'Driver Arrived at Pickup Point', 'Trip Started – Driving to Destination', 'Ride Completed Safely!'][safeStage]}
            </div>
          </div>
          <div className="otp-box-large"><span>Ride OTP:</span><span>{activeRide.otp}</span></div>
        </div>

        {/* Rider Distance Tracking */}
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '1rem 1.25rem', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '0.92rem', marginBottom: '0.5rem' }}>
            <span>Rider Covered: {coveredKm} km</span>
            <span style={{ color: '#1d5be6' }}>Remaining: {remainingKm} km / {totalDistance} km (~{etaMins} mins)</span>
          </div>
          <div style={{ width: '100%', height: '9px', background: '#dbeafe', borderRadius: '999px', overflow: 'hidden' }}>
            <div
              style={{
                width: `${Math.round(ratio * 100)}%`,
                height: '100%',
                background: '#1d5be6',
                transition: 'width 0.3s ease',
              }}
            />
          </div>
        </div>

        <div className="driver-card">
          <div className="driver-profile">
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#2563eb', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>
              {activeRide.vehicleIcon || '🚗'}
            </div>
            <div>
              <h4 style={{ fontSize: '1.15rem', fontWeight: 800 }}>{activeRide.driverName}</h4>
              <div style={{ color: '#f59e0b', fontWeight: 700, fontSize: '0.85rem' }}>★ 4.9 (1,480 rides)</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{activeRide.driverVehicle}</div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
            <div className="vehicle-plate-badge">{activeRide.driverPlate}</div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => alert(`Calling ${activeRide.driverName}...`)}>📞 Call</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => alert(`Chat with ${activeRide.driverName}`)}>💬 Chat</button>
            </div>
          </div>
        </div>

        <div style={{ marginTop: '1.5rem' }}>
          <div className="map-canvas-container"><canvas ref={trackingCanvasRef}></canvas></div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fffbeb', border: '1px solid #fef3c7', padding: '1rem', borderRadius: '12px', marginTop: '1.5rem' }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#92400e' }}>Ride Progression Simulation:</div>
            <div style={{ fontSize: '0.8rem', color: '#b45309' }}>Advance stage to complete ride</div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            {safeStage < 3 && (
              <button type="button" className="btn btn-outline btn-sm" onClick={advanceStage}>
                ⏩ Next: {['Arrive', 'Start Trip', 'Complete Ride'][safeStage]}
              </button>
            )}
            <button type="button" className="btn btn-danger btn-sm" onClick={() => alert('🚨 SOS Emergency broadcasted!')}>🚨 SOS</button>
          </div>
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
            borderTop: '1px solid var(--border)',
          }}
        >
          <button type="button" className="btn btn-outline" onClick={cancelRide}>
            <span>❌ Cancel Ride</span>
          </button>

          <button
            type="button"
            onClick={handleNextPage}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 22px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#1d5be6',
              color: '#ffffff',
              fontSize: '1rem',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(29, 91, 230, 0.25)',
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