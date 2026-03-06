<script lang="ts">
  import { onMount } from 'svelte';
  import { cart, cartItemCount } from '@/lib/stores/cart';

  let count = 0;
  let isDrawerOpen = false;

  cartItemCount.subscribe((value) => {
    count = value;
  });

  onMount(() => {
    cart.load();
  });

  function openDrawer() {
    isDrawerOpen = true;
    document.body.style.overflow = 'hidden';
    window.dispatchEvent(new CustomEvent('open-cart-drawer'));
  }
</script>

<button
  onclick={openDrawer}
  class="relative p-2 text-gray-600 hover:text-primary-600 hover:bg-gray-100 rounded-lg transition-colors"
  title="Cart"
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    stroke-width="1.5"
    stroke="currentColor"
    class="w-6 h-6"
  >
    <path
      stroke-linecap="round"
      stroke-linejoin="round"
      d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
    />
  </svg>
  {#if count > 0}
    <span
      class="absolute -top-1 -right-1 w-5 h-5 bg-primary-600 text-white text-xs font-medium rounded-full flex items-center justify-center"
    >
      {count > 99 ? '99+' : count}
    </span>
  {/if}
</button>
