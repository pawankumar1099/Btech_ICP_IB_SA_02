import { create } from 'zustand';
import toast from 'react-hot-toast';
import { api } from '@/lib/utils';

export const useAuthStore = create((set) => ({
  authUser: null,
  isCheckingAuth: true,
  isLoggingIn: false,
  isSigningUp: false,

  setAuthUser: (user) => set({ authUser: user }),

  checkAuth: async () => {
    set({ isCheckingAuth: true });
    try {
      const { data } = await api.get('/auth/me');
      set({ authUser: data, isCheckingAuth: false });
    } catch {
      set({ authUser: null, isCheckingAuth: false });
    }
  },

  signup: async (payload) => {
    set({ isSigningUp: true });
    try {
      const { data } = await api.post('/auth/signup', payload);
      set({ authUser: data, isSigningUp: false });
      toast.success('Account created! Welcome to ChessNerds.');
      return { ok: true, user: data };
    } catch (error) {
      const msg = error.response?.data?.error || 'Signup failed';
      toast.error(msg);
      set({ isSigningUp: false });
      return { ok: false, error: msg };
    }
  },

  login: async (payload) => {
    set({ isLoggingIn: true });
    try {
      const { data } = await api.post('/auth/login', payload);
      set({ authUser: data, isLoggingIn: false });
      toast.success(`Welcome back, ${data.username}!`);
      return { ok: true, user: data };
    } catch (error) {
      const msg = error.response?.data?.error || 'Invalid credentials';
      toast.error(msg);
      set({ isLoggingIn: false });
      return { ok: false, error: msg };
    }
  },

  logout: async () => {
    try {
      await api.delete('/auth/logout');
      localStorage.removeItem('chessnerds_active_game');
      set({ authUser: null });
      toast.success('Logged out');
      return true;
    } catch {
      toast.error('Failed to log out');
      return false;
    }
  },
}));
