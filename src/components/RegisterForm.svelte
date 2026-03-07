<script lang="ts">
  import { auth } from '@/lib/stores/auth';
  import { toast } from '@/lib/stores/toast';

  interface Props {
    redirectTo?: string;
  }

  let { redirectTo = '/account' }: Props = $props();

  let name = $state('');
  let email = $state('');
  let password = $state('');
  let confirmPassword = $state('');
  let loading = $state(false);
  let showPassword = $state(false);
  let agreed = $state(false);
  let errors: Record<string, string[]> = $state({});

  async function handleSubmit(e: Event) {
    e.preventDefault();
    loading = true;
    errors = {};

    if (password !== confirmPassword) {
      errors.confirmPassword = ['Passwords do not match'];
      loading = false;
      return;
    }

    if (!agreed) {
      toast.error('Please agree to the Terms and Privacy Policy');
      loading = false;
      return;
    }

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success('Account created successfully! Please sign in.');
        // Redirect to login page after successful registration
        window.location.href = `/auth/login?redirect=${encodeURIComponent(redirectTo)}`;
      } else {
        if (data.details) {
          errors = data.details;
        } else {
          toast.error(data.error || 'Registration failed');
        }
      }
    } catch (error) {
      toast.error('Something went wrong');
    } finally {
      loading = false;
    }
  }
</script>

<form onsubmit={handleSubmit} class="space-y-4">
  <!-- Name and Email in a row on larger screens -->
  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <div>
      <label for="name" class="block text-sm font-medium text-gray-700 mb-1.5">
        Full name
      </label>
      <input
        id="name"
        type="text"
        bind:value={name}
        required
        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10 outline-none transition-all text-gray-900 placeholder:text-gray-400"
        class:border-red-500={errors.name}
        placeholder="John Doe"
      />
      {#if errors.name}
        <p class="text-red-500 text-xs mt-1">{errors.name[0]}</p>
      {/if}
    </div>

    <div>
      <label for="email" class="block text-sm font-medium text-gray-700 mb-1.5">
        Email
      </label>
      <input
        id="email"
        type="email"
        bind:value={email}
        required
        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10 outline-none transition-all text-gray-900 placeholder:text-gray-400"
        class:border-red-500={errors.email}
        placeholder="you@example.com"
      />
      {#if errors.email}
        <p class="text-red-500 text-xs mt-1">{errors.email[0]}</p>
      {/if}
    </div>
  </div>

  <!-- Password and Confirm in a row -->
  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <div>
      <label for="password" class="block text-sm font-medium text-gray-700 mb-1.5">
        Password
      </label>
      <div class="relative">
        <input
          id="password"
          type={showPassword ? 'text' : 'password'}
          bind:value={password}
          required
          minlength="8"
          class="w-full px-4 py-2.5 pr-10 rounded-xl border border-gray-200 focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10 outline-none transition-all text-gray-900 placeholder:text-gray-400"
          class:border-red-500={errors.password}
          placeholder="Min 8 characters"
        />
        <button
          type="button"
          onclick={() => showPassword = !showPassword}
          class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
        >
          {#if showPassword}
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
            </svg>
          {:else}
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          {/if}
        </button>
      </div>
      {#if errors.password}
        <p class="text-red-500 text-xs mt-1">{errors.password[0]}</p>
      {/if}
    </div>

    <div>
      <label for="confirmPassword" class="block text-sm font-medium text-gray-700 mb-1.5">
        Confirm password
      </label>
      <input
        id="confirmPassword"
        type={showPassword ? 'text' : 'password'}
        bind:value={confirmPassword}
        required
        class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10 outline-none transition-all text-gray-900 placeholder:text-gray-400"
        class:border-red-500={errors.confirmPassword}
        placeholder="Confirm password"
      />
      {#if errors.confirmPassword}
        <p class="text-red-500 text-xs mt-1">{errors.confirmPassword[0]}</p>
      {/if}
    </div>
  </div>

  <div>
    <label class="flex items-center gap-2.5 cursor-pointer">
      <input
        type="checkbox"
        bind:checked={agreed}
        class="w-4 h-4 rounded border-gray-300 text-gray-900 focus:ring-gray-900"
      />
      <span class="text-sm text-gray-600">
        I agree to the <a href="/terms" class="text-gray-900 font-medium hover:underline">Terms</a> and <a href="/privacy" class="text-gray-900 font-medium hover:underline">Privacy Policy</a>
      </span>
    </label>
  </div>

  <button
    type="submit"
    disabled={loading}
    class="w-full py-3 px-4 bg-gray-900 text-white font-medium rounded-xl hover:bg-gray-800 focus:ring-4 focus:ring-gray-900/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
  >
    {#if loading}
      <svg class="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
    {/if}
    Create account
  </button>
</form>
