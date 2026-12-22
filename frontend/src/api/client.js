import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Automatically attach DRF Token header to every outgoing request
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('vmp_token');
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
});

// Helper to extract a clear error message from any DRF error response
export function extractErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error.response) {
    return 'Unable to connect to the Django backend server. Make sure it is running on http://localhost:8000.';
  }
  const data = error.response.data;
  if (typeof data === 'string') return data;
  if (data?.detail) return data.detail;
  if (Array.isArray(data?.non_field_errors) && data.non_field_errors.length > 0) {
    return data.non_field_errors[0];
  }
  if (data && typeof data === 'object') {
    const firstKey = Object.keys(data)[0];
    if (firstKey) {
      const value = data[firstKey];
      const msg = Array.isArray(value) ? value[0] : String(value);
      return `${firstKey}: ${msg}`;
    }
  }
  return fallback;
}

export default apiClient;
