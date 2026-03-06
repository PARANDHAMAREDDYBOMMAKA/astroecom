import type { APIContext } from 'astro';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { carts, cartItems, products } from '@/lib/db/schema';
import { getUser } from '@/lib/auth/middleware';
import { getSessionIdFromCookie } from '@/lib/auth/session';
import { getCartItems } from '../index';

const updateSchema = z.object({
  quantity: z.number().int().positive(),
});

export async function PATCH(context: APIContext) {
  try {
    const { id } = context.params;

    if (!id) {
      return new Response(JSON.stringify({ error: 'Item ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const body = await context.request.json();
    const validation = updateSchema.safeParse(body);

    if (!validation.success) {
      return new Response(JSON.stringify({
        error: 'Validation failed',
        details: validation.error.flatten().fieldErrors,
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const { quantity } = validation.data;
    const db = getDb(context.locals.runtime.env.DB);
    const auth = await getUser(context);
    const sessionId = getSessionIdFromCookie(context.request.headers.get('cookie'));

    // Find cart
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

    if (!cart) {
      return new Response(JSON.stringify({ error: 'Cart not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Find item
    const [item] = await db
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.id, id), eq(cartItems.cartId, cart.id)))
      .limit(1);

    if (!item) {
      return new Response(JSON.stringify({ error: 'Item not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Check stock
    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.id, item.productId))
      .limit(1);

    if (product?.trackQuantity && product.quantity < quantity) {
      return new Response(JSON.stringify({
        error: 'Insufficient stock',
        available: product.quantity,
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Update quantity
    await db
      .update(cartItems)
      .set({ quantity, updatedAt: new Date() })
      .where(eq(cartItems.id, id));

    const items = await getCartItems(db, cart.id);

    return new Response(JSON.stringify({ items }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Update cart item error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export async function DELETE(context: APIContext) {
  try {
    const { id } = context.params;

    if (!id) {
      return new Response(JSON.stringify({ error: 'Item ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = getDb(context.locals.runtime.env.DB);
    const auth = await getUser(context);
    const sessionId = getSessionIdFromCookie(context.request.headers.get('cookie'));

    // Find cart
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

    if (!cart) {
      return new Response(JSON.stringify({ error: 'Cart not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Delete item
    await db
      .delete(cartItems)
      .where(and(eq(cartItems.id, id), eq(cartItems.cartId, cart.id)));

    const items = await getCartItems(db, cart.id);

    return new Response(JSON.stringify({ items }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Delete cart item error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
