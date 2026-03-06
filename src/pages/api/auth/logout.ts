import type { APIContext } from 'astro';
import { getDb } from '@/lib/db';
import {
  getSessionIdFromCookie,
  invalidateSession,
  clearSessionCookie,
} from '@/lib/auth/session';

export async function POST(context: APIContext) {
  try {
    const sessionId = getSessionIdFromCookie(context.request.headers.get('cookie'));

    if (sessionId) {
      const db = getDb(context.locals.runtime.env.DB);
      await invalidateSession(db, sessionId);
    }

    return new Response(null, {
      status: 302,
      headers: {
        'Location': '/',
        'Set-Cookie': clearSessionCookie(),
      },
    });
  } catch (error) {
    console.error('Logout error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
