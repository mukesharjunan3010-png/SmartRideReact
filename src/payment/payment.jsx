import React, { useEffect, useRef, useState } from 'react';
import { api, money } from '../api';

const MODE_INFO = {
  'Cash on Hand': { icon: '💵', title: 'Cash on Hand • Paid to Driver', label: 'Total Cash Collected' },
  UPI: { icon: '📱', title: 'UPI / QR • Paid Online', label: 'Total Amount Paid' },
  CARD: { icon: '💳', title: 'Card • Paid Online', label: 'Total Amount Paid' },
};

export default function Payment({ activeRide, onBack, onNext, onPaid = () => {} }) {
  const [payment, setPayment] = useState(null);
  const [error, setError] = useState('');
  const requested = useRef(false);

  // Record the payment in the database (POST /api/payments/) and get the invoice number
  useEffect(() => {
    if (!activeRide || requested.current) return;
    requested.current = true;
    api
      .createPayment({
        rideId: activeRide.id,
        method: activeRide.paymentMode,
        amount: activeRide.fare,
      })
      .then((res) => {
        setPayment(res.payment);
        onPaid(res.ride);
      })
      .catch((err) => setError(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRide?.id]);

  if (!activeRide) return null;

  const info = MODE_INFO[activeRide.paymentMode] || MODE_INFO['Cash on Hand'];
  const discount = Number(activeRide.discountAmount) || 0;
  const paidAt = payment?.paid_at ? new Date(payment.paid_at).toLocaleString() : '';

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title"><span>💳</span><span>Payment & Official Invoice</span></div>
      </div>
      <div className="card-body">
        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.85rem', fontWeight: 600, marginBottom: '1rem' }}>
            ⚠️ Payment could not be recorded: {error}
          </div>
        )}

        <div style={{ background: '#ecfdf5', border: '2px solid #a7f3d0', borderRadius: '12px', padding: '1.5rem', marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '0.85rem', color: '#065f46', fontWeight: 700, textTransform: 'uppercase' }}>Payment Settlement</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#065f46', margin: '0.25rem 0' }}>{info.icon} {info.title}</div>
            <div style={{ fontSize: '0.85rem', color: '#047857' }}>{info.label}: <strong>₹{money(activeRide.fare)}</strong></div>
          </div>
          <span className="badge badge-success" style={{ fontSize: '0.9rem', padding: '0.5rem 1rem' }}>
            {payment ? `Payment ${payment.status === 'VERIFIED' ? 'Verified' : payment.status}` : 'Processing...'}
          </span>
        </div>

        <div className="invoice-sheet">
          <div className="invoice-header">
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#2563eb' }}>SmartRide Technologies Pvt Ltd</div>
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>GSTIN: 33AABCS1429E1Z8 • Tax Invoice</div>
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Reference: <strong>{activeRide.id}</strong></div>
              {payment && (
                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  Invoice No: <strong>{payment.invoice_number}</strong>{paidAt && ` • ${paidAt}`}
                </div>
              )}
            </div>
            <button className="btn btn-outline btn-sm no-print" onClick={() => window.print()}>🖨️ Print / Save PDF</button>
          </div>
          <table className="invoice-table">
            <thead>
              <tr><th>Description</th><th>Units</th><th style={{ textAlign: 'right' }}>Amount (INR)</th></tr>
            </thead>
            <tbody>
              <tr><td>Base Fare ({activeRide.vehicle})</td><td>Standard</td><td style={{ textAlign: 'right' }}>₹{money(activeRide.baseFare)}</td></tr>
              <tr><td>Distance Fare</td><td>{Number(activeRide.distance)} km</td><td style={{ textAlign: 'right' }}>₹{money(activeRide.distanceFare)}</td></tr>
              <tr><td>Platform Fee & GST</td><td>Taxes</td><td style={{ textAlign: 'right' }}>₹{money(activeRide.platformFee)}</td></tr>
              {discount > 0 && (
                <tr style={{ color: '#059669' }}>
                  <td>Promo Discount ({activeRide.promoCode})</td><td>Coupon</td>
                  <td style={{ textAlign: 'right' }}>-₹{money(discount)}</td>
                </tr>
              )}
              <tr style={{ fontWeight: 900, background: '#f1f5f9' }}>
                <td colSpan="2">Total Paid ({activeRide.paymentMode})</td>
                <td style={{ textAlign: 'right', color: '#2563eb' }}>₹{money(activeRide.fare)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="page-nav-bar no-print">
          <button className="btn btn-outline" onClick={onBack}><span>⬅ Back to Live Tracking</span></button>
          <button className="btn btn-primary btn-lg" onClick={onNext}><span>View Ride History</span><span>➔</span></button>
        </div>
      </div>
    </div>
  );
}
