import type { APIContext } from 'astro';
import { getDb } from '@/lib/db';
import { products, categories } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(context: APIContext) {
  const siteUrl = import.meta.env.SITE_URL || 'http://localhost:4321';
  const db = getDb(context.locals.runtime.env.DB);

  // Fetch all active products
  const productList = await db
    .select({
      slug: products.slug,
      updatedAt: products.updatedAt,
    })
    .from(products)
    .where(eq(products.isActive, true));

  // Fetch all categories
  const categoryList = await db
    .select({
      slug: categories.slug,
    })
    .from(categories);

  // Static pages
  const staticPages = [
    { url: '', priority: '1.0', changefreq: 'daily' },
    { url: '/products', priority: '0.9', changefreq: 'daily' },
    { url: '/cart', priority: '0.5', changefreq: 'weekly' },
    { url: '/wishlist', priority: '0.5', changefreq: 'weekly' },
    { url: '/auth/login', priority: '0.3', changefreq: 'monthly' },
    { url: '/auth/register', priority: '0.3', changefreq: 'monthly' },
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${staticPages
    .map(
      (page) => `
  <url>
    <loc>${siteUrl}${page.url}</loc>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`
    )
    .join('')}
  ${categoryList
    .map(
      (category) => `
  <url>
    <loc>${siteUrl}/products/category/${category.slug}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`
    )
    .join('')}
  ${productList
    .map(
      (product) => `
  <url>
    <loc>${siteUrl}/products/${product.slug}</loc>
    <lastmod>${new Date(product.updatedAt).toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`
    )
    .join('')}
</urlset>`;

  return new Response(sitemap.trim(), {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
