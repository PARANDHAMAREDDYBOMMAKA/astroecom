import type { APIContext } from 'astro';
import { eq, and, gt } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { downloadTokens, orderItems, products } from '@/lib/db/schema';

export async function GET(context: APIContext) {
  try {
    const { token } = context.params;

    if (!token) {
      return new Response('Token required', { status: 400 });
    }

    const db = getDb(context.locals.runtime.env.DB);

    // Find valid download token
    const [downloadToken] = await db
      .select({
        id: downloadTokens.id,
        orderItemId: downloadTokens.orderItemId,
        downloadCount: downloadTokens.downloadCount,
        maxDownloads: downloadTokens.maxDownloads,
        expiresAt: downloadTokens.expiresAt,
      })
      .from(downloadTokens)
      .where(eq(downloadTokens.token, token))
      .limit(1);

    if (!downloadToken) {
      return new Response('Invalid download token', { status: 404 });
    }

    // Check expiration
    if (downloadToken.expiresAt && new Date(downloadToken.expiresAt) < new Date()) {
      return new Response('Download link has expired', { status: 410 });
    }

    // Check download limit
    if (downloadToken.maxDownloads && downloadToken.downloadCount >= downloadToken.maxDownloads) {
      return new Response('Download limit exceeded', { status: 410 });
    }

    // Get the order item and product
    const [orderItem] = await db
      .select({
        productId: orderItems.productId,
      })
      .from(orderItems)
      .where(eq(orderItems.id, downloadToken.orderItemId))
      .limit(1);

    if (!orderItem?.productId) {
      return new Response('Product not found', { status: 404 });
    }

    const [product] = await db
      .select({
        digitalFileUrl: products.digitalFileUrl,
        name: products.name,
      })
      .from(products)
      .where(eq(products.id, orderItem.productId))
      .limit(1);

    if (!product?.digitalFileUrl) {
      return new Response('Digital file not available', { status: 404 });
    }

    // Increment download count
    await db
      .update(downloadTokens)
      .set({
        downloadCount: downloadToken.downloadCount + 1,
      })
      .where(eq(downloadTokens.id, downloadToken.id));

    // For R2 stored files, generate a signed URL
    // For external URLs, redirect directly
    if (product.digitalFileUrl.startsWith('http')) {
      return Response.redirect(product.digitalFileUrl, 302);
    }

    // For R2 files, fetch and stream
    const r2 = context.locals.runtime.env.R2;
    const file = await r2.get(product.digitalFileUrl);

    if (!file) {
      return new Response('File not found', { status: 404 });
    }

    const filename = product.digitalFileUrl.split('/').pop() || 'download';

    return new Response(file.body, {
      headers: {
        'Content-Type': file.httpMetadata?.contentType || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': file.size.toString(),
      },
    });
  } catch (error) {
    console.error('Download error:', error);
    return new Response('Download failed', { status: 500 });
  }
}
