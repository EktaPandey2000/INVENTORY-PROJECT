import axios from 'axios';

// Production (Render): VITE_API_URL .env se aayega
// Local Dev: VITE_API_URL khali hoga, toh Vite ka proxy (localhost:5000) chalega
const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const api = axios.create({
  baseURL: `${BASE}/api`,
  withCredentials: true, // Render par cross-origin auth ke liye zaroori hai
});

// Request Interceptor: Har request ke sath Token bhejne ke liye
api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

// Response Interceptor: Agar 401 (Unauthorized) aaye toh logout karne ke liye
api.interceptors.response.use(
  (r) => r,
  (e) => {
    if (e.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!location.pathname.startsWith('/login')) location.href = '/login';
    }
    return Promise.reject(e);
  }
);

export default api;