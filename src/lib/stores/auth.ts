import { writable } from 'svelte/store';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'customer' | 'admin';
}

interface AuthState {
  user: User | null;
  loading: boolean;
  initialized: boolean;
}

function createAuthStore() {
  const { subscribe, set, update } = writable<AuthState>({
    user: null,
    loading: false,
    initialized: false,
  });

  return {
    subscribe,

    async init() {
      update((state) => ({ ...state, loading: true }));

      try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
          const data = await response.json();
          set({ user: data.user, loading: false, initialized: true });
        } else {
          set({ user: null, loading: false, initialized: true });
        }
      } catch (error) {
        set({ user: null, loading: false, initialized: true });
      }
    },

    setUser(user: User | null) {
      update((state) => ({ ...state, user, initialized: true }));
    },

    logout() {
      set({ user: null, loading: false, initialized: true });
    },
  };
}

export const auth = createAuthStore();
