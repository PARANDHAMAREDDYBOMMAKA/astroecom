import type { APIContext } from 'astro';

export async function GET(context: APIContext) {
  const siteUrl = import.meta.env.SITE_URL || 'https://your-domain.pages.dev';

  const robotsTxt = `# Robots.txt for EcomStore

User-agent: *
Allow: /

# Disallow admin and account areas
Disallow: /admin/
Disallow: /account/
Disallow: /api/
Disallow: /checkout/
Disallow: /auth/forgot-password
Disallow: /auth/reset-password

# Allow search engines to find the sitemap
Sitemap: ${siteUrl}/sitemap.xml
`;

  return new Response(robotsTxt, {
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
