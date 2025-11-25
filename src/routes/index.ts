import { Router, Request, Response } from 'express';

const router = Router();

// Health check
router.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Root route
router.get('/', (_req: Request, res: Response) => {
  res.status(200).json({ message: 'API v1.0.0' });
});

export default router;
