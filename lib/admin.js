import 'server-only';
import { getAdmin } from './auth';
import { fail } from './util';

/** Wraps a route handler so it only runs for logged-in admins (optionally owner-only). */
export function adminRoute(handler, { ownerOnly = false } = {}) {
  return async (req, ctx) => {
    const admin = await getAdmin();
    if (!admin) return fail('Please log in.', 401);
    if (ownerOnly && admin.role !== 'owner') return fail('Only the owner can do that.', 403);
    return handler(req, ctx, admin);
  };
}
