<script lang="ts">
  import { toast } from '@/lib/stores/toast';

  interface Props {
    productId: string;
    isInWishlist?: boolean;
    variant?: 'card' | 'page';
  }

  let { productId, isInWishlist = false, variant = 'page' }: Props = $props();

  let loading = $state(false);
  let inWishlist = $state(isInWishlist);

  async function toggle() {
    loading = true;

    try {
      const response = await fetch('/api/wishlist', {
        method: inWishlist ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      });

      if (response.ok) {
        inWishlist = !inWishlist;
        toast.success(inWishlist ? 'Added to wishlist' : 'Removed from wishlist');
      } else if (response.status === 401) {
        toast.error('Please log in to save items');
      } else {
        toast.error('Something went wrong');
      }
    } catch (error) {
      toast.error('Something went wrong');
    } finally {
      loading = false;
    }
  }
</script>

<button
  onclick={toggle}
  disabled={loading}
  class="p-2 bg-white rounded-full shadow-md hover:shadow-lg transition-shadow disabled:opacity-50"
  title={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    stroke-width="1.5"
    stroke="currentColor"
    class="w-5 h-5 {inWishlist ? 'fill-red-500 text-red-500' : 'fill-none text-gray-600'}"
  >
    <path
      stroke-linecap="round"
      stroke-linejoin="round"
      d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
    />
  </svg>
</button>
