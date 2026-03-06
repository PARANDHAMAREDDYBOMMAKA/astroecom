import type { APIContext } from 'astro';
import Stripe from 'stripe';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { getDb } from '@/lib/db';
import { orders, orderItems, carts, cartItems, products, downloadTokens } from '@/lib/db/schema';

export async function POST(context: APIContext) {
  const stripe = new Stripe(context.locals.runtime.env.STRIPE_SECRET_KEY);
  const webhookSecret = context.locals.runtime.env.STRIPE_WEBHOOK_SECRET;

  const signature = context.request.headers.get('stripe-signature');

  if (!signature) {
    return new Response('No signature', { status: 400 });
  }

  let event: Stripe.Event;

  try {
    const body = await context.request.text();
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    return new Response(`Webhook Error: ${err.message}`, { status: 400 });
  }

  const db = getDb(context.locals.runtime.env.DB);

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderId = session.metadata?.orderId;

        if (!orderId) {
          console.error('No orderId in session metadata');
          break;
        }

        // Update order
        await db
          .update(orders)
          .set({
            status: 'processing',
            paymentStatus: 'paid',
            paymentMethod: 'stripe',
            stripePaymentIntentId: session.payment_intent as string,
            email: session.customer_email || session.customer_details?.email || '',
            shippingAddress: session.shipping_details?.address
              ? {
                  firstName: session.shipping_details.name?.split(' ')[0] || '',
                  lastName: session.shipping_details.name?.split(' ').slice(1).join(' ') || '',
                  address1: session.shipping_details.address.line1 || '',
                  address2: session.shipping_details.address.line2 || undefined,
                  city: session.shipping_details.address.city || '',
                  state: session.shipping_details.address.state || '',
                  postalCode: session.shipping_details.address.postal_code || '',
                  country: session.shipping_details.address.country || '',
                }
              : undefined,
            updatedAt: new Date(),
          })
          .where(eq(orders.id, orderId));

        // Get order items
        const items = await db
          .select()
          .from(orderItems)
          .where(eq(orderItems.orderId, orderId));

        // Create download tokens for digital products
        for (const item of items) {
          if (item.isDigital) {
            await db.insert(downloadTokens).values({
              id: nanoid(),
              orderItemId: item.id,
              token: nanoid(32),
              maxDownloads: 5,
              expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
            });
          }

          // Update inventory
          if (item.productId) {
            const [product] = await db
              .select()
              .from(products)
              .where(eq(products.id, item.productId))
              .limit(1);

            if (product?.trackQuantity) {
              await db
                .update(products)
                .set({
                  quantity: Math.max(0, product.quantity - item.quantity),
                  updatedAt: new Date(),
                })
                .where(eq(products.id, item.productId));
            }
          }
        }

        // Clear user's cart
        const [order] = await db
          .select()
          .from(orders)
          .where(eq(orders.id, orderId))
          .limit(1);

        if (order?.userId) {
          const [cart] = await db
            .select()
            .from(carts)
            .where(eq(carts.userId, order.userId))
            .limit(1);

          if (cart) {
            await db.delete(cartItems).where(eq(cartItems.cartId, cart.id));
          }
        }

        // TODO: Send order confirmation email
        console.log(`Order ${orderId} completed`);
        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        console.error('Payment failed:', paymentIntent.id);

        // Find and update order
        const [order] = await db
          .select()
          .from(orders)
          .where(eq(orders.stripePaymentIntentId, paymentIntent.id))
          .limit(1);

        if (order) {
          await db
            .update(orders)
            .set({
              paymentStatus: 'failed',
              updatedAt: new Date(),
            })
            .where(eq(orders.id, order.id));
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Webhook processing error:', error);
    return new Response('Webhook processing failed', { status: 500 });
  }
}
