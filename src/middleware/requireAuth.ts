/**
 * Express Auth Middleware
 *
 * Placeholder - auth middleware will be injected at runtime.
 *
 * Usage:
 * ```typescript
 * import { requireAuth } from '../middleware/requireAuth.js';
 *
 * router.get('/protected', requireAuth, (req, res) => {
 *   // req.auth contains auth context when implemented
 *   res.json({ message: 'Protected route' });
 * });
 * ```
 */

import { Request, Response, NextFunction } from 'express';

// Extend Express Request type to include auth context
declare global {
  namespace Express {
    interface Request {
      auth?: {
        user: unknown;
        projectId: string;
      };
    }
  }
}

/**
 * Express middleware placeholder.
 * TODO: Auth will be injected at runtime.
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  // Placeholder - passes through for now
  // Auth implementation will be injected at runtime
  next();
}
