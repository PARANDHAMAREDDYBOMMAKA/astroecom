<script lang="ts">
  import { onMount } from 'svelte';

  let query = $state('');
  let results: Array<{ id: string; name: string; slug: string; price: number; image?: string }> = $state([]);
  let isOpen = $state(false);
  let loading = $state(false);
  let debounceTimer: ReturnType<typeof setTimeout>;

  async function search() {
    if (query.length < 2) {
      results = [];
      isOpen = false;
      return;
    }

    loading = true;

    try {
      const response = await fetch(`/api/products/search?q=${encodeURIComponent(query)}`);
      if (response.ok) {
        const data = await response.json();
        results = data.products || [];
        isOpen = results.length > 0;
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      loading = false;
    }
  }

  function handleInput() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(search, 300);
  }

  function handleFocus() {
    if (results.length > 0) {
      isOpen = true;
    }
  }

  function handleBlur() {
    setTimeout(() => {
      isOpen = false;
    }, 200);
  }

  function formatPrice(amount: number) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  }

  function handleSubmit(e: Event) {
    e.preventDefault();
    if (query) {
      window.location.href = `/products?search=${encodeURIComponent(query)}`;
    }
  }
</script>

<form onsubmit={handleSubmit} class="relative w-full">
  <div class="relative">
    <input
      type="search"
      bind:value={query}
      oninput={handleInput}
      onfocus={handleFocus}
      onblur={handleBlur}
      placeholder="What are you looking for?"
      class="w-full pl-14 pr-6 py-5 bg-white/10 backdrop-blur-sm border-2 border-white/20 rounded-2xl text-white text-lg placeholder-white/40 focus:outline-none focus:border-white focus:bg-white/15 transition-all"
    />
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      stroke-width="2"
      stroke="currentColor"
      class="w-6 h-6 absolute left-5 top-1/2 -translate-y-1/2 text-white/50"
    >
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
      />
    </svg>
    {#if loading}
      <div class="absolute right-5 top-1/2 -translate-y-1/2">
        <div class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
      </div>
    {:else if query.length > 0}
      <button
        type="submit"
        class="absolute right-4 top-1/2 -translate-y-1/2 px-4 py-2 bg-white text-gray-900 font-semibold rounded-xl hover:bg-gray-100 transition-colors"
      >
        Search
      </button>
    {/if}
  </div>

  {#if isOpen && results.length > 0}
    <div class="absolute top-full left-0 right-0 mt-4 bg-white rounded-2xl shadow-2xl border border-gray-100 max-h-96 overflow-y-auto z-50">
      <div class="p-2">
        {#each results as product}
          <a
            href={`/products/${product.slug}`}
            class="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors group"
          >
            <div class="w-14 h-14 bg-gray-100 rounded-xl overflow-hidden flex-shrink-0">
              <img
                src={product.image || '/placeholder-product.jpg'}
                alt={product.name}
                class="w-full h-full object-cover group-hover:scale-110 transition-transform"
              />
            </div>
            <div class="flex-1 min-w-0">
              <p class="font-semibold text-gray-900 truncate">{product.name}</p>
              <p class="text-sm font-medium text-gray-900">{formatPrice(product.price)}</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-gray-300 group-hover:text-gray-900 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
            </svg>
          </a>
        {/each}
      </div>
      <a
        href={`/products?search=${encodeURIComponent(query)}`}
        class="flex items-center justify-center gap-2 p-4 text-center font-semibold text-gray-900 hover:bg-gray-50 border-t border-gray-100 transition-colors"
      >
        View all results
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
        </svg>
      </a>
    </div>
  {/if}
</form>
