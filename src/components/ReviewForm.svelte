<script lang="ts">
  import StarRating from './StarRating.svelte';
  import { toast } from '@/lib/stores/toast';

  interface Props {
    productId: string;
    onSuccess?: () => void;
  }

  let { productId, onSuccess }: Props = $props();

  let rating = $state(0);
  let title = $state('');
  let content = $state('');
  let loading = $state(false);
  let errors: Record<string, string> = $state({});

  async function handleSubmit(e: Event) {
    e.preventDefault();
    errors = {};

    if (rating === 0) {
      errors.rating = 'Please select a rating';
    }

    if (!content.trim()) {
      errors.content = 'Please write a review';
    }

    if (Object.keys(errors).length > 0) {
      return;
    }

    loading = true;

    try {
      const response = await fetch(`/api/products/${productId}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, title, content }),
      });

      if (response.ok) {
        toast.success('Review submitted successfully');
        rating = 0;
        title = '';
        content = '';
        onSuccess?.();
      } else if (response.status === 401) {
        toast.error('Please log in to leave a review');
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to submit review');
      }
    } catch (error) {
      toast.error('Something went wrong');
    } finally {
      loading = false;
    }
  }
</script>

<form onsubmit={handleSubmit} class="space-y-5">
  <div>
    <label class="block text-sm font-medium text-gray-700 mb-2">Your Rating <span class="text-red-500">*</span></label>
    <div class="flex items-center gap-1">
      {#each [1, 2, 3, 4, 5] as star}
        <button
          type="button"
          onclick={() => rating = star}
          class="p-1 hover:scale-110 transition-transform"
        >
          <svg
            class="w-8 h-8 {star <= rating ? 'text-amber-500 fill-amber-500' : 'text-gray-300'}"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="1.5"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
              fill={star <= rating ? 'currentColor' : 'none'}
            />
          </svg>
        </button>
      {/each}
    </div>
    {#if errors.rating}
      <p class="text-red-500 text-sm mt-2">{errors.rating}</p>
    {/if}
  </div>

  <div>
    <label for="review-title" class="block text-sm font-medium text-gray-700 mb-2">Review Title</label>
    <input
      id="review-title"
      type="text"
      bind:value={title}
      placeholder="Sum up your review in a few words"
      class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10 outline-none transition-all text-gray-900 placeholder:text-gray-400"
    />
  </div>

  <div>
    <label for="review-content" class="block text-sm font-medium text-gray-700 mb-2">Your Review <span class="text-red-500">*</span></label>
    <textarea
      id="review-content"
      bind:value={content}
      placeholder="Share your experience with this product..."
      rows="4"
      class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10 outline-none transition-all text-gray-900 placeholder:text-gray-400 resize-none"
    ></textarea>
    {#if errors.content}
      <p class="text-red-500 text-sm mt-2">{errors.content}</p>
    {/if}
  </div>

  <button
    type="submit"
    disabled={loading}
    class="w-full py-3.5 px-6 bg-gray-900 text-white font-semibold rounded-xl hover:bg-gray-800 focus:ring-4 focus:ring-gray-900/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
  >
    {#if loading}
      <svg class="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      Submitting...
    {:else}
      <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
      </svg>
      Submit Review
    {/if}
  </button>
</form>
