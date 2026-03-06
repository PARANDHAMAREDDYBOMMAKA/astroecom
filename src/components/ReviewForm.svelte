<script lang="ts">
  import StarRating from './StarRating.svelte';
  import { toast } from '@/lib/stores/toast';

  export let productId: string;
  export let onSuccess: (() => void) | undefined = undefined;

  let rating = 0;
  let title = '';
  let content = '';
  let loading = false;
  let errors: Record<string, string> = {};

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

<form onsubmit={handleSubmit} class="space-y-4">
  <div>
    <label class="label">Your Rating *</label>
    <StarRating
      {rating}
      interactive={true}
      size="lg"
      onRate={(r) => (rating = r)}
    />
    {#if errors.rating}
      <p class="text-red-500 text-sm mt-1">{errors.rating}</p>
    {/if}
  </div>

  <div>
    <label for="review-title" class="label">Review Title</label>
    <input
      id="review-title"
      type="text"
      bind:value={title}
      placeholder="Sum up your review"
      class="input"
    />
  </div>

  <div>
    <label for="review-content" class="label">Your Review *</label>
    <textarea
      id="review-content"
      bind:value={content}
      placeholder="Share your experience with this product"
      rows="4"
      class="input"
    ></textarea>
    {#if errors.content}
      <p class="text-red-500 text-sm mt-1">{errors.content}</p>
    {/if}
  </div>

  <button type="submit" disabled={loading} class="btn-primary">
    {#if loading}
      <span class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
    {/if}
    Submit Review
  </button>
</form>
