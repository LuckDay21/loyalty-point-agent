import { create } from 'zustand';
import api from '@/utils/api';

export const useAuthStore = create((set, get) => ({
  user: null,
  token: null,
  hydrated: false,
  loading: false,

  hydrate: async () => {
    if (typeof window === 'undefined') return;
    const savedToken = localStorage.getItem('token');
    if (!savedToken) {
      set({ token: null, user: null, hydrated: true });
      return;
    }

    set({ token: savedToken, loading: true });
    try {
      const { data } = await api.get('/auth/me');
      set({ user: data, token: savedToken, hydrated: true, loading: false });
    } catch {
      localStorage.removeItem('token');
      set({ user: null, token: null, hydrated: true, loading: false });
    }
  },

  refreshUser: async () => {
    try {
      const { data } = await api.get('/auth/me');
      set({ user: data });
      return data;
    } catch {
      return null;
    }
  },

  setSession: (user, token) => {
    if (typeof window !== 'undefined' && token) {
      localStorage.setItem('token', token);
    }
    set({ user, token, hydrated: true });
  },

  setUser: (user) => set({ user }),

  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
    }
    set({ user: null, token: null, hydrated: true });
  },
}));

export const useToastStore = create((set) => ({
  toasts: [],
  addToast: ({ type = 'info', title, message }) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts, { id, type, title, message }],
    }));
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, 4200);
  },
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));
