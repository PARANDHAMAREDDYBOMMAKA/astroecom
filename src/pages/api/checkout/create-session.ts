import type { APIContext } from 'astro';
import Stripe from 'stripe';
import { eq, and, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { getDb } from '@/lib/db';
import { carts, cartItems, products, productImages, orders, orderItems } from '@/lib/db/schema';
import { getUser } from '@/lib/auth/middleware';
import { getSessionIdFromCookie } from '@/lib/auth/session';

export async function POST(context: APIContext) {
  try {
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

    // Get cart items with product details
    const items = await db
      .select({
        id: cartItems.id,
        productId: cartItems.productId,
        quantity: cartItems.quantity,
        productName: products.name,
        productPrice: products.price,
        productSlug: products.slug,
        productType: products.type,
        digitalFileUrl: products.digitalFileUrl,
      })
      .from(cartItems)
      .innerJoin(products, eq(cartItems.productId, products.id))
      .where(eq(cartItems.cartId, cart.id));

    if (items.length === 0) {
      return new Response(JSON.stringify({ error: 'Cart is empty' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Get product images
    const productIds = items.map((i) => i.productId);
    const images = await db
      .select()
      .from(productImages)
      .where(and(
        sql`${productImages.productId} IN ${productIds}`,
        eq(productImages.isPrimary, true)
      ));

    // Calculate totals
    const subtotal = items.reduce((sum, item) => sum + item.productPrice * item.quantity, 0);

    // Create order
    const orderId = nanoid();
    const orderNumber = `ORD-${Date.now().toString(36).toUpperCase()}`;

    await db.insert(orders).values({
      id: orderId,
      orderNumber,
      userId: auth?.user.id || null,
      email: auth?.user.email || '',
      status: 'pending',
      paymentStatus: 'pending',
      subtotal,
      total: subtotal,
    });

    // Create order items
    for (const item of items) {
      await db.insert(orderItems).values({
        id: nanoid(),
        orderId,
        productId: item.productId,
        name: item.productName,
        price: item.productPrice,
        quantity: item.quantity,
        total: item.productPrice * item.quantity,
        isDigital: item.productType === 'digital',
      });
    }

    // Create Stripe checkout session
    const stripe = new Stripe(context.locals.runtime.env.STRIPE_SECRET_KEY);
    const siteUrl = context.locals.runtime.env.SITE_URL || 'http://localhost:4321';

    const lineItems = items.map((item) => {
      const image = images.find((img) => img.productId === item.productId);
      return {
        price_data: {
          currency: 'usd',
          product_data: {
            name: item.productName,
            images: image?.url ? [image.url] : [],
          },
          unit_amount: Math.round(item.productPrice * 100),
        },
        quantity: item.quantity,
      };
    });

    const stripeSession = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      success_url: `${siteUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/cart`,
      customer_email: auth?.user.email || undefined,
      metadata: {
        orderId,
        orderNumber,
      },
      shipping_address_collection: items.some((i) => i.productType === 'physical')
        ? { allowed_countries: ['US', 'CA', 'GB', 'AU'] }
        : undefined,
    });

    // Update order with Stripe session ID
    await db
      .update(orders)
      .set({ stripeSessionId: stripeSession.id })
      .where(eq(orders.id, orderId));

    return new Response(JSON.stringify({
      sessionId: stripeSession.id,
      url: stripeSession.url,
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Create checkout session error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
