import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function Home({ onNext, onSelectBook, onBookRide }) {
  const navigate = useNavigate();

  const handleGoNext = () => {
    if (typeof onBookRide === 'function') {
      onBookRide();
    } else if (typeof onSelectBook === 'function') {
      onSelectBook();
    } else if (typeof onNext === 'function') {
      onNext();
    } else {
      navigate('/home/pickup');
    }
  };

  return (
    <div style={{ maxWidth: '520px', margin: '2rem auto' }}>
      <div
        onClick={handleGoNext}
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          padding: '2.5rem 2rem',
          textAlign: 'center',
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
          cursor: 'pointer',
        }}
      >
        <div style={{ fontSize: '3.25rem', marginBottom: '0.75rem' }}>🚗</div>
        <h2 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 800 }}>Book a Ride</h2>
        <p style={{ marginTop: '0.5rem', color: '#475569' }}>
          Click here to choose pickup & destination
        </p>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          marginTop: '1.25rem',
        }}
      >
        <button
          type="button"
          onClick={handleGoNext}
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
  );
}

