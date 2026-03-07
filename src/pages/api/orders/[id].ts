import type { APIContext } from 'astro';
import { getDb } from '@/lib/db';
import { orders, orderItems, products, productImages } from '@/lib/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { validateSession } from '@/lib/auth/session';

export async function GET(context: APIContext) {
  try {
    const sessionToken = context.cookies.get('session')?.value;
    if (!sessionToken) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = getDb(context.locals.runtime.env.DB);
    const session = await validateSession(db, sessionToken);

    if (!session) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const orderId = context.params.id;
    if (!orderId) {
      return new Response(JSON.stringify({ error: 'Order ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const [order] = await db
      .select()
      .from(orders)
      .where(and(
        eq(orders.id, orderId),
        eq(orders.userId, session.user.id)
      ))
      .limit(1);

    if (!order) {
      return new Response(JSON.stringify({ error: 'Order not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId));

    const productIds = items.map(item => item.productId).filter(Boolean);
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
      ...item,
      image: images.find(img => img.productId === item.productId)?.url || null,
    }));

    return new Response(JSON.stringify({
      order: {
        ...order,
        items: itemsWithImages,
      },
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Get order error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
