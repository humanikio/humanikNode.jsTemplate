/**
 * Auth Controller
 *
 * HTTP request handlers for authentication endpoints.
 * Handles request validation, calls the auth service, and formats responses.
 */

import { Request, Response } from 'express';
import { authService } from '../services/index.js';

/**
 * POST /auth/signup
 *
 * Register a new user account.
 *
 * Request body:
 * - email: string (required)
 * - password: string (required, min 8 characters)
 * - displayName?: string (optional)
 * - metadata?: Record<string, unknown> (optional)
 *
 * Response:
 * - 201: { success: true, session: ZyloAuthSession }
 * - 400: { success: false, error: { code, message } }
 */
export async function signUp(req: Request, res: Response): Promise<void> {
  try {
    const { email, password, displayName, metadata } = req.body;

    // Validate required fields
    if (!email || !password) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Email and password are required',
        },
      });
      return;
    }

    // Validate password length
    if (password.length < 8) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Password must be at least 8 characters',
        },
      });
      return;
    }

    const result = await authService.signUp({
      email,
      password,
      displayName,
      metadata,
    });

    if (!result.success) {
      res.status(400).json(result);
      return;
    }

    res.status(201).json(result);
  } catch (error) {
    console.error('[authController.signUp] Error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'An unexpected error occurred',
      },
    });
  }
}

/**
 * POST /auth/signin
 *
 * Authenticate an existing user.
 *
 * Request body:
 * - email: string (required)
 * - password: string (required)
 *
 * Response:
 * - 200: { success: true, session: ZyloAuthSession }
 * - 400/401: { success: false, error: { code, message } }
 */
export async function signIn(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !password) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Email and password are required',
        },
      });
      return;
    }

    const result = await authService.signIn({ email, password });

    if (!result.success) {
      // Use 401 for invalid credentials
      const statusCode = result.error?.code === 'INVALID_CREDENTIALS' ? 401 : 400;
      res.status(statusCode).json(result);
      return;
    }

    res.status(200).json(result);
  } catch (error) {
    console.error('[authController.signIn] Error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'An unexpected error occurred',
      },
    });
  }
}

/**
 * POST /auth/signout
 *
 * Sign out a user and invalidate their session.
 *
 * Request body:
 * - accessToken: string (required)
 *
 * Response:
 * - 200: { success: true }
 * - 400: { success: false, error: { code, message } }
 */
export async function signOut(req: Request, res: Response): Promise<void> {
  try {
    const { accessToken } = req.body;

    // Validate required fields
    if (!accessToken) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Access token is required',
        },
      });
      return;
    }

    const result = await authService.signOut({ accessToken });

    if (!result.success) {
      res.status(400).json(result);
      return;
    }

    res.status(200).json(result);
  } catch (error) {
    console.error('[authController.signOut] Error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'An unexpected error occurred',
      },
    });
  }
}

/**
 * POST /auth/refresh
 *
 * Refresh an access token using a refresh token.
 *
 * Request body:
 * - refreshToken: string (required)
 *
 * Response:
 * - 200: { success: true, session: ZyloAuthSession }
 * - 400/401: { success: false, error: { code, message } }
 */
export async function refreshToken(req: Request, res: Response): Promise<void> {
  try {
    const { refreshToken } = req.body;

    // Validate required fields
    if (!refreshToken) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Refresh token is required',
        },
      });
      return;
    }

    const result = await authService.refreshToken({ refreshToken });

    if (!result.success) {
      // Use 401 for invalid/expired tokens
      const statusCode = result.error?.code === 'INVALID_TOKEN' || result.error?.code === 'TOKEN_EXPIRED' ? 401 : 400;
      res.status(statusCode).json(result);
      return;
    }

    res.status(200).json(result);
  } catch (error) {
    console.error('[authController.refreshToken] Error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'An unexpected error occurred',
      },
    });
  }
}

/**
 * POST /auth/reset-password
 *
 * Request a password reset email.
 *
 * Request body:
 * - email: string (required)
 *
 * Response:
 * - 200: { success: true }
 * - 400: { success: false, error: { code, message } }
 */
export async function resetPassword(req: Request, res: Response): Promise<void> {
  try {
    const { email } = req.body;

    // Validate required fields
    if (!email) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Email is required',
        },
      });
      return;
    }

    const result = await authService.resetPassword({ email });

    // Always return 200 for security (don't reveal if email exists)
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('[authController.resetPassword] Error:', error);
    // Still return 200 for security
    res.status(200).json({ success: true });
  }
}

/**
 * GET /auth/session
 *
 * Verify the current session from the Authorization header.
 *
 * Headers:
 * - Authorization: Bearer <accessToken>
 *
 * Response:
 * - 200: { success: true, session: ZyloAuthSession }
 * - 401: { success: false, error: { code, message } }
 */
export async function getSession(req: Request, res: Response): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        error: {
          code: 'MISSING_TOKEN',
          message: 'Authorization header with Bearer token is required',
        },
      });
      return;
    }

    const token = authHeader.slice(7); // Remove 'Bearer ' prefix

    const session = await authService.verifyToken(token);

    res.status(200).json({
      success: true,
      session,
    });
  } catch (error) {
    console.error('[authController.getSession] Error:', error);
    res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_TOKEN',
        message: 'Invalid or expired token',
      },
    });
  }
}
