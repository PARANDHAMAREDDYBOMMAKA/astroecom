<script lang="ts">
  interface Props {
    images?: Array<{ url: string; alt?: string }>;
  }

  let { images = [] }: Props = $props();

  let currentIndex = $state(0);
  let isZoomed = $state(false);
  let zoomPosition = $state({ x: 50, y: 50 });

  let currentImage = $derived(images[currentIndex] || { url: '/placeholder-product.jpg', alt: 'Product' });

  function selectImage(index: number) {
    currentIndex = index;
  }

  function nextImage() {
    currentIndex = (currentIndex + 1) % images.length;
  }

  function prevImage() {
    currentIndex = (currentIndex - 1 + images.length) % images.length;
  }

  function handleMouseMove(e: MouseEvent) {
    if (!isZoomed) return;
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    zoomPosition = {
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    };
  }
</script>

<div class="space-y-4">
  <!-- Main Image -->
  <div class="relative aspect-square overflow-hidden rounded-xl bg-gray-100">
    <div
      class="w-full h-full cursor-zoom-in"
      onmouseenter={() => (isZoomed = true)}
      onmouseleave={() => (isZoomed = false)}
      onmousemove={handleMouseMove}
    >
      <img
        src={currentImage.url}
        alt={currentImage.alt || 'Product image'}
        class="w-full h-full object-cover transition-transform duration-200"
        style={isZoomed ? `transform: scale(2); transform-origin: ${zoomPosition.x}% ${zoomPosition.y}%` : ''}
      />
    </div>

    {#if images.length > 1}
      <button
        onclick={prevImage}
        class="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 hover:bg-white rounded-full shadow-lg flex items-center justify-center transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      <button
        onclick={nextImage}
        class="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 hover:bg-white rounded-full shadow-lg flex items-center justify-center transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
        </svg>
      </button>
    {/if}
  </div>

  <!-- Thumbnails -->
  {#if images.length > 1}
    <div class="flex gap-2 overflow-x-auto pb-2">
      {#each images as image, index}
        <button
          onclick={() => selectImage(index)}
          class="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-colors {index === currentIndex ? 'border-primary-600' : 'border-transparent hover:border-gray-300'}"
        >
          <img
            src={image.url}
            alt={image.alt || `Thumbnail ${index + 1}`}
            class="w-full h-full object-cover"
          />
        </button>
      {/each}
    </div>
  {/if}
</div>
