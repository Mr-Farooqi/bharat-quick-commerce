import axios from 'axios';
import { getTelemetryHeaders } from './utils/appTelemetry';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 22000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('blinkit_customer_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  Object.assign(config.headers, getTelemetryHeaders());
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const msg = String(error.response?.data?.message || '');
    if (
      localStorage.getItem('blinkit_customer_token') &&
      (status === 401 || status === 403) &&
      /no longer exists|deactivated|token is invalid|not authorized/i.test(msg)
    ) {
      localStorage.removeItem('blinkit_customer_token');
      localStorage.removeItem('blinkit_customer_user');
      window.location.reload();
    }
    return Promise.reject(error);
  }
);

export default api;
