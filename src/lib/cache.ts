// Cache control headers for different content types

export const cacheHeaders = {
  // Static assets - cache for 1 year
  static: {
    'Cache-Control': 'public, max-age=31536000, immutable',
  },

  // API responses - no cache
  api: {
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    Pragma: 'no-cache',
  },

  // Product pages - cache for 1 hour, stale-while-revalidate for 1 day
  product: {
    'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
  },

  // Category/listing pages - cache for 5 minutes
  listing: {
    'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
  },

  // User-specific pages - private cache
  private: {
    'Cache-Control': 'private, no-cache, must-revalidate',
  },

  // Sitemap/robots - cache for 1 hour
  seo: {
    'Cache-Control': 'public, max-age=3600',
  },
};

// Helper to add cache headers to a Response
export function withCacheHeaders(
  response: Response,
  type: keyof typeof cacheHeaders
): Response {
  const headers = new Headers(response.headers);
  const cacheConfig = cacheHeaders[type];

  for (const [key, value] of Object.entries(cacheConfig)) {
    headers.set(key, value);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// Helper for Cloudflare edge caching
export function getEdgeCacheKey(request: Request, vary: string[] = []): string {
  const url = new URL(request.url);
  const baseKey = `${url.pathname}${url.search}`;

  if (vary.length === 0) {
    return baseKey;
  }

  const varyParts = vary
    .map((header) => `${header}:${request.headers.get(header) || ''}`)
    .join('|');

  return `${baseKey}|${varyParts}`;
}
