<script lang="ts">
  import { cart } from '@/lib/stores/cart';
  import { toast } from '@/lib/stores/toast';

  export let productId: string;
  export let productName: string;
  export let price: number;
  export let variantId: string | undefined = undefined;
  export let image: string | undefined = undefined;
  export let options: Record<string, string> | undefined = undefined;
  export let compact: boolean = false;
  export let quantity: number = 1;

  let loading = false;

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
    class="btn-primary w-full"
  >
    {#if loading}
      <span class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
    {/if}
    Add to Cart
  </button>
{:else}
  <button
    onclick={handleAddToCart}
    disabled={loading}
    class="btn-primary btn-lg w-full"
  >
    {#if loading}
      <span class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
    {/if}
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-5 h-5 mr-2">
      <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z" />
    </svg>
    Add to Cart
  </button>
{/if}
