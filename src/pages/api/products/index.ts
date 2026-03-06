import type { APIContext } from 'astro';
import { eq, and, gte, lte, like, desc, asc, sql } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { products, categories, productImages, reviews } from '@/lib/db/schema';

export async function GET(context: APIContext) {
  try {
    const url = new URL(context.request.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '12');
    const category = url.searchParams.get('category');
    const search = url.searchParams.get('search');
    const minPrice = url.searchParams.get('minPrice');
    const maxPrice = url.searchParams.get('maxPrice');
    const sort = url.searchParams.get('sort') || 'newest';
    const featured = url.searchParams.get('featured');

    const db = getDb(context.locals.runtime.env.DB);
    const offset = (page - 1) * limit;

    // Build conditions
    const conditions = [eq(products.isActive, true)];

    if (category) {
      const cat = await db
        .select()
        .from(categories)
        .where(eq(categories.slug, category))
        .limit(1);

      if (cat.length > 0) {
        conditions.push(eq(products.categoryId, cat[0].id));
      }
    }

    if (search) {
      conditions.push(like(products.name, `%${search}%`));
    }

    if (minPrice) {
      conditions.push(gte(products.price, parseFloat(minPrice)));
    }

    if (maxPrice) {
      conditions.push(lte(products.price, parseFloat(maxPrice)));
    }

    if (featured === 'true') {
      conditions.push(eq(products.isFeatured, true));
    }

    // Get sort order
    let orderBy;
    switch (sort) {
      case 'price-asc':
        orderBy = asc(products.price);
        break;
      case 'price-desc':
        orderBy = desc(products.price);
        break;
      case 'name-asc':
        orderBy = asc(products.name);
        break;
      case 'name-desc':
        orderBy = desc(products.name);
        break;
      default:
        orderBy = desc(products.createdAt);
    }

    // Get products
    const productList = await db
      .select({
        id: products.id,
        name: products.name,
        slug: products.slug,
        price: products.price,
        compareAtPrice: products.compareAtPrice,
        shortDescription: products.shortDescription,
        categoryId: products.categoryId,
        isFeatured: products.isFeatured,
        createdAt: products.createdAt,
      })
      .from(products)
      .where(and(...conditions))
      .orderBy(orderBy)
      .limit(limit)
      .offset(offset);

    // Get primary images for each product
    const productIds = productList.map((p) => p.id);
    const images = productIds.length > 0
      ? await db
          .select()
          .from(productImages)
          .where(and(
            sql`${productImages.productId} IN ${productIds}`,
            eq(productImages.isPrimary, true)
          ))
      : [];

    // Get category names
    const categoryIds = [...new Set(productList.map((p) => p.categoryId).filter(Boolean))];
    const categoryList = categoryIds.length > 0
      ? await db
          .select()
          .from(categories)
          .where(sql`${categories.id} IN ${categoryIds}`)
      : [];

    // Count total
    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(products)
      .where(and(...conditions));

    const total = countResult[0]?.count || 0;
    const totalPages = Math.ceil(total / limit);

    // Combine data
    const productsWithImages = productList.map((product) => {
      const image = images.find((img) => img.productId === product.id);
      const cat = categoryList.find((c) => c.id === product.categoryId);
      return {
        ...product,
        image: image?.url || null,
        category: cat?.name || null,
      };
    });

    return new Response(JSON.stringify({
      products: productsWithImages,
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
    console.error('Get products error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
