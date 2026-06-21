import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isBiometricEnrolled: boolean;
  setUser: (user: User) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  setBiometricEnrolled: (enrolled: boolean) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
  hydrate: () => void;
}

export const useAuthStore = create<AuthState>()(
  immer((set) => ({
    user: null,
    accessToken: null,
    refreshToken: null,
    isAuthenticated: false,
    isLoading: false,
    isBiometricEnrolled: false,

    setUser: (user: User) => {
      set(state => { state.user = user; state.isAuthenticated = true; });
    },
    setTokens: (accessToken: string, refreshToken: string) => {
      set(state => { state.accessToken = accessToken; state.refreshToken = refreshToken; state.isAuthenticated = true; });
    },
    setBiometricEnrolled: (enrolled: boolean) => {
      set(state => { state.isBiometricEnrolled = enrolled; });
    },
    logout: () => {
      set(state => { state.user = null; state.accessToken = null; state.refreshToken = null; state.isAuthenticated = false; });
    },
    setLoading: (loading: boolean) => {
      set(state => { state.isLoading = loading; });
    },
    hydrate: () => {
      // No persistence in preview — always start logged out
      set(state => { state.isLoading = false; });
    },
  })),
);
