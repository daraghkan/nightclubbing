// Wraps a route: checks the database binding, applies the schema, and turns errors into JSON replies.

import type { Env } from './env';
import { ApiError, errorResponse } from './http';
import { ensureSchema } from './schema';

export interface RouteContext {
  request: Request;
  db: D1Database;
  env: Env;
  params: Readonly<Record<string, string | string[]>>;
}

export const route =
  (handler: (context: RouteContext) => Promise<Response>): PagesFunction<Env> =>
  async ({ request, env, params }) => {
    try {
      const db = env.DB;
      if (!db) throw new ApiError(503, 'no_database');
      await ensureSchema(db);
      return await handler({ request, db, env, params });
    } catch (error: unknown) {
      return errorResponse(error);
    }
  };
