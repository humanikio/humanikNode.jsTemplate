/**
 * Auth Routes
 *
 * Defines authentication API endpoints.
 * These are the fixed auth endpoints that @zylo/auth-react's authService calls.
 *
 * ## Rate Limiting
 *
 * Auth endpoints use `authRateLimit` preset (10 requests per 15 minutes per IP).
 * This prevents brute force attacks while allowing legitimate retry attempts.
 *
 * ## Endpoints
 *
 * | Method | Path | Rate Limit | Description |
 * |--------|------|------------|-------------|
 * | POST | /auth/signup | 10/15min | Register a new user |
 * | POST | /auth/signin | 10/15min | Authenticate a user |
 * | POST | /auth/signout | 10/15min | Sign out (invalidate session) |
 * | POST | /auth/refresh | 100/min | Refresh access token |
 * | POST | /auth/reset-password | 10/15min | Request password reset email |
 * | GET | /auth/session | 100/min | Verify current session |
 */

import { Router } from 'express';
import { authRateLimit, apiRateLimit } from '@zylo/auth';
import {
  signUp,
  signIn,
  signOut,
  refreshToken,
  resetPassword,
  getSession,
} from '../controllers/authController.js';

const router = Router();

/**
 * POST /auth/signup
 * Register a new user account
 * Rate limited: 10 requests per 15 minutes (prevents mass account creation)
 */
router.post('/signup', authRateLimit, signUp);

/**
 * POST /auth/signin
 * Authenticate an existing user
 * Rate limited: 10 requests per 15 minutes (prevents brute force)
 */
router.post('/signin', authRateLimit, signIn);

/**
 * POST /auth/signout
 * Sign out and invalidate session
 * Rate limited: 10 requests per 15 minutes
 */
router.post('/signout', authRateLimit, signOut);

/**
 * POST /auth/refresh
 * Refresh access token using refresh token
 * Rate limited: 100 requests per minute (more lenient - auto-refresh needs this)
 */
router.post('/refresh', apiRateLimit, refreshToken);

/**
 * POST /auth/reset-password
 * Request a password reset email
 * Rate limited: 10 requests per 15 minutes (prevents email spam)
 */
router.post('/reset-password', authRateLimit, resetPassword);

/**
 * GET /auth/session
 * Verify current session from Authorization header
 * Rate limited: 100 requests per minute (frequent checks are normal)
 */
router.get('/session', apiRateLimit, getSession);

export default router;
