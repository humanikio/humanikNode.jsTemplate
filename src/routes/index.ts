/**
 * API Routes
 *
 * Main router that aggregates all API routes.
 * Routes are mounted at /api/v1 (configured in app.ts).
 *
 * Route Structure:
 * - /api/v1/health     - Health check
 * - /api/v1/auth/*     - Authentication endpoints (fixed, used by sdk-react authService)
 * - /api/v1/hello      - Protected example endpoint
 * - /api/v1/*          - Custom endpoints (use authenticatedClient on frontend)
 */

import { Router, Request, Response } from 'express';
import authRoutes from '../auth/routes/authRoutes.js';
import { requireAuth } from '../middleware/requireAuth.js';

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
      hello: '/api/v1/hello (POST, protected)',
    },
  });
});

// ============================================================
// Auth Routes (Fixed endpoints for sdk-react authService)
// ============================================================

/**
 * /api/v1/auth/*
 *
 * Authentication routes handled by @zylo/sdk-react's authService:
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

/**
 * POST /api/v1/hello
 * Protected endpoint example - requires valid JWT with matching project_id
 *
 * The requireAuth middleware:
 * 1. Verifies JWT signature with Supabase
 * 2. Extracts project_id from token's app_metadata
 * 3. Validates project_id matches ZYLO_PROJECT_ID env var
 * 4. Attaches auth context to req.auth
 */
router.post('/hello', requireAuth, (req: Request, res: Response) => {
  console.log('[/hello] Handler reached! Auth context:', !!req.auth);

  const { zyloUser, projectId } = req.auth!;
  console.log('[/hello] User:', zyloUser.email, 'Project:', projectId);

  res.status(200).json({
    success: true,
    data: {
      message: 'Hello World!',
      user: {
        id: zyloUser.id,
        email: zyloUser.email,
      },
      projectId,
      timestamp: new Date().toISOString(),
    },
  });
});

// Example: Add more custom routes here
// import productRoutes from '../products/routes/productRoutes.js';
// router.use('/products', productRoutes);

export default router;
