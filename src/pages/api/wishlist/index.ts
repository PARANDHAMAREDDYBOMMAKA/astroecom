import type { APIContext } from 'astro';
import { eq, and, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { wishlists, products, productImages } from '@/lib/db/schema';
import { requireAuth } from '@/lib/auth/middleware';

const wishlistSchema = z.object({
  productId: z.string().min(1),
});

export async function GET(context: APIContext) {
  const auth = await requireAuth(context);
  if (auth instanceof Response) return auth;

  try {
    const db = getDb(context.locals.runtime.env.DB);

    const items = await db
      .select({
        id: wishlists.id,
        productId: wishlists.productId,
        createdAt: wishlists.createdAt,
        productName: products.name,
        productSlug: products.slug,
        productPrice: products.price,
        productCompareAtPrice: products.compareAtPrice,
      })
      .from(wishlists)
      .innerJoin(products, eq(wishlists.productId, products.id))
      .where(eq(wishlists.userId, auth.user.id));

    // Get images
    const productIds = items.map(i => i.productId);
    const images = productIds.length > 0
      ? await db
          .select()
          .from(productImages)
          .where(and(
            sql`${productImages.productId} IN ${productIds}`,
            eq(productImages.isPrimary, true)
          ))
      : [];

    const itemsWithImages = items.map(item => ({
      id: item.id,
      productId: item.productId,
      createdAt: item.createdAt,
      product: {
        name: item.productName,
        slug: item.productSlug,
        price: item.productPrice,
        compareAtPrice: item.productCompareAtPrice,
        image: images.find(img => img.productId === item.productId)?.url || null,
      },
    }));

    return new Response(JSON.stringify({ items: itemsWithImages }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Get wishlist error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export async function POST(context: APIContext) {
  const auth = await requireAuth(context);
  if (auth instanceof Response) return auth;

  try {
    const body = await context.request.json();
    const validation = wishlistSchema.safeParse(body);

    if (!validation.success) {
      return new Response(JSON.stringify({ error: 'Invalid product ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const { productId } = validation.data;
    const db = getDb(context.locals.runtime.env.DB);

    // Check if already in wishlist
    const [existing] = await db
      .select()
      .from(wishlists)
      .where(and(
        eq(wishlists.userId, auth.user.id),
        eq(wishlists.productId, productId)
      ))
      .limit(1);

    if (existing) {
      return new Response(JSON.stringify({ message: 'Already in wishlist' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    await db.insert(wishlists).values({
      id: nanoid(),
      userId: auth.user.id,
      productId,
    });

    return new Response(JSON.stringify({ success: true }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Add to wishlist error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export async function DELETE(context: APIContext) {
  const auth = await requireAuth(context);
  if (auth instanceof Response) return auth;

  try {
    const body = await context.request.json();
    const validation = wishlistSchema.safeParse(body);

    if (!validation.success) {
      return new Response(JSON.stringify({ error: 'Invalid product ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const { productId } = validation.data;
    const db = getDb(context.locals.runtime.env.DB);

    await db
      .delete(wishlists)
      .where(and(
        eq(wishlists.userId, auth.user.id),
        eq(wishlists.productId, productId)
      ));

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Remove from wishlist error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
