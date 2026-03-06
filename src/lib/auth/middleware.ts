import type { APIContext } from 'astro';
import { getDb } from '../db';
import { getSessionIdFromCookie, validateSession } from './session';

export async function getUser(context: APIContext) {
  const db = getDb(context.locals.runtime.env.DB);
  const sessionId = getSessionIdFromCookie(context.request.headers.get('cookie'));

  if (!sessionId) {
    return null;
  }

  const result = await validateSession(db, sessionId);

  if (!result) {
    return null;
  }

  return {
    user: result.user,
    session: result.session,
  };
}

export async function requireAuth(context: APIContext) {
  const auth = await getUser(context);

  if (!auth) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return auth;
}

export async function requireAdmin(context: APIContext) {
  const auth = await getUser(context);

  if (!auth) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (auth.user.role !== 'admin') {
    return new Response(JSON.stringify({ error: 'Forbidden' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return auth;
}
