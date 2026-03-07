import type { APIContext } from 'astro';
import { getDb } from '@/lib/db';
import { orders, orderItems, cartItems, carts } from '@/lib/db/schema';
import { eq, desc, sql } from 'drizzle-orm';
import { validateSession } from '@/lib/auth/session';

function generateId() {
  return crypto.randomUUID();
}

function generateOrderNumber() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ORD-${timestamp}-${random}`;
}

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

    const url = new URL(context.request.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '10');
    const status = url.searchParams.get('status');
    const offset = (page - 1) * limit;

    const userOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, session.user.id))
      .orderBy(desc(orders.createdAt))
      .limit(limit)
      .offset(offset);

    const orderIds = userOrders.map(o => o.id);
    const items = orderIds.length > 0
      ? await db
          .select()
          .from(orderItems)
          .where(sql`${orderItems.orderId} IN ${orderIds}`)
      : [];

    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(orders)
      .where(eq(orders.userId, session.user.id));

    const total = countResult[0]?.count || 0;
    const totalPages = Math.ceil(total / limit);

    const ordersWithItems = userOrders.map(order => ({
      ...order,
      items: items.filter(item => item.orderId === order.id),
    }));

    return new Response(JSON.stringify({
      orders: ordersWithItems,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Get orders error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export async function POST(context: APIContext) {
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

    const body = await context.request.json();
    const { shippingAddress, paymentMethod, paymentIntentId, items } = body;

    if (!shippingAddress || !items || items.length === 0) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const subtotal = items.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0);
    const tax = subtotal * 0.08;
    const total = subtotal + tax;

    const orderId = generateId();
    const orderNumber = generateOrderNumber();

    // Determine payment status based on payment method and intent
    const isPaid = paymentMethod === 'card' && paymentIntentId;

    await db.insert(orders).values({
      id: orderId,
      orderNumber,
      userId: session.user.id,
      email: session.user.email,
      status: isPaid ? 'processing' : 'pending',
      paymentStatus: isPaid ? 'paid' : 'pending',
      subtotal,
      tax,
      shipping: 0,
      total,
      shippingAddress: JSON.stringify(shippingAddress),
      billingAddress: JSON.stringify(shippingAddress),
      paymentMethod: paymentMethod || 'card',
      notes: paymentIntentId ? `Stripe Payment: ${paymentIntentId}` : null,
    });

    for (const item of items) {
      await db.insert(orderItems).values({
        id: generateId(),
        orderId,
        productId: item.productId,
        variantId: item.variantId || null,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        total: item.price * item.quantity,
        options: item.options ? JSON.stringify(item.options) : null,
      });
    }

    // Clear the user's cart
    const [userCart] = await db.select().from(carts).where(eq(carts.userId, session.user.id)).limit(1);
    if (userCart) {
      await db.delete(cartItems).where(eq(cartItems.cartId, userCart.id));
    }

    return new Response(JSON.stringify({
      success: true,
      order: {
        id: orderId,
        orderNumber,
        total,
      },
    }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Create order error:', error);
    return new Response(JSON.stringify({ error: 'Failed to create order' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
