import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// 10.0.2.2 is how Android emulators reach the host machine's localhost
// If testing on a physical device, change to your PC's local IP e.g. "http://192.168.1.5:8000"
export const BASE_URL = 'http://10.0.2.2:8000';

const api = axios.create({ baseURL: BASE_URL });

// Attach token to every request
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-logout on 401 (expired/invalid token)
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await AsyncStorage.multiRemove(['token', 'user']);
    }
    return Promise.reject(error);
  }
);

// ── Auth ─────────────────────────────────────────────────────────────────────
export const register = (name, email, password) =>
  api.post('/auth/register', { name, email, password });

export const login = (email, password) =>
  api.post('/auth/login', { email, password });

// ── Transactions ──────────────────────────────────────────────────────────────
export const getTransactions = (params = {}) =>
  api.get('/transactions/', { params });

export const createTransaction = (data) =>
  api.post('/transactions/', data);

export const updateTransaction = (id, data) =>
  api.put(`/transactions/${id}`, data);

export const deleteTransaction = (id) =>
  api.delete(`/transactions/${id}`);

// ── Cards ─────────────────────────────────────────────────────────────────────
export const getCards = () => api.get('/cards/');
export const addCard = (data) => api.post('/cards/', data);
export const removeCard = (id) => api.delete(`/cards/${id}`);

// ── Analytics ─────────────────────────────────────────────────────────────────
export const getMonthlySummary = (month, year) =>
  api.get('/analytics/summary', { params: { month, year } });

export const getSpendingTrend = (months = 6) =>
  api.get('/analytics/trend', { params: { months } });

export const getAlerts = () => api.get('/analytics/alerts');
export const markAlertRead = (id) => api.put(`/analytics/alerts/${id}/read`);

export const getBudgets = () => api.get('/analytics/budgets');
export const setBudget = (data) => api.post('/analytics/budgets', data);

// ── Chat ──────────────────────────────────────────────────────────────────────
export const sendChatMessage = (message, card_id = null) =>
  api.post('/chat/', { message, card_id });

export default api;
