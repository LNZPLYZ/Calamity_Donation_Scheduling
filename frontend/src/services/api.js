import axios from 'axios';

const api = axios.create({
  // Set VITE_API_URL when the frontend and API are not served from the local default.
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('mern_auth_token');

  if (token) {
    // Attach the signed-in user's token automatically for protected API routes.
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;
