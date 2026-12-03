import { create } from 'zustand';
import { api } from '@/lib/utils';

export const BOARD_THEMES = [
  { name: 'Classic Green', light: '#eeeed2', dark: '#769656' },
  { name: 'Tournament Brown', light: '#f0d9b5', dark: '#b58863' },
  { name: 'Slate Blue', light: '#dee3e6', dark: '#8ca2ad' },
  { name: 'Midnight Wood', light: '#d8cbb8', dark: '#6d533c' },
];

export const PIECE_SETS = [
  { id: 'classic', label: 'Classic Staunton' },
  { id: 'neo', label: 'Neo Bold' },
  { id: 'minimal', label: 'Minimalist' },
];

export const useSettingStore = create((set, get) => ({
  settings: {
    sound: true,
    boardColorName: 'Classic Green',
    lightSquareColor: '#eeeed2',
    darkSquareColor: '#769656',
    pieceType: 'classic',
  },
  loadingSettings: false,

  fetchSettings: async () => {
    set({ loadingSettings: true });
    try {
      const { data } = await api.get('/users/settings');
      if (data) set({ settings: data, loadingSettings: false });
    } catch {
      set({ loadingSettings: false });
    }
  },

  updateSettings: async (patch) => {
    const optimistic = { ...get().settings, ...patch };
    set({ settings: optimistic });
    try {
      const { data } = await api.post('/users/settings/change', optimistic);
      set({ settings: data });
      return true;
    } catch {
      return false;
    }
  },
}));
