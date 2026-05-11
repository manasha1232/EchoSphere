import { create } from 'zustand';
import api from '../utils/api';

const useAuthStore = create((set, get) => ({
  user: JSON.parse(localStorage.getItem('es_user') || 'null'),
  token: localStorage.getItem('es_token') || null,
  loading: false,
  error: null,

  setUser: (user) => {
    set({ user });
    localStorage.setItem('es_user', JSON.stringify(user));
  },

  setToken: (token) => {
    set({ token });
    localStorage.setItem('es_token', token);
  },

  signup: async (name, email, password) => {
    set({ loading: true, error: null });
    const res = await api.post('/auth/signup', { name, email, password });
    set({ loading: false });
    return res.data;
  },

  verifyOTP: async (email, otp) => {
    set({ loading: true, error: null });
    const res = await api.post('/auth/verify-otp', { email, otp });
    const { token, user } = res.data;
    get().setToken(token);
    get().setUser(user);
    set({ loading: false });
    return res.data;
  },

  resendOTP: async (email) => {
    await api.post('/auth/resend-otp', { email });
  },

  login: async (email, password) => {
    set({ loading: true, error: null });
    const res = await api.post('/auth/login', { email, password });
    const { token, user } = res.data;
    get().setToken(token);
    get().setUser(user);
    set({ loading: false });
    return res.data;
  },

  logout: () => {
    localStorage.removeItem('es_token');
    localStorage.removeItem('es_user');
    set({ user: null, token: null });
  },

  updateUser: (updates) => {
    const updated = { ...get().user, ...updates };
    set({ user: updated });
    localStorage.setItem('es_user', JSON.stringify(updated));
  },

  updateProfile: async (updates) => {
    const res = await api.put('/users/me', updates);
    get().updateUser(res.data.user);
    return res.data.user;
  },
}));

export default useAuthStore;
