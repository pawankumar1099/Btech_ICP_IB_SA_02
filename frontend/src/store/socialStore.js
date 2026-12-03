import { create } from 'zustand';
import { api } from '@/lib/utils';

export const useFriendStore = create((set) => ({
  friends: [],
  friendRequests: [],
  loadingFriends: false,

  fetchFriends: async () => {
    set({ loadingFriends: true });
    try {
      const { data } = await api.get('/users/friends');
      set({ friends: data, loadingFriends: false });
    } catch {
      set({ loadingFriends: false });
    }
  },

  fetchFriendRequests: async () => {
    try {
      const { data } = await api.get('/users/requests');
      set({ friendRequests: data });
    } catch {
      // silent
    }
  },
}));

export const useNotificationStore = create((set) => ({
  notifications: [],
  challenges: [],

  fetchUnread: async () => {
    try {
      const { data } = await api.get('/notifications/requests');
      set({
        notifications: data.notifications || [],
        challenges: data.challenges || [],
      });
    } catch {
      // silent
    }
  },

  markAsRead: async (id) => {
    try {
      await api.delete(`/notifications/markAsRead/${id}`);
      set((state) => ({
        notifications: state.notifications.filter((n) => n._id !== id),
      }));
    } catch {
      // silent
    }
  },

  markAllRead: async () => {
    try {
      await api.delete('/notifications/markAsRead');
      set({ notifications: [], challenges: [] });
    } catch {
      // silent
    }
  },
}));
