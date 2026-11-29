
import axios from 'axios';

// ---------------------------------------------------------
// SmartRide API Client (React + Django REST Framework + JWT)
// ---------------------------------------------------------

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://smartridepython-production.up.railway.app/api';

const ACCESS_KEY = 'smartride_access';
const REFRESH_KEY = 'smartride_refresh';

// ---------------------------------------------------------
// Axios Instance
// ---------------------------------------------------------

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ---------------------------------------------------------
// JWT Token Store
// ---------------------------------------------------------

export const tokenStore = {
  get access() {
    return localStorage.getItem(ACCESS_KEY);
  },

  get refresh() {
    return localStorage.getItem(REFRESH_KEY);
  },

  set(tokens) {
    if (tokens?.access) {
      localStorage.setItem(ACCESS_KEY, tokens.access);
    }

    if (tokens?.refresh) {
      localStorage.setItem(REFRESH_KEY, tokens.refresh);
    }
  },

  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

// ---------------------------------------------------------
// API Error
// ---------------------------------------------------------

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

// ---------------------------------------------------------
// Error Message Extraction
// ---------------------------------------------------------

function extractMessage(data, fallback) {
  if (!data) return fallback;

  if (typeof data === 'string') return data;

  if (data.detail) return data.detail;

  const first = Object.values(data)[0];

  if (Array.isArray(first)) return first[0];

  if (typeof first === 'string') return first;

  return fallback;
}

// ---------------------------------------------------------
// Refresh Access Token
// ---------------------------------------------------------

async function refreshAccessToken() {
  const refresh = tokenStore.refresh;

  if (!refresh) return false;

  try {
    const response = await axiosClient.post(
      '/auth/token/refresh/',
      { refresh }
    );

    tokenStore.set(response.data);

    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------
// Common API Request Handler
// ---------------------------------------------------------

async function request(
  path,
  {
    method = 'GET',
    body,
    auth = true,
    retry = true,
  } = {}
) {
  try {
    const headers = {};

    if (auth && tokenStore.access) {
      headers.Authorization = `Bearer ${tokenStore.access}`;
    }

    const response = await axiosClient.request({
      url: path,
      method,
      headers,
      data: body,
    });

    return response.data;

  } catch (error) {

    // Handle unauthorized requests
    if (
      error.response?.status === 401 &&
      auth &&
      retry
    ) {
      const refreshed = await refreshAccessToken();

      if (refreshed) {
        return request(path, {
          method,
          body,
          auth,
          retry: false,
        });
      }

      tokenStore.clear();

      window.dispatchEvent(
        new Event('smartride:session-expired')
      );
    }

    // Handle backend errors
    if (error.response) {
      const data = error.response.data;

      throw new ApiError(
        extractMessage(
          data,
          `Request failed (${error.response.status})`
        ),
        error.response.status,
        data
      );
    }

    // Handle network errors
    if (error.request) {
      throw new ApiError(
        'Cannot reach the Django backend. Please try again.',
        0
      );
    }

    throw new ApiError(
      error.message || 'Something went wrong.',
      0
    );
  }
}

// ---------------------------------------------------------
// Authentication APIs
// ---------------------------------------------------------

export const api = {

  async register({ name, email, password, phone }) {
    const data = await request('/auth/register/', {
      method: 'POST',
      auth: false,
      body: { name, email, password, phone },
    });

    tokenStore.set(data.tokens);

    return data.user;
  },

  async login({ email, password }) {
    const data = await request('/auth/login/', {
      method: 'POST',
      auth: false,
      body: { email, password },
    });

    tokenStore.set(data.tokens);

    return data.user;
  },

  async logout() {
    try {
      await request('/auth/logout/', {
        method: 'POST',
        body: {
          refresh: tokenStore.refresh,
        },
      });
    } catch {
      // Clear tokens even if logout API fails
    }

    tokenStore.clear();
  },

  me: () => request('/auth/me/'),

  // -------------------------------------------------------
  // Settings
  // -------------------------------------------------------

  getSettings: () => request('/settings/'),

  updateSettings: (settings) =>
    request('/settings/', {
      method: 'PUT',
      body: settings,
    }),

  // -------------------------------------------------------
  // Vehicles / Fare
  // -------------------------------------------------------

  getVehicles: ({
    distanceKm = 10,
    promoCode = '',
  } = {}) =>
    request(
      `/vehicles/?distanceKm=${encodeURIComponent(distanceKm)}&promoCode=${encodeURIComponent(promoCode)}`
    ),

  // -------------------------------------------------------
  // Rides
  // -------------------------------------------------------

  listRides: () => request('/rides/'),

  createRide: (payload) =>
    request('/rides/', {
      method: 'POST',
      body: payload,
    }),

  setRideStage: (rideId, stage) =>
    request(
      `/rides/${encodeURIComponent(rideId)}/stage/`,
      {
        method: 'PATCH',
        body: { stage },
      }
    ),

  cancelRide: (rideId) =>
    request(
      `/rides/${encodeURIComponent(rideId)}/cancel/`,
      {
        method: 'POST',
      }
    ),

  // -------------------------------------------------------
  // Payments
  // -------------------------------------------------------

  createPayment: ({ rideId, method, amount }) =>
    request('/payments/', {
      method: 'POST',
      body: { rideId, method, amount },
    }),
};

// ---------------------------------------------------------
// Helpers
// ---------------------------------------------------------

export const money = (v) =>
  Number(v || 0).toFixed(2);

// Backend user -> UI user
export const toUiUser = (u) => ({
  name:
    u.first_name ||
    (u.email || '').split('@')[0] ||
    'Rider',

  email: u.email || u.username || '',

  phone: u.profile?.phone || '',

  completedRides: u.completed_rides ?? 0,

  isLoggedIn: true,
});
