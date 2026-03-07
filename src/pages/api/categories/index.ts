import type { APIContext } from 'astro';
import { getDb } from '@/lib/db';
import { categories, products } from '@/lib/db/schema';
import { eq, sql } from 'drizzle-orm';

export async function GET(context: APIContext) {
  try {
    const db = getDb(context.locals.runtime.env.DB);

    const allCategories = await db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        description: categories.description,
        image: categories.image,
        sortOrder: categories.sortOrder,
      })
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(categories.sortOrder);

    const productCounts = await db
      .select({
        categoryId: products.categoryId,
        count: sql<number>`count(*)`,
      })
      .from(products)
      .where(eq(products.isActive, true))
      .groupBy(products.categoryId);

    const categoriesWithCounts = allCategories.map(cat => ({
      ...cat,
      productCount: productCounts.find(p => p.categoryId === cat.id)?.count || 0,
    }));

    return new Response(JSON.stringify({
      categories: categoriesWithCounts,
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Get categories error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export async function POST(context: APIContext) {
  try {
    const body = await context.request.json();
    const { name, slug, description, image } = body;

    if (!name || !slug) {
      return new Response(JSON.stringify({ error: 'Name and slug are required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = getDb(context.locals.runtime.env.DB);

    const existing = await db
      .select()
      .from(categories)
      .where(eq(categories.slug, slug))
      .limit(1);

    if (existing.length > 0) {
      return new Response(JSON.stringify({ error: 'Category with this slug already exists' }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const id = crypto.randomUUID();
    await db.insert(categories).values({
      id,
      name,
      slug,
      description: description || null,
      image: image || null,
      isActive: true,
    });

    return new Response(JSON.stringify({
      category: { id, name, slug, description, image },
    }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Create category error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
