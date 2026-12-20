import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Extract readable error message consistently
export function getApiError(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.code === 'ERR_NETWORK' || (!err?.response && err?.message === 'Network Error')) {
    return 'Cannot reach the ServeEase API server (port 5000). Please make sure the backend is running.';
  }
  return (
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
}

export default api;
