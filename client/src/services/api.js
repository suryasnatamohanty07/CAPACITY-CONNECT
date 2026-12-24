import axios from 'axios';
import { isSupabaseConfigured } from './supabaseClient';
import { handleSupabaseRequest } from './supabaseAdapter';
import { handleMockRequest } from './mockBackend';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const EXPLICIT_MOCK = String(import.meta.env.VITE_USE_MOCK || '').toLowerCase() === 'true';

export const BACKEND_MODE = isSupabaseConfigured && !EXPLICIT_MOCK
  ? 'supabase'
  : EXPLICIT_MOCK
    ? 'mock'
    : 'rest';

export const SERVER_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

export const resolveMediaUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return `${SERVER_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
};

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
  ...(BACKEND_MODE === 'supabase'
    ? { adapter: handleSupabaseRequest }
    : BACKEND_MODE === 'mock'
      ? { adapter: handleMockRequest }
      : {}),
});

api.interceptors.request.use((config) => {
  const token =
    localStorage.getItem('cc_token') || sessionStorage.getItem('cc_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || '';
      if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
        localStorage.removeItem('cc_token');
        localStorage.removeItem('cc_user');
        sessionStorage.removeItem('cc_token');
        sessionStorage.removeItem('cc_user');
        if (window.location.pathname !== '/login' && window.location.pathname !== '/') {
          window.dispatchEvent(new Event('cc:unauthorized'));
        }
      }
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (err, fallback = 'Something went wrong. Please try again.') => {
  return err?.response?.data?.message || err?.message || fallback;
};

export default api;
