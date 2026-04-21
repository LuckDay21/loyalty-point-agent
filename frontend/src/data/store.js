import { create } from 'zustand';

export const useAuthStore = create((set) => ({
  user: null,
  token: typeof window !== 'undefined' ? localStorage.getItem('token') : null,
  setUser: (user) => set({ user }),
  setToken: (token) => {
    if (token) localStorage.setItem('token', token);
    else localStorage.removeItem('token');
    set({ token });
  },
  logout: () => {
    localStorage.removeItem('token');
    set({ user: null, token: null });
  },
}));

export const useRewardStore = create((set) => ({
  rewards: [],
  setRewards: (rewards) => set({ rewards }),
  loading: false,
  setLoading: (loading) => set({ loading }),
}));
