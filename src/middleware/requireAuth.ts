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
import { verifyAuth, AuthContext } from '@zylo/sdk';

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
  console.log('[requireAuth] Starting auth verification...');

  try {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;
    console.log('[requireAuth] Auth header present:', !!authHeader);

    if (!authHeader?.startsWith('Bearer ')) {
      console.log('[requireAuth] Missing or invalid Authorization header');
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Missing or invalid Authorization header',
        },
      });
      return;
    }

    const token = authHeader.slice(7); // Remove "Bearer " prefix
    console.log('[requireAuth] Token extracted, length:', token.length);

    // Verify token using SDK
    console.log('[requireAuth] Calling verifyAuth...');
    const result = await verifyAuth(token);
    console.log('[requireAuth] verifyAuth result:', result.success ? 'success' : 'failed');

    if (!result.success) {
      console.log('[requireAuth] Auth failed:', result.error);
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: result.error,
        },
      });
      return;
    }

    // Attach auth context to request
    console.log('[requireAuth] Auth successful, user:', result.zyloUser.email);
    req.auth = {
      user: result.user,
      zyloUser: result.zyloUser,
      projectId: result.projectId,
      supabase: result.supabase,
    };

    next();
  } catch (err) {
    console.error('[requireAuth] Error:', err);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: err instanceof Error ? err.message : 'Authentication error',
      },
    });
  }
}
