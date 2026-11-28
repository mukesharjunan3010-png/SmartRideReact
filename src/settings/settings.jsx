import React, { useEffect, useState } from 'react';
import { api } from '../api';

export default function Settings({ showToast = () => {}, onBack }) {
  const [notifications, setNotifications] = useState(true);
  const [sound, setSound] = useState(true);
  const [defaultPay, setDefaultPay] = useState('CASH');
  const [saving, setSaving] = useState(false);

  // Load saved settings from the backend
  useEffect(() => {
    api.getSettings()
      .then((s) => {
        setNotifications(!!s.notifications);
        setSound(!!s.sound);
        setDefaultPay(s.defaultPay || 'CASH');
      })
      .catch(() => {});
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await api.updateSettings({ notifications, sound, defaultPay });
      showToast('✅ Saved', 'Settings updated');
    } catch (err) {
      showToast('❌ Save failed', err.message);
    } finally {
      setSaving(false);
    }
  };

  const row = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.9rem 0', borderBottom: '1px solid var(--border)' };
  return (
    <div className="card" style={{ maxWidth: '560px', margin: '2rem auto' }}>
      <div className="card-header">
        <div className="card-title"><span>⚙️</span><span>Settings</span></div>
      </div>
      <div className="card-body">
        <div style={row}>
          <span style={{ fontWeight: 700 }}>🔔 Ride Notifications</span>
          <input type="checkbox" checked={notifications} onChange={(e) => setNotifications(e.target.checked)} />
        </div>
        <div style={row}>
          <span style={{ fontWeight: 700 }}>🔊 Sound Alerts</span>
          <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} />
        </div>
        <div style={row}>
          <span style={{ fontWeight: 700 }}>💳 Default Payment</span>
          <select className="form-control" style={{ maxWidth: '160px' }} value={defaultPay} onChange={(e) => setDefaultPay(e.target.value)}>
            <option value="CASH">Cash</option>
            <option value="UPI">UPI</option>
            <option value="CARD">Card</option>
          </select>
        </div>
        <div className="page-nav-bar">
          <button className="btn btn-outline" onClick={onBack}>⬅ Back to Home</button>
          <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save Settings'}</button>
        </div>
      </div>
    </div>
  );
}
