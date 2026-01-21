/**
 * Express Auth Middleware
 *
 * Wraps the SDK's verifyAuth for Express compatibility.
 * Protects routes by verifying JWT and checking project_id claim.
 *
 * Usage:
 * ```typescript
 * import { requireAuth } from '../middleware/requireAuth.js';
 *
 * router.get('/protected', requireAuth, (req, res) => {
 *   // req.auth contains { user, zyloUser, projectId, supabase }
 *   res.json({ message: `Hello ${req.auth.zyloUser.email}` });
 * });
 * ```
 */

import { Request, Response, NextFunction } from 'express';
import { verifyAuth, AuthContext } from '@zylo/auth';

// Extend Express Request type to include auth context
declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

/**
 * Express middleware that verifies JWT and project_id.
 * Adds `req.auth` with { user, zyloUser, projectId, supabase } on success.
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Missing or invalid Authorization header',
        },
      });
      return;
    }

    const token = authHeader.slice(7);
    const result = await verifyAuth(token);

    if (!result.success) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: result.error,
        },
      });
      return;
    }

    req.auth = {
      user: result.user,
      zyloUser: result.zyloUser,
      projectId: result.projectId,
      supabase: result.supabase,
    };

    next();
  } catch (err) {
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: err instanceof Error ? err.message : 'Authentication error',
      },
    });
  }
}
