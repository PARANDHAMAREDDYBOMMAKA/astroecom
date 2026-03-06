import type { APIContext } from 'astro';
import { eq, sql, and } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import {
  products,
  productImages,
  productVariants,
  categories,
  reviews,
} from '@/lib/db/schema';

export async function GET(context: APIContext) {
  try {
    const { id } = context.params;

    if (!id) {
      return new Response(JSON.stringify({ error: 'Product ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = getDb(context.locals.runtime.env.DB);

    // Get product by ID or slug
    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.slug, id))
      .limit(1);

    if (!product) {
      // Try by ID
      const [productById] = await db
        .select()
        .from(products)
        .where(eq(products.id, id))
        .limit(1);

      if (!productById || !productById.isActive) {
        return new Response(JSON.stringify({ error: 'Product not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return getProductDetails(db, productById);
    }

    if (!product.isActive) {
      return new Response(JSON.stringify({ error: 'Product not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return getProductDetails(db, product);
  } catch (error) {
    console.error('Get product error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

async function getProductDetails(db: any, product: any) {
  // Get images
  const images = await db
    .select()
    .from(productImages)
    .where(eq(productImages.productId, product.id))
    .orderBy(productImages.sortOrder);

  // Get variants
  const variants = await db
    .select()
    .from(productVariants)
    .where(and(
      eq(productVariants.productId, product.id),
      eq(productVariants.isActive, true)
    ));

  // Get category
  let category = null;
  if (product.categoryId) {
    const [cat] = await db
      .select()
      .from(categories)
      .where(eq(categories.id, product.categoryId))
      .limit(1);
    category = cat || null;
  }

  // Get review stats
  const reviewStats = await db
    .select({
      avgRating: sql<number>`avg(${reviews.rating})`,
      reviewCount: sql<number>`count(*)`,
    })
    .from(reviews)
    .where(and(
      eq(reviews.productId, product.id),
      eq(reviews.isApproved, true)
    ));

  return new Response(JSON.stringify({
    product: {
      ...product,
      images,
      variants,
      category,
      rating: reviewStats[0]?.avgRating || 0,
      reviewCount: reviewStats[0]?.reviewCount || 0,
    },
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
