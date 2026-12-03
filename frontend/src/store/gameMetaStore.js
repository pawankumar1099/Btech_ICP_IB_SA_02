import { create } from 'zustand';
import { api } from '@/lib/utils';

export const useGameMetaStore = create((set) => ({
  roomId: null,
  playerColor: 'white',
  mode: 'rated',
  timeControl: 600,
  whitePlayer: null,
  blackPlayer: null,
  opponent: null,
  gameResult: null,

  setMatchSession: (session) =>
    set({
      roomId: session.roomId ?? null,
      playerColor: session.playerColor ?? 'white',
      mode: session.mode ?? 'rated',
      timeControl: session.timeControl ?? 600,
      whitePlayer: session.whitePlayer ?? null,
      blackPlayer: session.blackPlayer ?? null,
      opponent: session.opponent ?? null,
      gameResult: null,
    }),

  setGameResult: (gameResult) => set({ gameResult }),

  clearMatchSession: () =>
    set({
      roomId: null,
      playerColor: 'white',
      whitePlayer: null,
      blackPlayer: null,
      opponent: null,
      gameResult: null,
    }),
}));

export const useMessageStore = create((set) => ({
  messages: [],
  loadingMessages: false,

  fetchMessages: async (roomId) => {
    if (!roomId) return;
    set({ loadingMessages: true });
    try {
      const { data } = await api.get(`/game/messages/${roomId}`);
      set({ messages: data || [], loadingMessages: false });
    } catch {
      set({ loadingMessages: false });
    }
  },

  sendMessage: async (roomId, message) => {
    const { data } = await api.post('/game/messages/message/send', { roomId, message });
    set((state) => ({ messages: [...state.messages, data] }));
    return data;
  },

  appendMessage: (msg) =>
    set((state) => {
      if (msg?._id && state.messages.some((m) => m._id === msg._id)) return state;
      return { messages: [...state.messages, msg] };
    }),

  clearMessages: () => set({ messages: [] }),
}));
