import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, money } from '../api';

// ---------------------------------------------------------
// Fallback vehicle list (used only if the API is not reachable).
// Live prices / vehicles come from Django: GET /api/vehicles/
// ---------------------------------------------------------
export const VEHICLES = [
  { id: 'bike', name: 'Moto Bike', icon: '🏍️', baseRate: 25, perKm: 9, capacity: '1 Rider', eta: '2 mins away', tag: 'Fastest' },
  { id: 'auto', name: 'Auto Rickshaw', icon: '🛺', baseRate: 35, perKm: 13, capacity: '3 Passengers', eta: '3 mins away', tag: 'Popular' },
  { id: 'mini', name: 'Economy Mini', icon: '🚗', baseRate: 50, perKm: 16, capacity: '4 Passengers', eta: '4 mins away', tag: 'Best Value' },
  { id: 'sedan', name: 'Prime Sedan', icon: '🚘', baseRate: 80, perKm: 20, capacity: '4 Passengers', eta: '5 mins away', tag: 'Comfort AC' },
  { id: 'suv', name: 'Spacious SUV', icon: '🚙', baseRate: 120, perKm: 25, capacity: '6 Passengers', eta: '7 mins away', tag: 'XL Group' },
];

// API vehicle (snake_case from Django) -> UI vehicle
export const mapApiVehicle = (v) => ({
  id: v.code,
  name: v.name,
  icon: v.icon,
  baseRate: Number(v.base_rate),
  perKm: Number(v.per_km),
  capacity: v.capacity,
  eta: v.eta_text,
  tag: v.tag,
  estimatedFare: v.estimatedFare,
  breakdown: v.fareBreakdown,
});

// Local fare calculation – only used when the API is down
const localBreakdown = (v, km) => {
  const distanceFare = Math.round(km * v.perKm);
  const total = v.baseRate + distanceFare + 10;
  return {
    baseFare: v.baseRate, distanceFare, platformFee: 10,
    discountAmount: 0, totalFare: total, promoCode: '', promoMessage: '',
  };
};

/**
 * Booking page (Vehicle selection + Promo + Fare + Payment mode + Confirm Booking)
 * Fares are calculated by the Django backend and the ride is saved in the database.
 */
export default function BookRide({
  pickup,
  drop,
  distanceKm,
  durationMins,
  onBack,
  onBooked,
  showToast = () => {},
}) {
  const navigate = useNavigate();

  const numericDistance = Number(distanceKm) || 0;

  const [vehicles, setVehicles] = useState(VEHICLES);
  const [apiOnline, setApiOnline] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState('mini');
  const [paymentMode, setPaymentMode] = useState('CASH');
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [promoMessage, setPromoMessage] = useState('');
  const [promoOk, setPromoOk] = useState(false);
  const [booking, setBooking] = useState(false);

  // Load vehicles + fares from the backend
  const loadVehicles = async (promo = '') => {
    const list = await api.getVehicles({ distanceKm: numericDistance, promoCode: promo });
    setVehicles(list.map(mapApiVehicle));
    setApiOnline(true);
    return list;
  };

  useEffect(() => {
    loadVehicles(appliedPromo).catch(() => setApiOnline(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numericDistance]);

  // Default payment method comes from user's saved settings
  useEffect(() => {
    api.getSettings()
      .then((s) => s?.defaultPay && setPaymentMode(s.defaultPay))
      .catch(() => {});
  }, []);

  const vehicle = vehicles.find((v) => v.id === selectedVehicle) || vehicles[0];
  const breakdown = vehicle.breakdown || localBreakdown(vehicle, numericDistance);

  // --- Promo Coupon (validated by backend) ---
  const applyPromo = async () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) {
      setAppliedPromo('');
      setPromoMessage('');
      setPromoOk(false);
      loadVehicles('').catch(() => {});
      return;
    }
    try {
      const list = await loadVehicles(code);
      const bd = list[0]?.fareBreakdown;
      const valid = !!bd?.promoCode;
      setAppliedPromo(valid ? bd.promoCode : '');
      setPromoOk(valid);
      setPromoMessage(`${valid ? '🎉' : '❌'} ${bd?.promoMessage || 'Invalid coupon code.'}`);
    } catch (err) {
      setPromoOk(false);
      setPromoMessage(`❌ ${err.message}`);
    }
  };

  const handleBackClick = () => {
    if (typeof onBack === 'function') onBack();
    else navigate(-1);
  };

  // --- Book Ride -> POST /api/rides/ ---
  const handleBookRide = async () => {
    if (booking) return;
    setBooking(true);
    try {
      const ride = await api.createRide({
        pickup: pickup || 'My Current Location (GPS Pin)',
        drop: drop || 'Selected Destination',
        vehicleId: selectedVehicle,
        distanceKm: numericDistance,
        durationMins: durationMins || undefined,
        paymentMode,
        promoCode: appliedPromo,
      });
      showToast('🚗 Booking Confirmed', `Driver ${ride.driverName} assigned!`);
      if (typeof onBooked === 'function') onBooked(ride);
      else navigate('/tracking');
    } catch (err) {
      showToast('❌ Booking failed', err.message);
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title">
          <span>🚗</span>
          <span>Book a Ride – Vehicle & Fare</span>
        </div>
        {!apiOnline && <span className="badge badge-warning">Offline estimate</span>}
      </div>
      <div className="card-body">
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginBottom: '1.25rem' }}>
          Choose your vehicle, review the guaranteed fare, and book your ride.
        </p>

        <div style={{ fontWeight: 800, fontSize: '1rem', marginBottom: '0.75rem', color: 'var(--dark)' }}>
          Select Ride Type:
        </div>
        <div className="vehicle-grid-large">
          {vehicles.map((v) => (
            <div
              key={v.id}
              className={`vehicle-card-item ${selectedVehicle === v.id ? 'active' : ''}`}
              onClick={() => setSelectedVehicle(v.id)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="v-icon-large">{v.icon}</span>
                <span className={`badge ${selectedVehicle === v.id ? 'badge-primary' : 'badge-warning'}`}>
                  {v.tag}
                </span>
              </div>
              <div>
                <div className="v-name">{v.name}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {v.capacity} • {v.eta}
                </div>
              </div>
              <div className="v-fare">
                ₹{v.estimatedFare ? Math.round(Number(v.estimatedFare)) : localBreakdown(v, numericDistance).totalFare}
              </div>
            </div>
          ))}
        </div>

        {/* Coupon Box */}
        <div
          style={{
            marginTop: '1.5rem',
            background: '#f8fafc',
            border: '1px solid var(--border)',
            borderRadius: '12px',
            padding: '1.25rem',
          }}
        >
          <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.5rem' }}>
            Have a Promo Coupon?
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <input
              type="text"
              className="form-control"
              placeholder="Enter promo coupon (e.g. SMART50)"
              style={{ maxWidth: '320px', textTransform: 'uppercase', fontWeight: 700 }}
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
            />
            <button type="button" className="btn btn-outline" onClick={applyPromo}>
              Apply Coupon
            </button>
          </div>
          {promoMessage && (
            <div style={{ fontSize: '0.8rem', marginTop: '0.5rem', color: promoOk ? '#059669' : '#dc2626', fontWeight: 600 }}>
              {promoMessage}
            </div>
          )}
        </div>

        {/* Dynamic Fare Card */}
        <div
          style={{
            marginTop: '1.5rem',
            background: '#ffffff',
            border: '2px solid var(--border)',
            borderRadius: '12px',
            padding: '1.5rem',
          }}
        >
          <div
            style={{
              fontWeight: 800,
              fontSize: '1.1rem',
              color: 'var(--dark)',
              borderBottom: '1px solid var(--border)',
              paddingBottom: '0.75rem',
              marginBottom: '1rem',
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <span>Fare Calculation Summary</span>
            <span style={{ color: 'var(--primary)' }}>{numericDistance} km Trip</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.95rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
              <span>Base Fare ({vehicle.name})</span>
              <span>₹{money(breakdown.baseFare)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
              <span>Distance Rate ({numericDistance} km)</span>
              <span>₹{money(breakdown.distanceFare)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
              <span>Platform Fee & Taxes</span>
              <span>₹{money(breakdown.platformFee)}</span>
            </div>
            {Number(breakdown.discountAmount) > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#10b981', fontWeight: 700 }}>
                <span>Promo Discount ({breakdown.promoCode})</span>
                <span>-₹{money(breakdown.discountAmount)}</span>
              </div>
            )}
            <div
              style={{
                borderTop: '2px dashed var(--border)',
                paddingTop: '0.75rem',
                marginTop: '0.5rem',
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '1.35rem',
                fontWeight: 900,
              }}
            >
              <span>Total Guaranteed Fare</span>
              <span style={{ color: 'var(--primary)' }}>₹{money(breakdown.totalFare)}</span>
            </div>
          </div>
        </div>

        {/* Payment Method */}
        <div style={{ marginTop: '1.5rem' }}>
          <div style={{ fontWeight: 800, fontSize: '1rem', marginBottom: '0.5rem' }}>
            Payment Method:
          </div>
          <div className="pay-grid">
            <div
              className={`pay-card ${paymentMode === 'CASH' ? 'active' : ''}`}
              onClick={() => setPaymentMode('CASH')}
            >
              <span style={{ fontSize: '2rem' }}>💵</span>
              <span style={{ fontWeight: 800, fontSize: '1rem' }}>Cash on Hand</span>
              <span style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 700 }}>
                Pay Driver Directly
              </span>
            </div>
            <div
              className={`pay-card ${paymentMode === 'UPI' ? 'active' : ''}`}
              onClick={() => setPaymentMode('UPI')}
            >
              <span style={{ fontSize: '2rem' }}>📱</span>
              <span style={{ fontWeight: 800, fontSize: '1rem' }}>UPI / QR Code</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>GPay / PhonePe</span>
            </div>
            <div
              className={`pay-card ${paymentMode === 'CARD' ? 'active' : ''}`}
              onClick={() => setPaymentMode('CARD')}
            >
              <span style={{ fontSize: '2rem' }}>💳</span>
              <span style={{ fontWeight: 800, fontSize: '1rem' }}>Credit / Debit Card</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Online Card Mock
              </span>
            </div>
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
          <button type="button" className="btn btn-outline" onClick={handleBackClick}>
            <span>⬅ Back to Route</span>
          </button>

          <button
            type="button"
            onClick={handleBookRide}
            disabled={booking || !apiOnline}
            title={!apiOnline ? 'Backend is not reachable' : ''}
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
              cursor: booking || !apiOnline ? 'not-allowed' : 'pointer',
              opacity: booking || !apiOnline ? 0.6 : 1,
              boxShadow: '0 4px 12px rgba(29, 91, 230, 0.25)',
            }}
          >
            <span>{booking ? 'Booking...' : 'Confirm & Book'}</span>
            <span>➔</span>
          </button>
        </div>
      </div>
    </div>
  );
}
