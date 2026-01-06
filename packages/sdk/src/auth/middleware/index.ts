/**
 * Auth Middleware
 *
 * Exports for route protection middleware.
 */

export {
  withAuth,
  verifyAuth,
  type AuthContext,
  type AuthenticatedHandler,
  type WithAuthOptions,
} from './withAuth.js';
