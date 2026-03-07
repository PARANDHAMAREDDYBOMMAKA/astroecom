<script lang="ts">
  interface Props {
    rating?: number;
    maxRating?: number;
    interactive?: boolean;
    size?: 'sm' | 'md' | 'lg';
    onRate?: (rating: number) => void;
  }

  let { rating = 0, maxRating = 5, interactive = false, size = 'md', onRate }: Props = $props();

  let hoverRating = $state(0);

  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  };

  function handleClick(index: number) {
    if (interactive && onRate) {
      onRate(index);
    }
  }

  function handleMouseEnter(index: number) {
    if (interactive) {
      hoverRating = index;
    }
  }

  function handleMouseLeave() {
    hoverRating = 0;
  }

  let displayRating = $derived(hoverRating || rating);
</script>

<div
  class="flex gap-0.5"
  role={interactive ? 'slider' : 'img'}
  aria-label={`Rating: ${rating} out of ${maxRating} stars`}
  aria-valuenow={rating}
  aria-valuemin={1}
  aria-valuemax={maxRating}
>
  {#each Array(maxRating) as _, index}
    {@const filled = index < displayRating}
    <button
      type={interactive ? 'button' : undefined}
      disabled={!interactive}
      onclick={() => handleClick(index + 1)}
      onmouseenter={() => handleMouseEnter(index + 1)}
      onmouseleave={handleMouseLeave}
      class="{interactive ? 'cursor-pointer hover:scale-110 transition-transform' : 'cursor-default'} {sizeClasses[size]}"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        stroke-width="1.5"
        class="w-full h-full {filled ? 'text-amber-500' : 'text-gray-300'}"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
        />
      </svg>
    </button>
  {/each}
</div>
