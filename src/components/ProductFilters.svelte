<script lang="ts">
  interface Props {
    categories?: Array<{ id: string; name: string; slug: string }>;
    selectedCategory?: string;
    minPrice?: number;
    maxPrice?: number;
    sortBy?: string;
  }

  let { categories = [], selectedCategory: initialCategory = '', minPrice, maxPrice, sortBy: initialSort = 'newest' }: Props = $props();

  let selectedCategory = $state(initialCategory);
  let sortBy = $state(initialSort);
  let priceMin = $state(minPrice?.toString() || '');
  let priceMax = $state(maxPrice?.toString() || '');
  let isOpen = $state(false);

  const sortOptions = [
    { value: 'newest', label: 'Newest' },
    { value: 'price-asc', label: 'Price: Low to High' },
    { value: 'price-desc', label: 'Price: High to Low' },
    { value: 'name-asc', label: 'A - Z' },
    { value: 'name-desc', label: 'Z - A' },
    { value: 'rating', label: 'Top Rated' },
  ];

  let hasActiveFilters = $derived(selectedCategory || priceMin || priceMax || sortBy !== 'newest');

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

  function selectCategory(slug: string) {
    selectedCategory = slug;
  }
</script>

<!-- Mobile Filter Button -->
<div class="lg:hidden mb-4">
  <button
    onclick={() => (isOpen = !isOpen)}
    class="w-full py-3 px-4 bg-white border border-gray-200 rounded-lg flex items-center justify-between text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
  >
    <span class="flex items-center gap-2">
      <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 0 1-.659 1.591l-5.432 5.432a2.25 2.25 0 0 0-.659 1.591v2.927a2.25 2.25 0 0 1-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 0 0-.659-1.591L3.659 7.409A2.25 2.25 0 0 1 3 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0 1 12 3Z" />
      </svg>
      Filters
    </span>
    <span class="flex items-center gap-2">
      {#if hasActiveFilters}
        <span class="w-1.5 h-1.5 bg-gray-900 rounded-full"></span>
      {/if}
      <svg class="w-4 h-4 transition-transform {isOpen ? 'rotate-180' : ''}" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
      </svg>
    </span>
  </button>
</div>

<!-- Filter Sidebar -->
<aside class="{isOpen ? 'block' : 'hidden lg:block'}">
  <div class="space-y-6">
    <!-- Sort (moved to top for easy access) -->
    <div>
      <select
        bind:value={sortBy}
        class="w-full px-3 py-2.5 text-sm rounded-lg border border-gray-200 focus:border-gray-400 focus:ring-0 outline-none text-gray-700 bg-white cursor-pointer"
      >
        {#each sortOptions as option}
          <option value={option.value}>{option.label}</option>
        {/each}
      </select>
    </div>

    <!-- Divider -->
    <div class="h-px bg-gray-100"></div>

    <!-- Categories -->
    <div>
      <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Category</h4>
      <div class="space-y-1">
        <button
          onclick={() => selectCategory('')}
          class="w-full px-3 py-2 rounded-lg text-left text-sm transition-all {selectedCategory === '' ? 'bg-gray-900 text-white font-medium' : 'text-gray-600 hover:bg-gray-50'}"
        >
          All
        </button>
        {#each categories as category}
          <button
            onclick={() => selectCategory(category.slug)}
            class="w-full px-3 py-2 rounded-lg text-left text-sm transition-all {selectedCategory === category.slug ? 'bg-gray-900 text-white font-medium' : 'text-gray-600 hover:bg-gray-50'}"
          >
            {category.name}
          </button>
        {/each}
      </div>
    </div>

    <!-- Divider -->
    <div class="h-px bg-gray-100"></div>

    <!-- Price Range -->
    <div>
      <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Price</h4>
      <div class="flex items-center gap-2">
        <input
          type="number"
          placeholder="Min"
          bind:value={priceMin}
          class="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 focus:border-gray-400 focus:ring-0 outline-none text-gray-700"
          min="0"
        />
        <span class="text-gray-300">–</span>
        <input
          type="number"
          placeholder="Max"
          bind:value={priceMax}
          class="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 focus:border-gray-400 focus:ring-0 outline-none text-gray-700"
          min="0"
        />
      </div>
    </div>

    <!-- Divider -->
    <div class="h-px bg-gray-100"></div>

    <!-- Actions -->
    <div class="flex gap-2">
      <button
        onclick={applyFilters}
        class="flex-1 py-2.5 px-4 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-800 transition-colors"
      >
        Apply
      </button>
      {#if hasActiveFilters}
        <button
          onclick={clearFilters}
          class="py-2.5 px-4 text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          Clear
        </button>
      {/if}
    </div>
  </div>
</aside>
