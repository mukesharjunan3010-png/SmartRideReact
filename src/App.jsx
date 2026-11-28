import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import './App.css';

import { api, tokenStore, toUiUser } from './api';
import Navbar from './navbar';
import Login from './Login';
import Home from './home';
import Pickup from './pickup';
import BookRide from './booking';
import RideStatus from './ridestatus';
import Payment from './payment';
import History, { useBookingHistory } from './history';
import Profile from './profile';
import Settings from './settings';
import { useToast } from './toastr/toastr';

const EMPTY_USER = { name: '', email: '', phone: '', completedRides: 0, isLoggedIn: false };

export default function App() {
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState(EMPTY_USER);
  // If a token is already saved, wait for /api/auth/me/ before deciding what to show
  const [booting, setBooting] = useState(() => !!tokenStore.access);

  const [pickup, setPickup] = useState('');
  const [drop, setDrop] = useState('');
  const [distanceKm, setDistanceKm] = useState(10.0);
  const [durationMins, setDurationMins] = useState(25);

  const [activeRide, setActiveRide] = useState(null);
  const [rideStage, setRideStage] = useState(0);

  const { bookingHistory, addToHistory, updateInHistory, refreshHistory } =
    useBookingHistory(currentUser.isLoggedIn);
 const { showToast } = useToast();

  const resetSession = () => {
    setCurrentUser(EMPTY_USER);
    setActiveRide(null);
    setRideStage(0);
    setPickup('');
    setDrop('');
  };

  // Restore login after page refresh
  useEffect(() => {
    if (!tokenStore.access) return;
    api.me()
      .then((u) => setCurrentUser(toUiUser(u)))
      .catch(() => tokenStore.clear())
      .finally(() => setBooting(false));
  }, []);

  // Token expired / refresh failed -> back to login
  useEffect(() => {
    const onExpired = () => {
      resetSession();
      navigate('/');
    };
    window.addEventListener('smartride:session-expired', onExpired);
    return () => window.removeEventListener('smartride:session-expired', onExpired);
  }, [navigate]);

const handleLogin = (user) => {
  setCurrentUser(user);
  showToast('Welcome!', `Logged in as ${user.name}`);
  navigate('/home');
};
  const handleLogout = async () => {
    await api.logout();
    resetSession();
    navigate('/');
  };

  const requireLogin = (element) =>
    currentUser.isLoggedIn ? element : <Navigate to="/" replace />;

  const requireRide = (element) =>
    !currentUser.isLoggedIn ? <Navigate to="/" replace /> :
    !activeRide ? <Navigate to="/home" replace /> : element;

  const startTracking = (ride) => {
    setActiveRide(ride);
    setRideStage(ride.stage ?? 0);
    addToHistory(ride);
    navigate('/tracking');
  };

  const syncRide = (ride) => {
    if (!ride) return;
    setActiveRide(ride);
    updateInHistory(ride);
  };

  if (booting) {
    return (
      <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontWeight: 700 }}>
        🚗 Loading SmartRide...
      </div>
    );
  }

  return (
    <div>
      <Navbar user={currentUser} onLogout={handleLogout} />

      <main className="main-content">
        <Routes>
          <Route
  path="/"
  element={
    currentUser.isLoggedIn
      ? <Navigate to="/home" replace />
      : <Login
          onLogin={handleLogin}
        />
  }
/>

          <Route
            path="/home"
            element={requireLogin(
              <Home userName={currentUser.name} onBookRide={() => navigate('/home/pickup')} />
            )}
          />

          <Route
            path="/home/pickup"
            element={requireLogin(
              <Pickup
                pickup={pickup}
                drop={drop}
                setPickup={setPickup}
                setDrop={setDrop}
                distanceKm={distanceKm}
                setDistanceKm={setDistanceKm}
                durationMins={durationMins}
                setDurationMins={setDurationMins}
                showToast={showToast}
                onBack={() => navigate('/home')}
                onNext={() => navigate('/booking')}
              />
            )}
          />

          <Route
            path="/booking"
            element={requireLogin(
              <BookRide
                pickup={pickup}
                drop={drop}
                distanceKm={distanceKm}
                durationMins={durationMins}
                showToast={showToast}
                onBack={() => navigate('/home/pickup')}
                onBooked={startTracking}
              />
            )}
          />

          <Route
            path="/tracking"
            element={requireRide(
              <RideStatus
                activeRide={activeRide}
                rideStage={rideStage}
                setRideStage={setRideStage}
                showToast={showToast}
                onRideUpdate={syncRide}
                onComplete={() => refreshHistory()}
                onCancel={(cancelled) => {
                  updateInHistory(cancelled);
                  setActiveRide(null);
                  navigate('/home/pickup');
                }}
                onNext={() => navigate('/payment')}
              />
            )}
          />

          <Route
            path="/payment"
            element={requireRide(
              <Payment
                activeRide={activeRide}
                onPaid={syncRide}
                onBack={() => navigate('/tracking')}
                onNext={() => navigate('/history')}
              />
            )}
          />

          <Route
            path="/history"
            element={requireLogin(
              <History
                bookingHistory={bookingHistory}
                pickup={pickup}
                drop={drop}
                distanceKm={distanceKm}
                durationMins={durationMins}
                showToast={showToast}
                onRefresh={refreshHistory}
                onBooked={startTracking}
                onBack={() => navigate('/home')}
                onNext={() => navigate('/home')}
              />
            )}
          />

          <Route
            path="/profile"
            element={requireLogin(
              <Profile
                user={currentUser}
                rides={bookingHistory.filter((r) => r.status === 'COMPLETED').length}
                onBack={() => navigate('/home')}
              />
            )}
          />

          <Route
            path="/settings"
            element={requireLogin(<Settings showToast={showToast} onBack={() => navigate('/home')} />)}
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

    </div>
  );
}
