// ---------------------------------------------------------
// SmartRide API client  (React  <->  Django REST + JWT)
// ---------------------------------------------------------
const API_BASE = import.meta.env.API_BASE || '/api';

const ACCESS_KEY = 'smartride_access';
const REFRESH_KEY = 'smartride_refresh';

export const tokenStore = {
  get access() { return localStorage.getItem(ACCESS_KEY); },
  get refresh() { return localStorage.getItem(REFRESH_KEY); },
  set(tokens) {
    if (tokens?.access) localStorage.setItem(ACCESS_KEY, tokens.access);
    if (tokens?.refresh) localStorage.setItem(REFRESH_KEY, tokens.refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

// DRF errors come as {detail: "..."} or {field: ["msg"]}
function extractMessage(data, fallback) {
  if (!data) return fallback;
  if (typeof data === 'string') return data;
  if (data.detail) return data.detail;
  const first = Object.values(data)[0];
  if (Array.isArray(first)) return first[0];
  if (typeof first === 'string') return first;
  return fallback;
}

async function refreshAccessToken() {
  const refresh = tokenStore.refresh;
  if (!refresh) return false;
  try {
    const res = await fetch(`${API_BASE}/auth/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) return false;
    tokenStore.set(await res.json());
    return true;
  } catch {
    return false;
  }
}

async function request(path, { method = 'GET', body, auth = true, retry = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && tokenStore.access) headers.Authorization = `Bearer ${tokenStore.access}`;

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Is the Django backend running?', 0);
  }

  if (res.status === 401 && auth && retry) {
    if (await refreshAccessToken()) {
      return request(path, { method, body, auth, retry: false });
    }
    // Session expired -> let the app send the user back to the login page
    tokenStore.clear();
    window.dispatchEvent(new Event('smartride:session-expired'));
  }

  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }

  if (!res.ok) {
    throw new ApiError(extractMessage(data, `Request failed (${res.status})`), res.status, data);
  }
  return data;
}

// ---------------- Auth ----------------
export const api = {
  async register({ name, email, password, phone }) {
    const data = await request('/auth/register/', {
      method: 'POST', auth: false, body: { name, email, password, phone },
    });
    tokenStore.set(data.tokens);
    return data.user;
  },

  async login({ email, password }) {
    const data = await request('/auth/login/', {
      method: 'POST', auth: false, body: { email, password },
    });
    tokenStore.set(data.tokens);
    return data.user;
  },

  async logout() {
    try {
      await request('/auth/logout/', { method: 'POST', body: { refresh: tokenStore.refresh } });
    } catch { /* ignore – we clear tokens anyway */ }
    tokenStore.clear();
  },

  me: () => request('/auth/me/'),

  // ---------------- Settings ----------------
  getSettings: () => request('/settings/'),
  updateSettings: (settings) => request('/settings/', { method: 'PUT', body: settings }),

  // ---------------- Vehicles / fare ----------------
  getVehicles: ({ distanceKm = 10, promoCode = '' } = {}) =>
    request(`/vehicles/?distanceKm=${encodeURIComponent(distanceKm)}&promoCode=${encodeURIComponent(promoCode)}`),

  // ---------------- Rides ----------------
  listRides: () => request('/rides/'),
  createRide: (payload) => request('/rides/', { method: 'POST', body: payload }),
  setRideStage: (rideId, stage) =>
    request(`/rides/${encodeURIComponent(rideId)}/stage/`, { method: 'PATCH', body: { stage } }),
  cancelRide: (rideId) =>
    request(`/rides/${encodeURIComponent(rideId)}/cancel/`, { method: 'POST' }),

  // ---------------- Payments ----------------
  createPayment: ({ rideId, method, amount }) =>
    request('/payments/', { method: 'POST', body: { rideId, method, amount } }),
};

// ---------------- helpers ----------------
export const money = (v) => Number(v || 0).toFixed(2);

// Backend user -> shape used by the UI
export const toUiUser = (u) => ({
  name: u.first_name || (u.email || '').split('@')[0] || 'Rider',
  email: u.email || u.username || '',
  phone: u.profile?.phone || '',
  completedRides: u.completed_rides ?? 0,
  isLoggedIn: true,
});
