import type { APIContext } from 'astro';
import { eq, and, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { getDb } from '@/lib/db';
import { carts, cartItems, products, productImages, productVariants } from '@/lib/db/schema';
import { getUser } from '@/lib/auth/middleware';
import { getSessionIdFromCookie } from '@/lib/auth/session';

async function getOrCreateCart(db: any, userId: string | null, sessionId: string | null) {
  let cart = null;

  if (userId) {
    const [existingCart] = await db
      .select()
      .from(carts)
      .where(eq(carts.userId, userId))
      .limit(1);
    cart = existingCart;
  } else if (sessionId) {
    const [existingCart] = await db
      .select()
      .from(carts)
      .where(eq(carts.sessionId, sessionId))
      .limit(1);
    cart = existingCart;
  }

  if (!cart) {
    const cartId = nanoid();
    const [newCart] = await db
      .insert(carts)
      .values({
        id: cartId,
        userId,
        sessionId: userId ? null : sessionId || nanoid(),
      })
      .returning();
    cart = newCart;
  }

  return cart;
}

async function getCartItems(db: any, cartId: string) {
  const items = await db
    .select({
      id: cartItems.id,
      productId: cartItems.productId,
      variantId: cartItems.variantId,
      quantity: cartItems.quantity,
      productName: products.name,
      productPrice: products.price,
      productSlug: products.slug,
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .where(eq(cartItems.cartId, cartId));

  // Get images
  const productIds = items.map((i: any) => i.productId);
  const images = productIds.length > 0
    ? await db
        .select()
        .from(productImages)
        .where(and(
          sql`${productImages.productId} IN ${productIds}`,
          eq(productImages.isPrimary, true)
        ))
    : [];

  // Get variants
  const variantIds = items.map((i: any) => i.variantId).filter(Boolean);
  const variants = variantIds.length > 0
    ? await db
        .select()
        .from(productVariants)
        .where(sql`${productVariants.id} IN ${variantIds}`)
    : [];

  return items.map((item: any) => {
    const image = images.find((img: any) => img.productId === item.productId);
    const variant = variants.find((v: any) => v.id === item.variantId);
    return {
      id: item.id,
      productId: item.productId,
      variantId: item.variantId,
      name: item.productName,
      price: variant?.price || item.productPrice,
      quantity: item.quantity,
      image: image?.url || null,
      options: variant?.options || null,
    };
  });
}

export async function GET(context: APIContext) {
  try {
    const db = getDb(context.locals.runtime.env.DB);
    const auth = await getUser(context);
    const sessionId = getSessionIdFromCookie(context.request.headers.get('cookie'));

    const cart = await getOrCreateCart(db, auth?.user.id || null, sessionId);
    const items = await getCartItems(db, cart.id);

    return new Response(JSON.stringify({ items }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Get cart error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export async function DELETE(context: APIContext) {
  try {
    const db = getDb(context.locals.runtime.env.DB);
    const auth = await getUser(context);
    const sessionId = getSessionIdFromCookie(context.request.headers.get('cookie'));

    let cart;
    if (auth?.user.id) {
      const [existingCart] = await db
        .select()
        .from(carts)
        .where(eq(carts.userId, auth.user.id))
        .limit(1);
      cart = existingCart;
    } else if (sessionId) {
      const [existingCart] = await db
        .select()
        .from(carts)
        .where(eq(carts.sessionId, sessionId))
        .limit(1);
      cart = existingCart;
    }

    if (cart) {
      await db.delete(cartItems).where(eq(cartItems.cartId, cart.id));
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Clear cart error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export { getOrCreateCart, getCartItems };
