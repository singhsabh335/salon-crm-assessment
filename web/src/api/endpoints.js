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

export function fetchAppointments(date) {
  const params = date ? { date } : {};
  return api.get('/api/appointments', { params });
}

export function createAppointment(payload) {
  return api.post('/api/appointments', payload);
}

export function updateAppointmentStatus(id, status) {
  return api.patch(`/api/appointments/${id}`, { status });
}

export function fetchClients() {
  return api.get('/api/clients');
}

export function fetchStaff() {
  return api.get('/api/staff');
}

export function fetchServices() {
  return api.get('/api/services');
}

export function fetchSubscriptionStatus() {
  return api.get('/api/subscription/status');
}

export function fetchPlans() {
  return api.get('/api/plans');
}

export function createPlan(payload) {
  return api.post('/api/plans', payload);
}

export function updatePlan(id, payload) {
  return api.put(`/api/plans/${id}`, payload);
}

export function fetchSalons() {
  return api.get('/api/salons');
}

export function assignPlan(salonId, planId) {
  return api.post(`/api/salons/${salonId}/subscription/assign`, { planId });
}

export function renewPlan(salonId, planId) {
  return api.post(`/api/salons/${salonId}/subscription/renew`, planId ? { planId } : {});
}

export function upgradePlan(salonId, planId) {
  return api.post(`/api/salons/${salonId}/subscription/upgrade`, { planId });
}

export function fetchSubscriptionHistory(salonId) {
  const params = salonId ? { salonId } : {};
  return api.get('/api/subscription/history', { params });
}
