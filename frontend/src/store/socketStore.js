import { create } from 'zustand';

export const useSocketStore = create((set) => ({
  socket: null,
  isConnected: false,
  room: null,
  playerColor: null,
  setSocket: (socket) => set({ socket }),
  setIsConnected: (isConnected) => set({ isConnected }),
  setRoom: (room) => set({ room }),
  setPlayerColor: (playerColor) => set({ playerColor }),
  resetSocketRoom: () => set({ room: null, playerColor: null }),
}));

export const useOnlineStore = create((set) => ({
  onlineUsers: [],
  setOnlineUsers: (onlineUsers) => set({ onlineUsers }),
}));
