import axios from 'axios';

export const TOKEN_KEY = 'tixly.token';

/**
 * Shared axios instance. Base URL comes from VITE_API_URL in production
 * builds and falls back to the Vite dev proxy (/api).
 */
const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Extracts the API's { error } message (or a sensible fallback) from an axios error. */
export function errorMessage(err) {
  return err?.response?.data?.error || err?.message || 'Something went wrong';
}

export default client;
