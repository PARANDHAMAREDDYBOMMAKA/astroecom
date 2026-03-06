<script lang="ts">
  export let categories: Array<{ id: string; name: string; slug: string }> = [];
  export let selectedCategory: string = '';
  export let minPrice: number | undefined = undefined;
  export let maxPrice: number | undefined = undefined;
  export let sortBy: string = 'newest';

  let priceMin = minPrice?.toString() || '';
  let priceMax = maxPrice?.toString() || '';
  let isOpen = false;

  const sortOptions = [
    { value: 'newest', label: 'Newest' },
    { value: 'price-asc', label: 'Price: Low to High' },
    { value: 'price-desc', label: 'Price: High to Low' },
    { value: 'name-asc', label: 'Name: A-Z' },
    { value: 'name-desc', label: 'Name: Z-A' },
    { value: 'rating', label: 'Top Rated' },
  ];

  function applyFilters() {
    const url = new URL(window.location.href);

    if (selectedCategory) {
      url.searchParams.set('category', selectedCategory);
    } else {
      url.searchParams.delete('category');
    }

    if (priceMin) {
      url.searchParams.set('minPrice', priceMin);
    } else {
      url.searchParams.delete('minPrice');
    }

    if (priceMax) {
      url.searchParams.set('maxPrice', priceMax);
    } else {
      url.searchParams.delete('maxPrice');
    }

    if (sortBy !== 'newest') {
      url.searchParams.set('sort', sortBy);
    } else {
      url.searchParams.delete('sort');
    }

    url.searchParams.delete('page');
    window.location.href = url.toString();
  }

  function clearFilters() {
    window.location.href = window.location.pathname;
  }
</script>

<div class="lg:hidden mb-4">
  <button
    onclick={() => (isOpen = !isOpen)}
    class="btn-secondary w-full flex items-center justify-center gap-2"
  >
    <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
    </svg>
    Filters
  </button>
</div>

<aside class="card p-4 {isOpen ? '' : 'hidden lg:block'}">
  <div class="space-y-6">
    <!-- Categories -->
    <div>
      <h3 class="font-semibold mb-3">Categories</h3>
      <div class="space-y-2">
        <label class="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name="category"
            value=""
            bind:group={selectedCategory}
            class="w-4 h-4 text-primary-600"
          />
          <span>All Products</span>
        </label>
        {#each categories as category}
          <label class="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="category"
              value={category.slug}
              bind:group={selectedCategory}
              class="w-4 h-4 text-primary-600"
            />
            <span>{category.name}</span>
          </label>
        {/each}
      </div>
    </div>

    <!-- Price Range -->
    <div>
      <h3 class="font-semibold mb-3">Price Range</h3>
      <div class="flex gap-2 items-center">
        <input
          type="number"
          placeholder="Min"
          bind:value={priceMin}
          class="input w-full"
          min="0"
        />
        <span class="text-gray-400">-</span>
        <input
          type="number"
          placeholder="Max"
          bind:value={priceMax}
          class="input w-full"
          min="0"
        />
      </div>
    </div>

    <!-- Sort By -->
    <div>
      <h3 class="font-semibold mb-3">Sort By</h3>
      <select bind:value={sortBy} class="input w-full">
        {#each sortOptions as option}
          <option value={option.value}>{option.label}</option>
        {/each}
      </select>
    </div>

    <!-- Actions -->
    <div class="flex gap-2">
      <button onclick={applyFilters} class="btn-primary flex-1">
        Apply
      </button>
      <button onclick={clearFilters} class="btn-secondary">
        Clear
      </button>
    </div>
  </div>
</aside>
