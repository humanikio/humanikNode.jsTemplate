import express, { Application } from 'express';
import cors from 'cors';
import routes from '../routes/index.js';

const app: Application = express();

// CORS - configurable via CORS_ORIGINS env var (comma-separated)
const corsOrigins = process.env.CORS_ORIGINS?.split(',').map(o => o.trim()) || ['*'];
app.use(cors({
  origin: corsOrigins.includes('*') ? '*' : corsOrigins,
  credentials: true,
}));

// Request logging - only in development or when DEBUG is set
if (process.env.NODE_ENV === 'development' || process.env.DEBUG) {
  app.use((req, _res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });
}

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root-level health check (for container orchestration / health monitors)
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Mount API routes
app.use('/api/v1', routes);

export default app;
