<script lang="ts">
  import { onMount } from 'svelte';

  let query = '';
  let results: Array<{ id: string; name: string; slug: string; price: number; image?: string }> = [];
  let isOpen = false;
  let loading = false;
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
      placeholder="Search products..."
      class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
    />
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      stroke-width="1.5"
      stroke="currentColor"
      class="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
    >
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
      />
    </svg>
    {#if loading}
      <div class="absolute right-3 top-1/2 -translate-y-1/2">
        <div class="w-4 h-4 border-2 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    {/if}
  </div>

  {#if isOpen && results.length > 0}
    <div class="absolute top-full left-0 right-0 mt-2 bg-white rounded-lg shadow-lg border max-h-96 overflow-y-auto z-50">
      {#each results as product}
        <a
          href={`/products/${product.slug}`}
          class="flex items-center gap-4 p-3 hover:bg-gray-50 transition-colors"
        >
          <img
            src={product.image || '/placeholder-product.jpg'}
            alt={product.name}
            class="w-12 h-12 object-cover rounded"
          />
          <div class="flex-1 min-w-0">
            <p class="font-medium text-gray-900 truncate">{product.name}</p>
            <p class="text-sm text-primary-600">{formatPrice(product.price)}</p>
          </div>
        </a>
      {/each}
      <a
        href={`/products?search=${encodeURIComponent(query)}`}
        class="block p-3 text-center text-primary-600 hover:bg-gray-50 border-t"
      >
        View all results
      </a>
    </div>
  {/if}
</form>
