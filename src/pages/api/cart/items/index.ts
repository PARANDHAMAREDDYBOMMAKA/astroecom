import type { APIContext } from 'astro';
import { eq, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { carts, cartItems, products } from '@/lib/db/schema';
import { getUser } from '@/lib/auth/middleware';
import { getSessionIdFromCookie } from '@/lib/auth/session';
import { getOrCreateCart, getCartItems } from '../index';

const addItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional(),
  quantity: z.number().int().positive().default(1),
});

export async function POST(context: APIContext) {
  try {
    const body = await context.request.json();
    const validation = addItemSchema.safeParse(body);

    if (!validation.success) {
      return new Response(JSON.stringify({
        error: 'Validation failed',
        details: validation.error.flatten().fieldErrors,
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const { productId, variantId, quantity } = validation.data;
    const db = getDb(context.locals.runtime.env.DB);

    // Verify product exists
    const [product] = await db
      .select()
      .from(products)
      .where(and(eq(products.id, productId), eq(products.isActive, true)))
      .limit(1);

    if (!product) {
      return new Response(JSON.stringify({ error: 'Product not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Check stock
    if (product.trackQuantity && product.quantity < quantity) {
      return new Response(JSON.stringify({
        error: 'Insufficient stock',
        available: product.quantity,
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const auth = await getUser(context);
    const sessionId = getSessionIdFromCookie(context.request.headers.get('cookie'));
    const cart = await getOrCreateCart(db, auth?.user.id || null, sessionId);

    // Check if item already in cart
    const existingItems = await db
      .select()
      .from(cartItems)
      .where(and(
        eq(cartItems.cartId, cart.id),
        eq(cartItems.productId, productId)
      ));

    const existingItem = existingItems.find(item =>
      variantId ? item.variantId === variantId : !item.variantId
    );

    if (existingItem) {
      // Update quantity
      const newQuantity = existingItem.quantity + quantity;

      if (product.trackQuantity && product.quantity < newQuantity) {
        return new Response(JSON.stringify({
          error: 'Insufficient stock',
          available: product.quantity,
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      await db
        .update(cartItems)
        .set({ quantity: newQuantity, updatedAt: new Date() })
        .where(eq(cartItems.id, existingItem.id));
    } else {
      // Add new item
      await db.insert(cartItems).values({
        id: nanoid(),
        cartId: cart.id,
        productId,
        variantId: variantId || null,
        quantity,
      });
    }

    const items = await getCartItems(db, cart.id);

    return new Response(JSON.stringify({ items }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Add to cart error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
