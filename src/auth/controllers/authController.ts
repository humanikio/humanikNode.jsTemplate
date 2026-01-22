/**
 * Auth Controller
 *
 * Placeholder HTTP handlers for authentication endpoints.
 * Auth implementation will be injected at runtime.
 */

import { Request, Response } from 'express';

/**
 * POST /auth/signup
 * Placeholder - returns not implemented
 */
export async function signUp(req: Request, res: Response): Promise<void> {
  res.status(501).json({
    success: false,
    error: {
      code: 'NOT_IMPLEMENTED',
      message: 'Auth not configured. SDK will be injected at runtime.',
    },
  });
}

/**
 * POST /auth/signin
 * Placeholder - returns not implemented
 */
export async function signIn(req: Request, res: Response): Promise<void> {
  res.status(501).json({
    success: false,
    error: {
      code: 'NOT_IMPLEMENTED',
      message: 'Auth not configured. SDK will be injected at runtime.',
    },
  });
}

/**
 * POST /auth/signout
 * Placeholder - returns not implemented
 */
export async function signOut(req: Request, res: Response): Promise<void> {
  res.status(501).json({
    success: false,
    error: {
      code: 'NOT_IMPLEMENTED',
      message: 'Auth not configured. SDK will be injected at runtime.',
    },
  });
}

/**
 * POST /auth/refresh
 * Placeholder - returns not implemented
 */
export async function refreshToken(req: Request, res: Response): Promise<void> {
  res.status(501).json({
    success: false,
    error: {
      code: 'NOT_IMPLEMENTED',
      message: 'Auth not configured. SDK will be injected at runtime.',
    },
  });
}

/**
 * POST /auth/reset-password
 * Placeholder - returns not implemented
 */
export async function resetPassword(req: Request, res: Response): Promise<void> {
  res.status(501).json({
    success: false,
    error: {
      code: 'NOT_IMPLEMENTED',
      message: 'Auth not configured. SDK will be injected at runtime.',
    },
  });
}

/**
 * GET /auth/session
 * Placeholder - returns not implemented
 */
export async function getSession(req: Request, res: Response): Promise<void> {
  res.status(501).json({
    success: false,
    error: {
      code: 'NOT_IMPLEMENTED',
      message: 'Auth not configured. SDK will be injected at runtime.',
    },
  });
}
