import { writable, derived, get } from 'svelte/store';

export interface CartItem {
  id: string;
  productId: string;
  variantId?: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  options?: Record<string, string>;
}

interface CartState {
  items: CartItem[];
  loading: boolean;
}

function createCartStore() {
  const { subscribe, set, update } = writable<CartState>({
    items: [],
    loading: false,
  });

  return {
    subscribe,

    async load() {
      update((state) => ({ ...state, loading: true }));

      try {
        const response = await fetch('/api/cart');
        if (response.ok) {
          const data = await response.json();
          set({ items: data.items || [], loading: false });
        } else {
          set({ items: [], loading: false });
        }
      } catch (error) {
        console.error('Failed to load cart:', error);
        set({ items: [], loading: false });
      }
    },

    async addItem(item: Omit<CartItem, 'id'>) {
      update((state) => ({ ...state, loading: true }));

      try {
        const response = await fetch('/api/cart/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item),
        });

        if (response.ok) {
          const data = await response.json();
          update((state) => ({
            items: data.items || state.items,
            loading: false,
          }));
          return { success: true };
        } else {
          update((state) => ({ ...state, loading: false }));
          const error = await response.json();
          return { success: false, error: error.message };
        }
      } catch (error) {
        update((state) => ({ ...state, loading: false }));
        return { success: false, error: 'Failed to add item' };
      }
    },

    async updateQuantity(itemId: string, quantity: number) {
      update((state) => ({ ...state, loading: true }));

      try {
        const response = await fetch(`/api/cart/items/${itemId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ quantity }),
        });

        if (response.ok) {
          const data = await response.json();
          update((state) => ({
            items: data.items || state.items,
            loading: false,
          }));
        } else {
          update((state) => ({ ...state, loading: false }));
        }
      } catch (error) {
        update((state) => ({ ...state, loading: false }));
      }
    },

    async removeItem(itemId: string) {
      update((state) => ({ ...state, loading: true }));

      try {
        const response = await fetch(`/api/cart/items/${itemId}`, {
          method: 'DELETE',
        });

        if (response.ok) {
          const data = await response.json();
          update((state) => ({
            items: data.items || state.items,
            loading: false,
          }));
        } else {
          update((state) => ({ ...state, loading: false }));
        }
      } catch (error) {
        update((state) => ({ ...state, loading: false }));
      }
    },

    async clear() {
      update((state) => ({ ...state, loading: true }));

      try {
        const response = await fetch('/api/cart', { method: 'DELETE' });

        if (response.ok) {
          set({ items: [], loading: false });
        } else {
          update((state) => ({ ...state, loading: false }));
        }
      } catch (error) {
        update((state) => ({ ...state, loading: false }));
      }
    },

    reset() {
      set({ items: [], loading: false });
    },
  };
}

export const cart = createCartStore();

export const cartItemCount = derived(cart, ($cart) =>
  $cart.items.reduce((sum, item) => sum + item.quantity, 0)
);

export const cartTotal = derived(cart, ($cart) =>
  $cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0)
);
