<script lang="ts">
  import { cart } from '@/lib/stores/cart';
  import { toast } from '@/lib/stores/toast';

  interface Props {
    productId: string;
    productName: string;
    price: number;
    variantId?: string;
    image?: string;
    options?: Record<string, string>;
    compact?: boolean;
    quantity?: number;
  }

  let { productId, productName, price, variantId, image, options, compact = false, quantity = 1 }: Props = $props();

  let loading = $state(false);

  async function handleAddToCart() {
    loading = true;

    const result = await cart.addItem({
      productId,
      variantId,
      name: productName,
      price,
      quantity,
      image,
      options,
    });

    loading = false;

    if (result.success) {
      toast.success(`${productName} added to cart`);
      window.dispatchEvent(new CustomEvent('open-cart-drawer'));
    } else {
      toast.error(result.error || 'Failed to add to cart');
    }
  }
</script>

{#if compact}
  <button
    onclick={handleAddToCart}
    disabled={loading}
    class="w-full py-3 px-5 bg-gray-900 text-white font-semibold rounded-xl hover:bg-gray-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
  >
    {#if loading}
      <span class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
      <span>Adding...</span>
    {:else}
      <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
      </svg>
      <span>Add to Cart</span>
    {/if}
  </button>
{:else}
  <button
    onclick={handleAddToCart}
    disabled={loading}
    class="group w-full py-4 px-6 bg-gray-900 text-white font-bold text-base rounded-2xl hover:bg-gray-800 hover:shadow-lg hover:shadow-gray-900/30 active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
  >
    {#if loading}
      <span class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
      <span>Adding to Cart...</span>
    {:else}
      <svg class="w-5 h-5 transition-transform group-hover:scale-110" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
      </svg>
      <span>Add to Cart</span>
    {/if}
  </button>
{/if}
