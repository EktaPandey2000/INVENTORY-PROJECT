import axios from 'axios';

// Production: set VITE_API_URL to your BACKEND url (e.g. https://inventory-backend.vercel.app)
// Local dev: leave it empty -> Vite proxies /api to http://localhost:5000
const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const api = axios.create({
  baseURL: `${BASE}/api`,
});

api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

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
