import type { APIContext } from 'astro';
import { nanoid } from 'nanoid';
import { requireAdmin } from '@/lib/auth/middleware';
import { generateKey } from '@/lib/storage/r2';

export async function POST(context: APIContext) {
  const auth = await requireAdmin(context);
  if (auth instanceof Response) return auth;

  try {
    const formData = await context.request.formData();
    const file = formData.get('file') as File | null;
    const folder = formData.get('folder') as string || 'products';

    if (!file) {
      return new Response(JSON.stringify({ error: 'No file provided' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      return new Response(JSON.stringify({ error: 'Invalid file type. Only images are allowed.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      return new Response(JSON.stringify({ error: 'File too large. Maximum size is 10MB.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const r2 = context.locals.runtime.env.R2;
    const key = generateKey(folder, file.name);

    await r2.put(key, await file.arrayBuffer(), {
      httpMetadata: {
        contentType: file.type,
      },
    });

    // For public access, you would return the public URL
    // For now, we return the key which can be used with R2
    const publicUrl = `https://${context.locals.runtime.env.R2_BUCKET_NAME}.r2.cloudflarestorage.com/${key}`;

    return new Response(JSON.stringify({
      key,
      url: publicUrl,
      filename: file.name,
      size: file.size,
      contentType: file.type,
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Upload error:', error);
    return new Response(JSON.stringify({ error: 'Upload failed' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
