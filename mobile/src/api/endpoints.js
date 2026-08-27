import api from './client';

export function login(email, password) {
  return api.post('/api/auth/login', { email, password });
}

export function fetchMe() {
  return api.get('/api/auth/me');
}

export function fetchDashboard() {
  return api.get('/api/dashboard');
}

export function fetchTodayAppointments() {
  return api.get('/api/appointments/today');
}

export function checkIn(latitude, longitude) {
  return api.post('/attendance/check-in', { latitude, longitude });
}
