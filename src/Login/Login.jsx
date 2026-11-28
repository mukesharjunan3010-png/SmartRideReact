import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, toUiUser } from '../api';
import { useToast } from '../toastr/toastr';

export default function Login({ onLogin, onNext }) {
  const navigate = useNavigate();
  const [authTab, setAuthTab] = useState('login');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [regNameInput, setRegNameInput] = useState('');
  const [regPhoneInput, setRegPhoneInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
   const { showToast } = useToast();

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!emailInput.trim() || !passwordInput.trim()) {
      setError('Please enter your email address and password!');
      return;
    }

    setLoading(true);
    try {
      const apiUser =
        authTab === 'register'
          ? await api.register({
              name: regNameInput.trim(),
              email: emailInput.trim(),
              password: passwordInput,
              phone: regPhoneInput.trim(),
            })
          : await api.login({ email: emailInput.trim(), password: passwordInput });

      const userData = toUiUser(apiUser);

      if (typeof onLogin === 'function') {
        onLogin(userData);
      }

      if (typeof onNext === 'function') {
        onNext();
      } else if (typeof onLogin !== 'function') {
        navigate('/home');
      }
    }
    catch (err) {
  showToast(
    'Registration Failed',
    err.message || 'Something went wrong.'
  );
}finally {
  setLoading(false);
}
  };

  return (
    <div className="card" style={{ maxWidth: '480px', margin: '2rem auto' }}>
      <div className="card-header">
        <div className="card-title">
          <span>🔐</span>
          <span>User Login</span>
        </div>
      </div>

      <div className="card-body">
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
          Please enter your login credentials to access ride booking.
        </p>

        <div style={{ display: 'flex', borderBottom: '2px solid var(--border)', marginBottom: '1.25rem' }}>
          <button
            type="button"
            className="btn btn-ghost"
            style={{
              flex: 1,
              borderBottom: authTab === 'login' ? '3px solid var(--primary)' : 'none',
              fontWeight: 700,
            }}
            onClick={() => setAuthTab('login')}
          >
            Login
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            style={{
              flex: 1,
              borderBottom: authTab === 'register' ? '3px solid var(--primary)' : 'none',
              fontWeight: 700,
            }}
            onClick={() => setAuthTab('register')}
          >
            Register
          </button>
        </div>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.85rem', fontWeight: 600, marginBottom: '1rem' }}>
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleAuthSubmit}>
          {authTab === 'register' && (
            <>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Enter your full name"
                  value={regNameInput}
                  onChange={(e) => setRegNameInput(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Mobile Number</label>
                <input
                  type="tel"
                  className="form-control"
                  placeholder="Enter mobile number"
                  value={regPhoneInput}
                  onChange={(e) => setRegPhoneInput(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-control"
              placeholder="Enter your email address"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-control"
              placeholder="Enter your password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              required
            />
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              marginTop: '1.5rem',
            }}
          >
            <button
              type="submit"
              disabled={loading}
              style={{
                opacity: loading ? 0.7 : 1,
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
              <span>{loading ? 'Please wait...' : authTab === 'register' ? 'Register' : 'Login'}</span>
              <span>➔</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}