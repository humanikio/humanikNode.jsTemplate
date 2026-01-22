/**
 * Auth Routes
 *
 * Defines authentication API endpoints.
 * Placeholder routes - auth SDK will be injected at runtime.
 *
 * ## Endpoints
 *
 * | Method | Path | Description |
 * |--------|------|-------------|
 * | POST | /auth/signup | Register a new user |
 * | POST | /auth/signin | Authenticate a user |
 * | POST | /auth/signout | Sign out (invalidate session) |
 * | POST | /auth/refresh | Refresh access token |
 * | POST | /auth/reset-password | Request password reset email |
 * | GET | /auth/session | Verify current session |
 */

import { Router } from 'express';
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
 */
router.post('/signup', signUp);

/**
 * POST /auth/signin
 * Authenticate an existing user
 */
router.post('/signin', signIn);

/**
 * POST /auth/signout
 * Sign out and invalidate session
 */
router.post('/signout', signOut);

/**
 * POST /auth/refresh
 * Refresh access token using refresh token
 */
router.post('/refresh', refreshToken);

/**
 * POST /auth/reset-password
 * Request a password reset email
 */
router.post('/reset-password', resetPassword);

/**
 * GET /auth/session
 * Verify current session from Authorization header
 */
router.get('/session', getSession);

export default router;
