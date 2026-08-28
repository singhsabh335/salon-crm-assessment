import axios from 'axios';
import { API_URL } from '../config';

export const TOKEN_KEY = 'salon_crm_jwt';
export const USER_KEY = 'salon_crm_user';

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && unauthorizedHandler) {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

export function getErrorPayload(error) {
  if (!error.response) {
    return {
      code: 'NETWORK_ERROR',
      message: 'Network error. Confirm the backend is running and VITE_API_URL is correct.',
    };
  }
  const data = error.response.data || {};
  return {
    code: data.error || `HTTP_${error.response.status}`,
    message: data.message || 'Request failed.',
    status: error.response.status,
  };
}

export default api;
