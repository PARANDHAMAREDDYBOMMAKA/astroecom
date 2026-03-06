import type { APIContext } from 'astro';
import { eq, and, desc } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { reviews, users, orders, orderItems } from '@/lib/db/schema';
import { requireAuth } from '@/lib/auth/middleware';

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().optional(),
  content: z.string().min(10, 'Review must be at least 10 characters'),
});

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

    const productReviews = await db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        title: reviews.title,
        content: reviews.content,
        isVerified: reviews.isVerified,
        createdAt: reviews.createdAt,
        userName: users.name,
      })
      .from(reviews)
      .innerJoin(users, eq(reviews.userId, users.id))
      .where(and(
        eq(reviews.productId, id),
        eq(reviews.isApproved, true)
      ))
      .orderBy(desc(reviews.createdAt));

    return new Response(JSON.stringify({ reviews: productReviews }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Get reviews error:', error);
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
    const { id: productId } = context.params;

    if (!productId) {
      return new Response(JSON.stringify({ error: 'Product ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const body = await context.request.json();
    const validation = reviewSchema.safeParse(body);

    if (!validation.success) {
      return new Response(JSON.stringify({
        error: 'Validation failed',
        details: validation.error.flatten().fieldErrors,
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const { rating, title, content } = validation.data;
    const db = getDb(context.locals.runtime.env.DB);

    // Check if user already reviewed this product
    const [existingReview] = await db
      .select()
      .from(reviews)
      .where(and(
        eq(reviews.productId, productId),
        eq(reviews.userId, auth.user.id)
      ))
      .limit(1);

    if (existingReview) {
      return new Response(JSON.stringify({ error: 'You have already reviewed this product' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Check if user purchased this product (for verified purchase badge)
    const userOrders = await db
      .select()
      .from(orders)
      .innerJoin(orderItems, eq(orders.id, orderItems.orderId))
      .where(and(
        eq(orders.userId, auth.user.id),
        eq(orderItems.productId, productId),
        eq(orders.paymentStatus, 'paid')
      ))
      .limit(1);

    const isVerified = userOrders.length > 0;

    await db.insert(reviews).values({
      id: nanoid(),
      productId,
      userId: auth.user.id,
      orderId: userOrders[0]?.orders.id || null,
      rating,
      title: title || null,
      content,
      isVerified,
      isApproved: true, // Auto-approve for now, could add moderation
    });

    return new Response(JSON.stringify({ success: true }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Create review error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
