import type { APIContext } from 'astro';
import Stripe from 'stripe';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { carts, cartItems, products } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { getUser } from '@/lib/auth/middleware';
import { getSessionIdFromCookie } from '@/lib/auth/session';

const paymentIntentSchema = z.object({
  shippingAddress: z.object({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    phone: z.string().min(1),
    address: z.string().min(1),
    city: z.string().min(1),
    state: z.string().min(1),
    zip: z.string().min(1),
  }),
});

export async function POST(context: APIContext) {
  try {
    const stripeSecretKey = context.locals.runtime.env.STRIPE_SECRET_KEY;

    if (!stripeSecretKey) {
      return new Response(JSON.stringify({ error: 'Stripe not configured' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const stripe = new Stripe(stripeSecretKey);
    const db = getDb(context.locals.runtime.env.DB);

    const body = await context.request.json();
    const validation = paymentIntentSchema.safeParse(body);

    if (!validation.success) {
      return new Response(JSON.stringify({
        error: 'Validation failed',
        details: validation.error.flatten().fieldErrors,
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const auth = await getUser(context);
    const sessionId = getSessionIdFromCookie(context.request.headers.get('cookie'));

    // Get cart
    const [cart] = await db
      .select()
      .from(carts)
      .where(
        auth?.user.id
          ? eq(carts.userId, auth.user.id)
          : eq(carts.sessionId, sessionId || '')
      )
      .limit(1);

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
        name: products.name,
        price: products.price,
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

    // Calculate totals
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const tax = Math.round(subtotal * 0.08 * 100) / 100;
    const total = subtotal + tax;

    // Create payment intent (amount in cents)
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(total * 100),
      currency: 'usd',
      automatic_payment_methods: {
        enabled: true,
      },
      metadata: {
        cartId: cart.id,
        userId: auth?.user.id || '',
        email: auth?.user.email || '',
      },
      shipping: {
        name: `${validation.data.shippingAddress.firstName} ${validation.data.shippingAddress.lastName}`,
        phone: validation.data.shippingAddress.phone,
        address: {
          line1: validation.data.shippingAddress.address,
          city: validation.data.shippingAddress.city,
          state: validation.data.shippingAddress.state,
          postal_code: validation.data.shippingAddress.zip,
          country: 'US',
        },
      },
    });

    return new Response(JSON.stringify({
      clientSecret: paymentIntent.client_secret,
      amount: total,
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Create payment intent error:', error);
    return new Response(JSON.stringify({ error: 'Failed to create payment intent' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
