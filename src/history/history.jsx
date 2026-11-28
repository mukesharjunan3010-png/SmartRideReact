import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { VEHICLES, mapApiVehicle } from '../booking';
import { api } from '../api';

// Ride history now lives in the database (GET /api/rides/)
export function useBookingHistory(enabled = false) {
  const [bookingHistory, setBookingHistory] = useState([]);

  const refreshHistory = useCallback(async () => {
    try {
      setBookingHistory(await api.listRides());
    } catch {
      /* keep the old list if the request fails */
    }
  }, []);

  useEffect(() => {
    if (enabled) refreshHistory();
    else setBookingHistory([]);
  }, [enabled, refreshHistory]);

  const addToHistory = (ride) => {
    if (!ride) return;
    setBookingHistory((prev) => [ride, ...prev.filter((r) => r.id !== ride.id)]);
  };

  const updateInHistory = (ride) => {
    if (!ride) return;
    setBookingHistory((prev) => prev.map((r) => (r.id === ride.id ? ride : r)));
  };

  return { bookingHistory, addToHistory, updateInHistory, refreshHistory };
}

export default function History({
  bookingHistory = [],
  history = [],
  pickup = '',
  drop = '',
  distanceKm = 10,
  durationMins,
  onBooked,
  onRefresh,
  onNewRide,
  onBack,
  onNext,
  showToast = () => {},
}) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const [vehicleList, setVehicleList] = useState(VEHICLES);
  const [busy, setBusy] = useState(false);

  // refresh from DB whenever the page opens
  useEffect(() => {
    if (typeof onRefresh === 'function') onRefresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // live vehicle prices from backend
  useEffect(() => {
    api.getVehicles({ distanceKm: Number(distanceKm) || 10 })
      .then((list) => setVehicleList(list.map(mapApiVehicle)))
      .catch(() => {});
  }, [distanceKm]);

  const ridesList = Array.isArray(bookingHistory) ? bookingHistory : [];

  const vehicleCounts = ridesList
    .filter((ride) => ride.status !== 'CANCELLED')
    .reduce((acc, ride) => {
    const type = ride.vehicle || 'Unknown Vehicle';
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});

  const totalSpent = ridesList
    .filter((ride) => ride.status !== 'CANCELLED')
    .reduce((sum, ride) => sum + (Number(ride.fare) || 0), 0);

  const query = searchQuery.trim().toLowerCase();
  const filteredVehicles = vehicleList.filter(
    (v) =>
      v.name.toLowerCase().includes(query) ||
      v.id.toLowerCase().includes(query) ||
      v.tag.toLowerCase().includes(query)
  );

  // Create a ride in the database (used by both "Book <vehicle>" and "Rebook")
  const bookRide = async ({ vehicleId, vehicleName, pickupText, dropText, dist }) => {
    if (busy) return;
    setBusy(true);
    try {
      const ride = await api.createRide({
        pickup: pickupText || 'My Current Location (GPS Pin)',
        drop: dropText || 'Selected Destination',
        vehicleId,
        distanceKm: dist,
        durationMins: durationMins || undefined,
        paymentMode: 'CASH',
      });
      showToast('🚗 Vehicle Booked', `${vehicleName} booked!`);
      if (typeof onBooked === 'function') onBooked(ride);
      else navigate('/tracking');
    } catch (err) {
      showToast('❌ Booking failed', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleBookSelectedVehicle = (vehicle) =>
    bookRide({
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      pickupText: pickup,
      dropText: drop,
      dist: Number(distanceKm) || 10,
    });

  const handleRebook = (ride) =>
    bookRide({
      vehicleId: ride.vehicleId,
      vehicleName: ride.vehicle,
      pickupText: ride.pickup,
      dropText: ride.drop,
      dist: Number(ride.distance) || 10,
    });

  const handleBackClick = () => {
    if (typeof onBack === 'function') {
      onBack();
    } else {
      navigate(-1);
    }
  };

  const handleNextClick = () => {
    if (typeof onNext === 'function') {
      onNext();
    } else if (typeof onNewRide === 'function') {
      onNewRide();
    } else {
      navigate('/home');
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title">
          <span>📋</span>
          <span>Ride & Vehicle Booking History</span>
        </div>
        <span className="badge badge-primary">
          Total Booked: {ridesList.length}
        </span>
      </div>

      <div className="card-body">
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginBottom: '1.25rem' }}>
          Your booked vehicles and past ride history:
        </p>

        {/* Summary Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: '1rem',
            marginBottom: '1.5rem',
          }}
        >
          <div
            style={{
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderRadius: '12px',
              padding: '1rem',
            }}
          >
            <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700 }}>
              Total Vehicles Booked
            </div>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#1d5be6', marginTop: '0.25rem' }}>
              {ridesList.length}
            </div>
          </div>

          <div
            style={{
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: '12px',
              padding: '1rem',
            }}
          >
            <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700 }}>
              Total Fare Amount
            </div>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#15803d', marginTop: '0.25rem' }}>
              ₹{totalSpent.toFixed(2)}
            </div>
          </div>
        </div>

        {/* Vehicle-wise Count */}
        {Object.keys(vehicleCounts).length > 0 && (
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', marginBottom: '0.6rem' }}>
              Vehicle-wise Booking Count:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
              {Object.entries(vehicleCounts).map(([vName, count]) => (
                <span
                  key={vName}
                  style={{
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: '999px',
                    padding: '6px 14px',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                  }}
                >
                  {vName}: {count}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Search & Book Vehicle */}
        <div style={{ marginBottom: '1.75rem' }}>
          <div style={{ fontWeight: 800, fontSize: '0.95rem', marginBottom: '0.5rem' }}>
            Search Vehicle & Book:
          </div>
          <input
            type="text"
            className="form-control"
            placeholder="Search vehicle (e.g. Bike, Auto, Mini, Sedan, SUV)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ maxWidth: '420px', marginBottom: '0.9rem' }}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            {filteredVehicles.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                No matching vehicle found.
              </div>
            ) : (
              filteredVehicles.map((v) => {
                const count = vehicleCounts[v.name] || 0;
                const estFare = v.estimatedFare
                  ? Math.round(Number(v.estimatedFare))
                  : v.baseRate + Math.round((Number(distanceKm) || 10) * v.perKm) + 10;

                return (
                  <div
                    key={v.id}
                    style={{
                      background: '#ffffff',
                      border: '1px solid var(--border)',
                      borderRadius: '12px',
                      padding: '0.95rem 1.15rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.75rem',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--dark)' }}>
                        {v.icon} {v.name}{' '}
                        <span style={{ fontSize: '0.82rem', color: '#1d5be6', fontWeight: 700 }}>
                          ({count} booked)
                        </span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {v.capacity} • {v.eta} • Est. ₹{estFare}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBookSelectedVehicle(v)}
                      style={{
                        padding: '8px 16px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: '#1d5be6',
                        color: '#ffffff',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Book {v.name}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Booking History List */}
        {ridesList.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              color: 'var(--text-muted)',
              padding: '2rem',
              background: '#f8fafc',
              borderRadius: '12px',
              border: '1px dashed #cbd5e1',
            }}
          >
            No past rides found.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {ridesList.map((ride, idx) => (
              <div
                key={ride.id || idx}
                style={{
                  background: '#ffffff',
                  border: '1px solid var(--border)',
                  borderRadius: '12px',
                  padding: '1.15rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--dark)' }}>
                    {ride.vehicleIcon || '🚗'} {ride.vehicle}{' '}
                    {ride.id && (
                      <span style={{ color: '#1d5be6', fontSize: '0.85rem' }}>
                        ({ride.id})
                      </span>
                    )}{' '}
                    •{' '}
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      {ride.date}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-main)', marginTop: '0.3rem' }}>
                    <span>🟢 {ride.pickup}</span>
                    <br />
                    <span>🔴 {ride.drop}</span>
                  </div>
                </div>

                <div
                  style={{
                    textAlign: 'right',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-end',
                    gap: '0.4rem',
                  }}
                >
                  <div style={{ fontWeight: 900, fontSize: '1.25rem', color: 'var(--primary)' }}>
                    ₹{Number(ride.fare).toFixed(2)}
                  </div>
                  <span className={`badge ${ride.status === 'CANCELLED' ? 'badge-warning' : 'badge-success'}`}>
                    {ride.status === 'CANCELLED'
                      ? 'Cancelled'
                      : ride.status === 'ACTIVE'
                      ? 'Ride in progress'
                      : ride.paymentStatus || ride.paymentMode || 'Paid in Cash'}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => handleRebook(ride)}
                    disabled={busy}
                  >
                    🔄 Rebook
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bottom Navigation */}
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
            <span>⬅ Back</span>
          </button>

          <button
            type="button"
            onClick={handleNextClick}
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
