<script lang="ts">
  import { onMount } from 'svelte';
  import { cart } from '@/lib/stores/cart';

  interface Props {
    productId: string;
    productName: string;
    price: number;
    image?: string | null;
  }

  let { productId, productName, price, image = null }: Props = $props();

  let isLoading = $state(false);
  let isAdded = $state(false);
  let cartItem = $state<{ id: string; quantity: number } | null>(null);

  onMount(() => {
    cart.load();
  });

  $effect(() => {
    const unsubscribe = cart.subscribe((state) => {
      const item = state.items.find((i) => i.productId === productId);
      if (item) {
        cartItem = { id: item.id, quantity: item.quantity };
      } else {
        cartItem = null;
      }
    });
    return unsubscribe;
  });

  async function handleAddToCart(e: Event) {
    e.preventDefault();
    e.stopPropagation();

    if (isLoading || isAdded) return;

    isLoading = true;

    try {
      const response = await fetch('/api/cart/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, quantity: 1 }),
      });

      if (response.ok) {
        isAdded = true;
        cart.load();

        setTimeout(() => {
          isAdded = false;
        }, 2000);
      }
    } catch (error) {
      console.error('Failed to add to cart:', error);
    } finally {
      isLoading = false;
    }
  }

  async function updateQuantity(e: Event, delta: number) {
    e.preventDefault();
    e.stopPropagation();

    if (!cartItem || isLoading) return;

    const newQuantity = cartItem.quantity + delta;

    if (newQuantity < 1) {
      await removeFromCart(e);
      return;
    }

    isLoading = true;

    try {
      await cart.updateQuantity(cartItem.id, newQuantity);
    } catch (error) {
      console.error('Failed to update quantity:', error);
    } finally {
      isLoading = false;
    }
  }

  async function removeFromCart(e: Event) {
    e.preventDefault();
    e.stopPropagation();

    if (!cartItem || isLoading) return;

    isLoading = true;

    try {
      await cart.removeItem(cartItem.id);
    } catch (error) {
      console.error('Failed to remove from cart:', error);
    } finally {
      isLoading = false;
    }
  }
</script>

{#if cartItem}
  <div class="w-full flex items-center gap-2">
    <div class="flex items-center bg-gray-100 rounded-xl flex-1">
      <button
        onclick={(e) => updateQuantity(e, -1)}
        disabled={isLoading}
        class="w-10 h-10 flex items-center justify-center text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded-l-xl transition-colors disabled:opacity-50"
      >
        {#if cartItem.quantity === 1}
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        {:else}
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M20 12H4" />
          </svg>
        {/if}
      </button>
      <span class="flex-1 text-center font-semibold text-gray-900">{cartItem.quantity}</span>
      <button
        onclick={(e) => updateQuantity(e, 1)}
        disabled={isLoading}
        class="w-10 h-10 flex items-center justify-center text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded-r-xl transition-colors disabled:opacity-50"
      >
        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
        </svg>
      </button>
    </div>
    <button
      onclick={removeFromCart}
      disabled={isLoading}
      class="w-10 h-10 flex items-center justify-center bg-red-50 text-red-500 hover:bg-red-100 rounded-xl transition-colors disabled:opacity-50"
      title="Remove from cart"
    >
      <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
      </svg>
    </button>
  </div>
{:else}
  <button
    onclick={handleAddToCart}
    disabled={isLoading}
    class="w-full py-3 px-4 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 {isAdded ? 'bg-green-500 text-white' : 'bg-gray-900 text-white hover:bg-gray-800'}"
  >
    {#if isLoading}
      <svg class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      <span>Adding...</span>
    {:else if isAdded}
      <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
      </svg>
      <span>Added!</span>
    {:else}
      <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z" />
      </svg>
      <span>Add to Cart</span>
    {/if}
  </button>
{/if}
