/**
 * API Routes
 *
 * Main router that aggregates all API routes.
 * Routes are mounted at /api/v1 (configured in app.ts).
 *
 * Route Structure:
 * - /api/v1/health     - Health check
 * - /api/v1/auth/*     - Authentication endpoints (fixed, used by sdk-react authService)
 * - /api/v1/*          - Custom endpoints (use authenticatedClient on frontend)
 */

import { Router, Request, Response } from 'express';
import authRoutes from '../auth/routes/authRoutes.js';
// import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

// ============================================================
// Health & Info
// ============================================================

/**
 * GET /api/v1/health
 * Health check endpoint
 */
router.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

/**
 * GET /api/v1
 * API info endpoint
 */
router.get('/', (_req: Request, res: Response) => {
  res.status(200).json({
    message: 'Zylo API v1.0.0',
    endpoints: {
      auth: '/api/v1/auth',
      health: '/api/v1/health',
    },
  });
});

// ============================================================
// Auth Routes (Fixed endpoints for sdk-react authService)
// ============================================================

/**
 * /api/v1/auth/*
 *
 * Authentication routes handled by @zylo/auth-react's authService:
 * - POST /auth/signup
 * - POST /auth/signin
 * - POST /auth/signout
 * - POST /auth/refresh
 * - POST /auth/reset-password
 * - GET  /auth/session
 */
router.use('/auth', authRoutes);

// ============================================================
// Custom Routes (Add your protected endpoints here)
// ============================================================

// Example: Protected endpoint using requireAuth middleware
// import { requireAuth } from '../middleware/requireAuth.js';
// router.post('/your-endpoint', requireAuth, (req: Request, res: Response) => {
//   const { zyloUser, projectId } = req.auth!;
//   res.json({ success: true, user: zyloUser });
// });

// Example: Add route modules
// import productRoutes from '../products/routes/productRoutes.js';
// router.use('/products', productRoutes);

export default router;
