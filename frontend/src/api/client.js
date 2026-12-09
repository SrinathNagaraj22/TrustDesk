import axios from 'axios';

const STORAGE_KEY = 'trustdesk_api_base_url';
export const AUTH_TOKEN_KEY = 'trustdesk_auth_token';

export function getDefaultApiBaseUrl() {
  return import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
}

export function getApiBaseUrl() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);

    if (saved && saved.trim()) {
      return saved.trim().replace(/\/+$/, '');
    }
  } catch {
    // Ignore storage errors
  }

  return getDefaultApiBaseUrl().replace(/\/+$/, '');
}

export function setApiBaseUrl(url) {
  try {
    if (!url || !url.trim()) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(
        STORAGE_KEY,
        url.trim().replace(/\/+$/, '')
      );
    }
  } catch {
    // Ignore storage errors
  }

  apiClient.defaults.baseURL = getApiBaseUrl();
}

export function getAuthToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  config.baseURL = getApiBaseUrl();

  const token = getAuthToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const serverMessage =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      error?.response?.data?.detail ||
      error?.message ||
      'Request failed';

    const enhancedError = new Error(serverMessage);

    enhancedError.status = error?.response?.status || null;
    enhancedError.isNetworkError = !error?.response;
    enhancedError.raw = error;

    if (
      error?.response?.status === 401 &&
      !error?.config?.url?.includes('/api/auth/login')
    ) {
      window.dispatchEvent(new Event('trustdesk:unauthorized'));
    }

    return Promise.reject(enhancedError);
  }
);