import type { APIContext } from 'astro';
import { eq, and, like, sql } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { products, productImages } from '@/lib/db/schema';

export async function GET(context: APIContext) {
  try {
    const url = new URL(context.request.url);
    const query = url.searchParams.get('q');

    if (!query || query.length < 2) {
      return new Response(JSON.stringify({ products: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = getDb(context.locals.runtime.env.DB);

    // Search products
    const results = await db
      .select({
        id: products.id,
        name: products.name,
        slug: products.slug,
        price: products.price,
      })
      .from(products)
      .where(and(
        eq(products.isActive, true),
        like(products.name, `%${query}%`)
      ))
      .limit(10);

    // Get primary images
    const productIds = results.map((p) => p.id);
    const images = productIds.length > 0
      ? await db
          .select()
          .from(productImages)
          .where(and(
            sql`${productImages.productId} IN ${productIds}`,
            eq(productImages.isPrimary, true)
          ))
      : [];

    const productsWithImages = results.map((product) => {
      const image = images.find((img) => img.productId === product.id);
      return {
        ...product,
        image: image?.url || null,
      };
    });

    return new Response(JSON.stringify({ products: productsWithImages }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Search error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
