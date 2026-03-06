<script lang="ts">
  import { onMount } from 'svelte';
  import { cart, cartTotal } from '@/lib/stores/cart';
  import { slide } from 'svelte/transition';

  let isOpen = false;
  let items: typeof $cart.items = [];
  let loading = false;
  let total = 0;

  cart.subscribe((state) => {
    items = state.items;
    loading = state.loading;
  });

  cartTotal.subscribe((value) => {
    total = value;
  });

  onMount(() => {
    window.addEventListener('open-cart-drawer', () => {
      isOpen = true;
      document.body.style.overflow = 'hidden';
    });
  });

  function close() {
    isOpen = false;
    document.body.style.overflow = '';
  }

  function formatPrice(amount: number) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  }

  async function updateQuantity(itemId: string, quantity: number) {
    if (quantity < 1) {
      await cart.removeItem(itemId);
    } else {
      await cart.updateQuantity(itemId, quantity);
    }
  }

  async function removeItem(itemId: string) {
    await cart.removeItem(itemId);
  }
</script>

{#if isOpen}
  <!-- Backdrop -->
  <div
    class="fixed inset-0 bg-black/50 z-50"
    onclick={close}
    transition:slide={{ duration: 300, axis: 'x' }}
  ></div>

  <!-- Drawer -->
  <div
    class="fixed top-0 right-0 bottom-0 w-full max-w-md bg-white shadow-xl z-50 flex flex-col"
    transition:slide={{ duration: 300, axis: 'x' }}
  >
    <!-- Header -->
    <div class="flex items-center justify-between p-4 border-b">
      <h2 class="text-lg font-semibold">Your Cart ({items.length})</h2>
      <button
        onclick={close}
        class="p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>

    <!-- Items -->
    <div class="flex-1 overflow-y-auto p-4">
      {#if items.length === 0}
        <div class="text-center py-12">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="1.5"
            stroke="currentColor"
            class="w-16 h-16 mx-auto text-gray-300 mb-4"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
            />
          </svg>
          <p class="text-gray-500">Your cart is empty</p>
          <a href="/products" class="btn-primary mt-4 inline-block" onclick={close}>
            Continue Shopping
          </a>
        </div>
      {:else}
        <ul class="space-y-4">
          {#each items as item (item.id)}
            <li class="flex gap-4">
              <img
                src={item.image || '/placeholder-product.jpg'}
                alt={item.name}
                class="w-20 h-20 object-cover rounded-lg"
              />
              <div class="flex-1 min-w-0">
                <h3 class="font-medium truncate">{item.name}</h3>
                {#if item.options}
                  <p class="text-sm text-gray-500">
                    {Object.values(item.options).join(' / ')}
                  </p>
                {/if}
                <p class="text-primary-600 font-medium mt-1">
                  {formatPrice(item.price)}
                </p>
                <div class="flex items-center gap-2 mt-2">
                  <button
                    onclick={() => updateQuantity(item.id, item.quantity - 1)}
                    class="w-8 h-8 flex items-center justify-center border rounded hover:bg-gray-50"
                    disabled={loading}
                  >
                    -
                  </button>
                  <span class="w-8 text-center">{item.quantity}</span>
                  <button
                    onclick={() => updateQuantity(item.id, item.quantity + 1)}
                    class="w-8 h-8 flex items-center justify-center border rounded hover:bg-gray-50"
                    disabled={loading}
                  >
                    +
                  </button>
                  <button
                    onclick={() => removeItem(item.id)}
                    class="ml-auto text-red-600 text-sm hover:underline"
                    disabled={loading}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </li>
          {/each}
        </ul>
      {/if}
    </div>

    <!-- Footer -->
    {#if items.length > 0}
      <div class="border-t p-4 space-y-4">
        <div class="flex justify-between text-lg font-semibold">
          <span>Subtotal</span>
          <span>{formatPrice(total)}</span>
        </div>
        <p class="text-sm text-gray-500">Shipping and taxes calculated at checkout.</p>
        <div class="space-y-2">
          <a href="/checkout" class="btn-primary w-full text-center block" onclick={close}>
            Checkout
          </a>
          <a href="/cart" class="btn-secondary w-full text-center block" onclick={close}>
            View Cart
          </a>
        </div>
      </div>
    {/if}
  </div>
{/if}
