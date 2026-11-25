import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Attach JWT token to requests if stored
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('streammetrics_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle session expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token if expired or invalid
      const currentPath = window.location.pathname;
      if (currentPath.startsWith('/admin') || currentPath.startsWith('/watchlist') || currentPath.startsWith('/history')) {
        localStorage.removeItem('streammetrics_token');
        localStorage.removeItem('streammetrics_user');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
